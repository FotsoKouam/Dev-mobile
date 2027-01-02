import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository, SelectQueryBuilder } from 'typeorm';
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
import { Chunk } from '../documents/chunk/chunk.entity.js';
import { UserDocumentPagesResponseDto } from './dto/user-document-pages-response.dto.js';
import { joinChunks } from '../documents/join-chunks.js';

export interface UserDocumentFile {
  buffer: Buffer;
  filename: string;
  mimeType: string;
}

@Injectable()
export class UserDocumentsService {
  constructor(
    @InjectRepository(Document)
    private readonly documentsRepository: Repository<Document>,
    private readonly spaceAccessService: SpaceAccessService,
    private readonly storageService: StorageService,
    @InjectRepository(Chunk)
    private readonly chunksRepository: Repository<Chunk>,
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

  async findAvailableIds(userId: string, documentIds: string[]): Promise<Set<string>> {
    if (documentIds.length === 0) return new Set();
    const spaceIds = await this.spaceAccessService.getAccessibleSpaceIds({ id: userId, isPlatformAdmin: false });
    if (spaceIds.length === 0) return new Set();
    const documents = await this.baseQuery(spaceIds)
      .andWhere('document.id IN (:...documentIds)', { documentIds })
      .getMany();
    return new Set(documents.map(({ id }) => id));
  }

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

  async pages(user: AuthenticatedUser, documentId: string, page?: number): Promise<UserDocumentPagesResponseDto> {
    const document = await this.findAccessible(user, documentId);
    const version = document.currentVersion!;
    const chunks = await this.chunksRepository.find({
      where: {
        documentVersionId: version.id,
        ...(page === undefined ? {} : { pageNumber: Between(page - 1, page + 1) }),
      },
      order: { chunkIndex: 'ASC' },
    });
    const pages = new Map<number, string>();
    for (const { pageNumber, content } of chunks) {
      pages.set(pageNumber, joinChunks(pages.get(pageNumber) ?? '', content));
    }
    return {
      documentId: document.id,
      name: document.name,
      versionId: version.id,
      versionNumber: version.versionNumber,
      pages: [...pages].sort(([a], [b]) => a - b).map(([pageNumber, text]) => ({ pageNumber, text })),
    };
  }

  private async findAccessible(user: AuthenticatedUser, documentId: string): Promise<Document> {
    const spaceIds = await this.spaceAccessService.getAccessibleSpaceIds({
      id: user.id,
      isPlatformAdmin: false,
    });
    const document =
      spaceIds.length === 0
        ? null
        : await this.baseQuery(spaceIds).andWhere('document.id = :documentId', { documentId }).getOne();
    if (!document) {
      throw new NotFoundException('Document introuvable');
    }
    return document;
  }

  async download(user: AuthenticatedUser, documentId: string): Promise<UserDocumentFile> {
    const document = await this.findAccessible(user, documentId);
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
      .andWhere('document.deletedAt IS NULL')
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
