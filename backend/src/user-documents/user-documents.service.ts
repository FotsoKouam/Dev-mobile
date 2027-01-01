import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Document } from '../documents/document.entity.js';
import { DocumentStatus } from '../documents/document.enums.js';
import { StorageService } from '../documents/storage/storage.service.js';
import { SpaceAccessService } from '../spaces/access/space-access.service.js';
import { SpaceStatus } from '../spaces/space.enums.js';
import { PaginatedResponseDto } from '../common/dto/pagination.dto.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { QueryUserDocumentsDto } from './dto/query-user-documents.dto.js';
import { UserDocumentResponseDto } from './dto/user-document-response.dto.js';
import { UserDocumentsManifestResponseDto } from './dto/user-documents-manifest-response.dto.js';

export interface UserDocumentFile {
  buffer: Buffer;
  filename: string;
  mimeType: string;
}

/**
 * Documents visibles par un utilisateur (étudiant, enseignant...).
 * Règle d'accès unique : SpaceAccessService.getAccessibleSpaceIds.
 * Seuls les documents « available » d'un espace actif sont exposés.
 */
@Injectable()
export class UserDocumentsService {
  constructor(
    @InjectRepository(Document)
    private readonly documentsRepository: Repository<Document>,
    private readonly spaceAccessService: SpaceAccessService,
    private readonly storageService: StorageService,
  ) {}

  async list(
    user: AuthenticatedUser,
    query: QueryUserDocumentsDto,
  ): Promise<PaginatedResponseDto<UserDocumentResponseDto>> {
    const spaceIds = await this.spaceAccessService.getAccessibleSpaceIds({
      id: user.id,
      isPlatformAdmin: false,
    });
    if (spaceIds.length === 0) {
      return { data: [], meta: { page: query.page, limit: query.limit, total: 0 } };
    }

    const qb = this.baseQuery(spaceIds);
    if (query.spaceId) {
      qb.andWhere('document.spaceId = :spaceId', { spaceId: query.spaceId });
    }
    if (query.search) {
      qb.andWhere('document.name ILIKE :search', { search: `%${query.search}%` });
    }
    const [documents, total] = await qb
      .orderBy('document.name', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return {
      data: documents.map((d) => this.toResponse(d)),
      meta: { page: query.page, limit: query.limit, total },
    };
  }

  /** Liste légère (id + version + empreinte) pour la synchronisation différentielle du téléphone. */
  async manifest(user: AuthenticatedUser): Promise<UserDocumentsManifestResponseDto> {
    const spaceIds = await this.spaceAccessService.getAccessibleSpaceIds({
      id: user.id,
      isPlatformAdmin: false,
    });
    const documents =
      spaceIds.length === 0 ? [] : await this.baseQuery(spaceIds).orderBy('document.id', 'ASC').getMany();
    return {
      items: documents.map((d) => ({
        id: d.id,
        versionId: d.currentVersion!.id,
        versionNumber: d.currentVersion!.versionNumber,
        sizeBytes: Number(d.currentVersion!.sizeBytes),
        checksumSha256: d.currentVersion!.checksumSha256,
      })),
      generatedAt: new Date().toISOString(),
    };
  }

  async download(user: AuthenticatedUser, documentId: string): Promise<UserDocumentFile> {
    const spaceIds = await this.spaceAccessService.getAccessibleSpaceIds({
      id: user.id,
      isPlatformAdmin: false,
    });
    // 404 (et non 403) pour ne pas révéler l'existence d'un document non autorisé
    const document =
      spaceIds.length === 0
        ? null
        : await this.baseQuery(spaceIds).andWhere('document.id = :documentId', { documentId }).getOne();
    if (!document) {
      throw new NotFoundException('Document introuvable');
    }
    const version = document.currentVersion!;
    return {
      buffer: await this.storageService.readFile(version.storageKey),
      filename: version.originalFilename.replace(/[^\w.\- ]/g, '_'),
      mimeType: version.mimeType,
    };
  }

  private baseQuery(spaceIds: string[]): SelectQueryBuilder<Document> {
    return this.documentsRepository
      .createQueryBuilder('document')
      .innerJoinAndSelect('document.space', 'space')
      .innerJoinAndSelect('document.currentVersion', 'version')
      .where('document.spaceId IN (:...spaceIds)', { spaceIds })
      .andWhere('document.status = :status', { status: DocumentStatus.AVAILABLE })
      .andWhere('space.status = :spaceStatus', { spaceStatus: SpaceStatus.ACTIVE });
  }

  private toResponse(d: Document): UserDocumentResponseDto {
    const v = d.currentVersion!;
    return {
      id: d.id,
      name: d.name,
      fileType: d.fileType,
      spaceId: d.spaceId,
      spaceName: d.space.name,
      versionId: v.id,
      versionNumber: v.versionNumber,
      mimeType: v.mimeType,
      sizeBytes: Number(v.sizeBytes),
      checksumSha256: v.checksumSha256,
      updatedAt: d.updatedAt.toISOString(),
    };
  }
}
