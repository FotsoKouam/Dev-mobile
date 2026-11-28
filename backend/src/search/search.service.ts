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
import { SearchResultItemDto } from './dto/search-response.dto.js';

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
  ) {}

  /**
   * Effectue une recherche vectorielle restreinte au filtre d'accès utilisateur.
   *
   * Règles impératives (ADR 0003 & Brief) :
   * 1. Garde de rôle : refuse platform_admin et school_admin avec ForbiddenException (403).
   * 2. Filtre d'accès : calcule les space_id accessibles via SpaceAccessService.
   *    Si vide, retourne [] immédiatement sans embedding ni requête vectorielle.
   * 3. Embedding de la question : utilise EmbeddingClient.embedQuery(question).
   *    En cas d'échec : ServiceUnavailableException (503).
   * 4. Requête vectorielle pgvector : porte uniquement sur les espaces accessibles,
   *    avec document.status = 'available' et space.status = 'active'.
   * 5. Journalisation : identifiant utilisateur, nombre de résultats, durée (jamais question ni passages).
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

    // 4. Requête vectorielle avec opérateur cosine distance (<=>)
    // Utilisation stricte des noms de propriétés TypeORM dans les jointures
    const qb = this.chunksRepository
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
      .where('space.id IN (:...spaceIds)', { spaceIds: accessibleSpaceIds })
      .andWhere('document.status = :docStatus', { docStatus: DocumentStatus.AVAILABLE })
      .andWhere('space.status = :spaceStatus', { spaceStatus: SpaceStatus.ACTIVE })
      .andWhere('chunk.embedding IS NOT NULL')
      .orderBy('chunk.embedding <=> :queryVector', 'ASC')
      .limit(limit)
      .setParameter('queryVector', vectorString);

    const rawResults = await qb.getRawMany();

    const results: SearchResultItemDto[] = rawResults.map((raw) => ({
      chunkId: raw.chunkId,
      documentId: raw.documentId,
      documentName: raw.documentName,
      spaceId: raw.spaceId,
      spaceName: raw.spaceName,
      pageNumber: Number(raw.pageNumber),
      content: raw.content,
      distance: Number.parseFloat(raw.distance),
    }));

    const duration = Date.now() - startTime;
    this.logger.log(
      `Recherche utilisateur ${user.id} terminée en ${duration}ms (${results.length} résultat(s))`,
    );

    return results;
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
