import {
  ForbiddenException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { SpaceAccessService } from '../spaces/access/space-access.service.js';
import { EmbeddingClient } from '../documents/ingestion/embedding.client.js';
import { Chunk } from '../documents/chunk/chunk.entity.js';
import { DocumentStatus } from '../documents/document.enums.js';
import { SpaceStatus } from '../spaces/space.enums.js';
import { Assignment } from '../assignments/assignment.entity.js';
import { AssignmentStatus } from '../assignments/enums/assignment-status.enum.js';
import { RoleCode } from '../roles/enums/role-code.enum.js';
import { SearchQueryDto } from './dto/search-query.dto.js';
import { SearchAnswerResponseDto, SearchResultItemDto } from './dto/search-response.dto.js';
import { extractSearchTerms, KEYWORD_DOCUMENT } from './keywords.js';
import { fuseAndRerank } from './ranking.js';
import { LlmService } from '../llm/llm.service.js';
import { buildRagPrompt, ConversationTurn, NO_INFO_FALLBACK } from '../llm/prompt-builder.js';
import { validateCitations } from '../llm/citation-validator.js';

export interface SearchUserContext {
  id: string;
  isPlatformAdmin?: boolean;
}

const CANDIDATES = 20;
const MAX_QUERY_LENGTH = 1000;

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);

  constructor(
    @InjectRepository(Chunk)
    private readonly chunksRepository: Repository<Chunk>,
    @InjectRepository(Assignment)
    private readonly assignmentsRepository: Repository<Assignment>,
    private readonly spaceAccessService: SpaceAccessService,
    private readonly embeddingClient: EmbeddingClient,
    private readonly llmService: LlmService,
  ) {}

  async searchAndAnswer(
    user: SearchUserContext,
    dto: SearchQueryDto,
    history: ConversationTurn[] = [],
  ): Promise<SearchAnswerResponseDto> {
    const startTime = Date.now();
    const sources = await this.search(user, dto, history);

    if (sources.length === 0) {
      this.logger.log(
        `Génération utilisateur ${user.id} terminée en ${Date.now() - startTime}ms (0 source, réponse repli direct sans LLM)`,
      );
      return { answer: NO_INFO_FALLBACK, citations: [], sources: [] };
    }

    const llmResult = await this.llmService.generate(buildRagPrompt(dto.question, sources, history));
    const validated = validateCitations(llmResult.text, sources);

    this.logger.log(
      `Génération utilisateur ${user.id} terminée en ${Date.now() - startTime}ms (${validated.citations.length} citation(s), ${sources.length} source(s))`,
    );
    return {
      answer: validated.answer,
      citations: validated.citations,
      sources: validated.citations.length > 0 ? sources : [],
      generation: { model: llmResult.model, temperature: llmResult.temperature, historyTurns: history.length },
    };
  }

  async searchPassages(user: SearchUserContext, dto: SearchQueryDto): Promise<SearchResultItemDto[]> {
    return this.search(user, dto, [], true);
  }

  async search(
    user: SearchUserContext,
    dto: SearchQueryDto,
    history: ConversationTurn[] = [],
    onlyWithSearchedWords = false,
  ): Promise<SearchResultItemDto[]> {
    const startTime = Date.now();
    await this.assertNotAdmin(user);

    const spaceIds = await this.spaceAccessService.getAccessibleSpaceIds({
      id: user.id,
      isPlatformAdmin: false,
    });
    if (!spaceIds || spaceIds.length === 0) {
      this.logger.log(
        `Recherche utilisateur ${user.id} terminée en ${Date.now() - startTime}ms (0 résultat - aucun espace accessible)`,
      );
      return [];
    }

    const queries = [dto.question];
    const previous = history.at(-1);
    if (previous) queries.push(`${previous.question}\n${dto.question}`.slice(0, MAX_QUERY_LENGTH));

    const rankings = await Promise.all(queries.map((query) => this.hybridSearch(user.id, spaceIds, query)));
    if (!onlyWithSearchedWords && rankings.every((ranking) => !ranking.semantic && ranking.keyword.length === 0)) {
      throw new ServiceUnavailableException('La recherche est temporairement indisponible.');
    }

    const limit = dto.limit ? Math.min(Math.max(dto.limit, 1), 20) : 5;
    const withSearchedWords = new Set(rankings.flatMap(({ keyword }) => keyword.map(({ chunkId }) => chunkId)));
    const candidates = rankings.flatMap(({ semantic, keyword }) => [semantic ?? [], keyword]);
    const results = fuseAndRerank(
      onlyWithSearchedWords
        ? candidates.map((ranking) => ranking.filter(({ chunkId }) => withSearchedWords.has(chunkId)))
        : candidates,
      queries.at(-1)!,
      limit,
    );
    this.logger.log(
      `Recherche hybride utilisateur ${user.id} terminée en ${Date.now() - startTime}ms (${results.length} résultat(s))`,
    );
    return results;
  }

  private async hybridSearch(
    userId: string,
    spaceIds: string[],
    query: string,
  ): Promise<{ semantic: SearchResultItemDto[] | null; keyword: SearchResultItemDto[] }> {
    const [semantic, keyword] = await Promise.all([
      this.semanticSearch(userId, spaceIds, query),
      this.keywordSearch(spaceIds, query),
    ]);
    return { semantic, keyword };
  }

  private async semanticSearch(
    userId: string,
    spaceIds: string[],
    query: string,
  ): Promise<SearchResultItemDto[] | null> {
    let queryVector: number[];
    try {
      queryVector = await this.embeddingClient.embedQuery(query);
    } catch (err: any) {
      this.logger.error(
        `Échec de la vectorisation de la requête pour l'utilisateur ${userId}: ${err?.message || err}`,
      );
      return null;
    }
    const rows = await this.passagesQuery(spaceIds)
      .addSelect('(chunk.embedding <=> :queryVector)', 'distance')
      .andWhere('chunk.embedding IS NOT NULL')
      .orderBy('chunk.embedding <=> :queryVector', 'ASC')
      .limit(CANDIDATES)
      .setParameter('queryVector', `[${queryVector.join(',')}]`)
      .getRawMany();
    return rows.map((row) => this.toResult(row));
  }

  private async keywordSearch(spaceIds: string[], query: string): Promise<SearchResultItemDto[]> {
    const terms = extractSearchTerms(query);
    if (terms.length === 0) return [];
    const document = KEYWORD_DOCUMENT('chunk.content');
    const keywords = `to_tsquery('french', :keywords)`;
    const rows = await this.passagesQuery(spaceIds)
      .andWhere(`${document} @@ ${keywords}`)
      .orderBy(`ts_rank(${document}, ${keywords})`, 'DESC')
      .limit(CANDIDATES)
      .setParameter('keywords', terms.join(' | '))
      .getRawMany();
    return rows.map((row) => this.toResult(row));
  }

  private passagesQuery(spaceIds: string[]): SelectQueryBuilder<Chunk> {
    return this.chunksRepository
      .createQueryBuilder('chunk')
      .innerJoin('chunk.documentVersion', 'documentVersion')
      .innerJoin('documentVersion.document', 'document', 'document.currentVersionId = documentVersion.id')
      .innerJoin('document.space', 'space')
      .select('chunk.id', 'chunkId')
      .addSelect('document.id', 'documentId')
      .addSelect('document.name', 'documentName')
      .addSelect('space.id', 'spaceId')
      .addSelect('space.name', 'spaceName')
      .addSelect('chunk.pageNumber', 'pageNumber')
      .addSelect('documentVersion.versionNumber', 'versionNumber')
      .addSelect('chunk.content', 'content')
      .where('space.id IN (:...spaceIds)', { spaceIds })
      .andWhere('document.status = :docStatus', { docStatus: DocumentStatus.AVAILABLE })
      .andWhere('document.deletedAt IS NULL')
      .andWhere('space.status = :spaceStatus', { spaceStatus: SpaceStatus.ACTIVE });
  }

  private toResult(row: any): SearchResultItemDto {
    const distance = Number.parseFloat(row.distance);
    return {
      chunkId: row.chunkId,
      documentId: row.documentId,
      documentName: row.documentName,
      spaceId: row.spaceId,
      spaceName: row.spaceName,
      pageNumber: Number(row.pageNumber),
      versionNumber: row.versionNumber === undefined ? undefined : Number(row.versionNumber),
      content: row.content,
      distance: Number.isNaN(distance) ? 1 : distance,
    };
  }

  /**
   * Vérifie que l'utilisateur n'est ni platform_admin ni school_admin.
   */
  private async assertNotAdmin(user: SearchUserContext): Promise<void> {
    if (user.isPlatformAdmin) {
      throw new ForbiddenException('Le chat est réservé aux comptes utilisateurs.');
    }

    const assignments = await this.assignmentsRepository.find({
      where: { userId: user.id, status: AssignmentStatus.ACTIVE },
      relations: ['role'],
    });

    const hasAdminRole = assignments.some(
      (a) =>
        a.role?.code === RoleCode.PLATFORM_ADMIN ||
        a.role?.code === RoleCode.SCHOOL_ADMIN,
    );

    if (hasAdminRole) {
      throw new ForbiddenException('Le chat est réservé aux comptes utilisateurs.');
    }
  }
}
