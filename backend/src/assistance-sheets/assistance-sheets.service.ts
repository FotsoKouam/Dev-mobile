import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, SelectQueryBuilder } from 'typeorm';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { PaginatedResponseDto } from '../common/dto/pagination.dto.js';
import { Document } from '../documents/document.entity.js';
import { DocumentStatus } from '../documents/document.enums.js';
import { SpaceAccessService } from '../spaces/access/space-access.service.js';
import { Space } from '../spaces/space.entity.js';
import { AssistanceSheet, type AssistanceStepData } from './assistance-sheet.entity.js';
import { AssistanceSheetStatus } from './assistance-sheet.enums.js';
import { AssistanceSheetResponseDto, UserAssistanceSheetDto } from './dto/assistance-sheet-response.dto.js';
import { AssistanceStepDto, CreateAssistanceSheetDto } from './dto/create-assistance-sheet.dto.js';
import { QueryAssistanceSheetDto } from './dto/query-assistance-sheet.dto.js';
import { UpdateAssistanceSheetDto } from './dto/update-assistance-sheet.dto.js';

export const QR_PREFIX = 'CAMPUSIA-AR:';

const textOrNull = (value?: string | null) => value?.trim() || null;

@Injectable()
export class AssistanceSheetsService {
  constructor(
    @InjectRepository(AssistanceSheet)
    private readonly sheetsRepository: Repository<AssistanceSheet>,
    @InjectRepository(Space)
    private readonly spacesRepository: Repository<Space>,
    @InjectRepository(Document)
    private readonly documentsRepository: Repository<Document>,
    private readonly spaceAccessService: SpaceAccessService,
  ) {}

  async findAll(
    query: QueryAssistanceSheetDto,
    user: AuthenticatedUser,
  ): Promise<PaginatedResponseDto<AssistanceSheetResponseDto>> {
    const qb = this.scopedQuery(user);
    if (query.spaceId) qb.andWhere('sheet.spaceId = :spaceId', { spaceId: query.spaceId });
    if (query.status) qb.andWhere('sheet.status = :status', { status: query.status });
    if (query.search?.trim()) {
      qb.andWhere('(sheet.name ILIKE :search OR sheet.code ILIKE :search OR sheet.location ILIKE :search)', {
        search: `%${query.search.trim()}%`,
      });
    }
    const [sheets, total] = await qb
      .orderBy('sheet.createdAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    const names = await this.documentNames(sheets);
    return {
      data: sheets.map((s) => this.toResponse(s, names)),
      meta: { page: query.page, limit: query.limit, total },
    };
  }

  async findOne(id: string, user: AuthenticatedUser): Promise<AssistanceSheetResponseDto> {
    const sheet = await this.findScoped(id, user);
    return this.toResponse(sheet, await this.documentNames([sheet]));
  }

  async create(dto: CreateAssistanceSheetDto, user: AuthenticatedUser): Promise<AssistanceSheetResponseDto> {
    await this.assertSpace(dto.spaceId, user);
    await this.assertDocuments(dto.steps, dto.spaceId);
    if (await this.sheetsRepository.findOne({ where: { code: dto.code } })) {
      throw new ConflictException('Ce code est déjà utilisé par une autre fiche');
    }
    const saved = await this.sheetsRepository.save(
      this.sheetsRepository.create({
        code: dto.code,
        name: dto.name.trim(),
        location: textOrNull(dto.location),
        description: textOrNull(dto.description),
        spaceId: dto.spaceId,
        steps: this.toStepData(dto.steps),
        status: AssistanceSheetStatus.ACTIVE,
      }),
    );
    return this.findOne(saved.id, user);
  }

  async update(id: string, dto: UpdateAssistanceSheetDto, user: AuthenticatedUser): Promise<AssistanceSheetResponseDto> {
    const sheet = await this.findScoped(id, user);
    const spaceId = dto.spaceId ?? sheet.spaceId;
    if (dto.spaceId && dto.spaceId !== sheet.spaceId) await this.assertSpace(dto.spaceId, user);
    if (dto.steps || dto.spaceId) await this.assertDocuments(dto.steps ?? sheet.steps, spaceId);
    await this.sheetsRepository.update(sheet.id, {
      spaceId,
      ...(dto.name !== undefined && { name: dto.name.trim() }),
      ...(dto.location !== undefined && { location: textOrNull(dto.location) }),
      ...(dto.description !== undefined && { description: textOrNull(dto.description) }),
      ...(dto.steps !== undefined && { steps: this.toStepData(dto.steps) }),
      ...(dto.status !== undefined && { status: dto.status }),
    });
    return this.findOne(id, user);
  }

  async findForUser(code: string, user: AuthenticatedUser): Promise<UserAssistanceSheetDto> {
    const spaceIds = await this.spaceAccessService.getAccessibleSpaceIds({ id: user.id, isPlatformAdmin: false });
    const sheet =
      spaceIds.length === 0
        ? null
        : await this.sheetsRepository.findOne({
            where: { code: code.trim().toUpperCase(), status: AssistanceSheetStatus.ACTIVE, spaceId: In(spaceIds) },
            relations: ['space'],
          });
    if (!sheet) throw new NotFoundException('Fiche introuvable');
    const names = await this.documentNames([sheet], true);
    return {
      code: sheet.code,
      name: sheet.name,
      location: sheet.location,
      description: sheet.description,
      spaceName: sheet.space?.name ?? null,
      updatedAt: sheet.updatedAt.toISOString(),
      steps: sheet.steps.map((s) => {
        const documentName = s.documentId ? names.get(s.documentId) : undefined;
        return {
          title: s.title,
          instruction: s.instruction,
          warning: s.warning ?? null,
          proof:
            s.documentId && documentName
              ? { documentId: s.documentId, documentName, page: s.pageNumber ?? null, excerpt: s.excerpt ?? null }
              : null,
        };
      }),
    };
  }

  private scopedQuery(user: AuthenticatedUser): SelectQueryBuilder<AssistanceSheet> {
    const qb = this.sheetsRepository
      .createQueryBuilder('sheet')
      .innerJoinAndSelect('sheet.space', 'space')
      .leftJoinAndSelect('space.school', 'school');
    if (!user.isPlatformAdmin) {
      if (!user.schoolId) throw new ForbiddenException('Périmètre d école non défini pour cet administrateur');
      qb.andWhere('space.schoolId = :scopedSchoolId', { scopedSchoolId: user.schoolId });
    }
    return qb;
  }

  private async findScoped(id: string, user: AuthenticatedUser): Promise<AssistanceSheet> {
    const sheet = await this.scopedQuery(user).andWhere('sheet.id = :id', { id }).getOne();
    if (!sheet) throw new NotFoundException('Fiche introuvable');
    return sheet;
  }

  private async assertSpace(spaceId: string, user: AuthenticatedUser): Promise<void> {
    const space = await this.spacesRepository.findOne({ where: { id: spaceId } });
    if (!space || (!user.isPlatformAdmin && space.schoolId !== user.schoolId)) {
      throw new NotFoundException('Espace introuvable');
    }
  }

  private async assertDocuments(steps: Pick<AssistanceStepData, 'documentId'>[], spaceId: string): Promise<void> {
    const ids = [...new Set(steps.map((s) => s.documentId).filter((id): id is string => !!id))];
    if (ids.length === 0) return;
    const found = await this.documentsRepository.count({ where: { id: In(ids), spaceId } });
    if (found !== ids.length) {
      throw new BadRequestException('Chaque document de preuve doit appartenir à l espace de la fiche');
    }
  }

  private toStepData(steps: AssistanceStepDto[]): AssistanceStepData[] {
    return steps.map((s) => ({
      title: s.title.trim(),
      instruction: s.instruction.trim(),
      warning: textOrNull(s.warning),
      documentId: s.documentId ?? null,
      pageNumber: s.documentId ? (s.pageNumber ?? null) : null,
      excerpt: s.documentId ? textOrNull(s.excerpt) : null,
    }));
  }

  private async documentNames(sheets: AssistanceSheet[], onlyReadable = false): Promise<Map<string, string>> {
    const ids = [...new Set(sheets.flatMap((s) => s.steps.map((x) => x.documentId)).filter((id): id is string => !!id))];
    if (ids.length === 0) return new Map();
    const documents = await this.documentsRepository.find({
      where: {
        id: In(ids),
        ...(onlyReadable && { status: DocumentStatus.AVAILABLE, spaceId: In(sheets.map((s) => s.spaceId)) }),
      },
      select: ['id', 'name'],
    });
    return new Map(documents.map((d) => [d.id, d.name]));
  }

  private toResponse(sheet: AssistanceSheet, names: Map<string, string>): AssistanceSheetResponseDto {
    return {
      id: sheet.id,
      code: sheet.code,
      qrContent: `${QR_PREFIX}${sheet.code}`,
      name: sheet.name,
      location: sheet.location,
      description: sheet.description,
      space: { id: sheet.spaceId, name: sheet.space?.name ?? '' },
      school: sheet.space?.school ? { id: sheet.space.school.id, name: sheet.space.school.name } : null,
      steps: sheet.steps.map((s) => ({
        title: s.title,
        instruction: s.instruction,
        warning: s.warning ?? null,
        documentId: s.documentId ?? null,
        documentName: (s.documentId && names.get(s.documentId)) || null,
        pageNumber: s.pageNumber ?? null,
        excerpt: s.excerpt ?? null,
      })),
      status: sheet.status,
      createdAt: sheet.createdAt.toISOString(),
      updatedAt: sheet.updatedAt.toISOString(),
    };
  }
}
