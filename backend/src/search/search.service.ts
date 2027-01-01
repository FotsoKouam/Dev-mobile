import {
  ForbiddenException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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
import { LlmService } from '../llm/llm.service.js';
import { buildRagPrompt, NO_INFO_FALLBACK } from '../llm/prompt-builder.js';
import { validateCitations } from '../llm/citation-validator.js';
import { buildRetrievalQuery } from './follow-up.js';
import { extractKeywords, fuseAndRerank } from './hybrid-ranking.js';

export interface SearchUserContext {
  id: string;
  isPlatformAdmin?: boolean;
}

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

  /**
   * Effectue la recherche vectorielle et génère une réponse rédigée et citée via LLM.
   *
   * Règles impératives (ADR 0001, ADR 0003 & Brief) :
   * 1. Garde de rôle : platform_admin et school_admin refusés avec ForbiddenException (403).
   * 2. Recherche vectorielle amont restreinte aux espaces accessibles.
   * 3. Pas de passage -> pas d'appel au modèle : retour immédiat de la réponse fixe.
   * 4. Génération via LlmService (Gemini).
   * 5. Validation stricte des citations : suppression des marqueurs inventés, repli si 0 citation.
   * 6. Journalisation sécurisée : id utilisateur, nombre de résultats, durée (jamais question ni passages).
   */
  async searchAndAnswer(
    user: SearchUserContext,
    dto: SearchQueryDto,
    previousQuestions: string[] = [],
  ): Promise<SearchAnswerResponseDto> {
    const startTime = Date.now();

    // 1. Recherche vectorielle des passages accessibles (garde admin et filtre d'accès inclus)
    const sources = await this.search(user, {
      ...dto,
      question: buildRetrievalQuery(dto.question, previousQuestions),
    });

    // 2. Pas de passage -> Pas d'appel au modèle
    if (sources.length === 0) {
      const duration = Date.now() - startTime;
      this.logger.log(
        `Génération utilisateur ${user.id} terminée en ${duration}ms (0 source, réponse repli direct sans LLM)`,
      );
      return {
        answer: NO_INFO_FALLBACK,
        citations: [],
        sources: [],
      };
    }

    // 3. Construction du prompt RAG avec délimitation sécurisée
    const prompt = buildRagPrompt(dto.question, sources, previousQuestions);

    // 4. Appel au modèle LLM (Gemini)
    const llmResult = await this.llmService.generate(prompt);

    // 5. Validation et filtrage des citations
    const validated = validateCitations(llmResult.text, sources);

    const duration = Date.now() - startTime;
    this.logger.log(
      `Génération utilisateur ${user.id} terminée en ${duration}ms (${validated.citations.length} citation(s), ${sources.length} source(s))`,
    );

    return {
      answer: validated.answer,
      citations: validated.citations,
      sources,
    };
  }

  /**
   * Effectue une recherche hybride (sens + mots exacts) restreinte au filtre d'accès utilisateur.
   */
  async search(
    user: SearchUserContext,
    dto: SearchQueryDto,
  ): Promise<SearchResultItemDto[]> {
    const startTime = Date.now();

    // 1. Garde de rôle : platform_admin ou school_admin refusés
    await this.assertNotAdmin(user);

    // 2. Filtre d'accès : récupération des espaces accessibles
    const accessibleSpaceIds = await this.spaceAccessService.getAccessibleSpaceIds({
      id: user.id,
      isPlatformAdmin: false,
    });

    if (!accessibleSpaceIds || accessibleSpaceIds.length === 0) {
      const duration = Date.now() - startTime;
      this.logger.log(
        `Recherche utilisateur ${user.id} terminée en ${duration}ms (0 résultat - aucun espace accessible)`,
      );
      return [];
    }

    // 3. Embedding de la question
    let queryVector: number[];
    try {
      queryVector = await this.embeddingClient.embedQuery(dto.question);
    } catch (err: any) {
      this.logger.error(
        `Échec de la vectorisation de la requête pour l'utilisateur ${user.id}: ${err?.message || err}`,
      );
      throw new ServiceUnavailableException('La recherche est temporairement indisponible.');
    }

    const limit = dto.limit ? Math.min(Math.max(dto.limit, 1), 20) : 5;
    const vectorString = `[${queryVector.join(',')}]`;

    // 4. Recherche par le sens (distance cosinus) et recherche par mots exacts, même filtre d'accès
    const candidates = Math.max(limit * 4, 20);
    const semantic = await this.accessibleChunks(accessibleSpaceIds, vectorString)
      .andWhere('chunk.embedding IS NOT NULL')
      .orderBy('chunk.embedding <=> :queryVector', 'ASC')
      .limit(candidates)
      .getRawMany();

    const keywords = extractKeywords(dto.question);
    const tsQuery = "to_tsquery('simple', :tsQuery)";
    const tsVector = "to_tsvector('simple', chunk.content)";
    const lexical =
      keywords.length === 0
        ? []
        : await this.accessibleChunks(accessibleSpaceIds, vectorString)
            .andWhere('chunk.embedding IS NOT NULL')
            .andWhere(`${tsVector} @@ ${tsQuery}`)
            .orderBy(`ts_rank_cd(${tsVector}, ${tsQuery})`, 'DESC')
            .limit(candidates)
            .setParameter('tsQuery', keywords.join(' | '))
            .getRawMany();

    // 5. Fusion des deux listes puis reclassement
    const results = fuseAndRerank(
      semantic.map((raw) => this.toResult(raw)),
      lexical.map((raw) => this.toResult(raw)),
      keywords,
      limit,
    );

    const duration = Date.now() - startTime;
    this.logger.log(
      `Recherche hybride utilisateur ${user.id} terminée en ${duration}ms (${results.length} résultat(s))`,
    );

    return results;
  }

  /** Requête de base : seuls les passages de la version courante de documents accessibles. */
  private accessibleChunks(spaceIds: string[], vectorString: string) {
    return this.chunksRepository
      .createQueryBuilder('chunk')
      .innerJoin('chunk.documentVersion', 'documentVersion')
      .innerJoin('documentVersion.document', 'document')
      .innerJoin('document.space', 'space')
      .select('chunk.id', 'chunkId')
      .addSelect('document.id', 'documentId')
      .addSelect('document.name', 'documentName')
      .addSelect('space.id', 'spaceId')
      .addSelect('space.name', 'spaceName')
      .addSelect('chunk.pageNumber', 'pageNumber')
      .addSelect('chunk.content', 'content')
      .addSelect('(chunk.embedding <=> :queryVector)', 'distance')
      .where('space.id IN (:...spaceIds)', { spaceIds })
      .andWhere('document.status = :docStatus', { docStatus: DocumentStatus.AVAILABLE })
      .andWhere('document.currentVersionId = documentVersion.id')
      .andWhere('document.deletedAt IS NULL')
      .andWhere('space.status = :spaceStatus', { spaceStatus: SpaceStatus.ACTIVE })
      .setParameter('queryVector', vectorString);
  }

  private toResult(raw: any): SearchResultItemDto {
    return {
      chunkId: raw.chunkId,
      documentId: raw.documentId,
      documentName: raw.documentName,
      spaceId: raw.spaceId,
      spaceName: raw.spaceName,
      pageNumber: Number(raw.pageNumber),
      content: raw.content,
      distance: Number.parseFloat(raw.distance),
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
