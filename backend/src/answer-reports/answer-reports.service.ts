import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, LessThanOrEqual, Repository, SelectQueryBuilder } from 'typeorm';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { PaginatedResponseDto } from '../common/dto/pagination.dto.js';
import { scopeUsersToSchool } from '../common/school-scope.js';
import { MessageRole } from '../conversations/conversation.enums.js';
import { Message } from '../conversations/message.entity.js';
import { SpaceScope } from '../spaces/space.enums.js';
import { Space } from '../spaces/space.entity.js';
import { AnswerReport } from './answer-report.entity.js';
import { AnswerReportStatus } from './answer-report.enums.js';
import { AnswerReportResponseDto } from './dto/answer-report-response.dto.js';
import { CreateAnswerReportDto } from './dto/create-answer-report.dto.js';
import { QueryAnswerReportDto } from './dto/query-answer-report.dto.js';

@Injectable()
export class AnswerReportsService {
  constructor(
    @InjectRepository(AnswerReport)
    private readonly reportsRepository: Repository<AnswerReport>,
    @InjectRepository(Message)
    private readonly messagesRepository: Repository<Message>,
    @InjectRepository(Space)
    private readonly spacesRepository: Repository<Space>,
  ) {}

  async create(userId: string, dto: CreateAnswerReportDto): Promise<void> {
    const message = await this.messagesRepository.findOne({
      where: { id: dto.messageId, role: MessageRole.ASSISTANT, conversation: { userId } },
    });
    if (!message) throw new UnprocessableEntityException('Réponse introuvable');
    await this.reportsRepository.upsert(
      {
        messageId: message.id,
        userId,
        reason: dto.reason,
        comment: dto.comment?.trim() || null,
        status: AnswerReportStatus.OPEN,
      },
      ['messageId', 'userId'],
    );
  }

  async cancel(userId: string, messageId: string): Promise<void> {
    await this.reportsRepository.delete({ messageId, userId });
  }

  async findAll(
    query: QueryAnswerReportDto,
    admin: AuthenticatedUser,
  ): Promise<PaginatedResponseDto<AnswerReportResponseDto>> {
    const qb = this.scopedQuery(admin);
    if (query.status) qb.andWhere('report.status = :status', { status: query.status });
    if (query.reason) qb.andWhere('report.reason = :reason', { reason: query.reason });
    if (query.search?.trim()) {
      qb.andWhere(
        `(message.content ILIKE :search OR report.comment ILIKE :search OR user.email ILIKE :search
          OR CONCAT(user.firstName, ' ', user.lastName) ILIKE :search)`,
        { search: `%${query.search.trim()}%` },
      );
    }
    const [reports, total] = await qb
      .orderBy('report.createdAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    const personalSpaces = await this.findPersonalSpaces(reports);
    return {
      data: await Promise.all(reports.map((report) => this.toResponse(report, personalSpaces))),
      meta: { page: query.page, limit: query.limit, total },
    };
  }

  async updateStatus(
    id: string,
    status: AnswerReportStatus,
    admin: AuthenticatedUser,
  ): Promise<AnswerReportResponseDto> {
    const report = await this.scopedQuery(admin).andWhere('report.id = :id', { id }).getOne();
    if (!report) throw new NotFoundException('Signalement introuvable');
    await this.reportsRepository.update(report.id, { status });
    return this.toResponse({ ...report, status }, await this.findPersonalSpaces([report]));
  }

  private async findPersonalSpaces(reports: AnswerReport[]): Promise<Set<string>> {
    const ids = reports.flatMap(({ message }) => (message.sources ?? []).map(({ spaceId }) => spaceId));
    if (ids.length === 0) return new Set();
    const spaces = await this.spacesRepository.find({
      where: { id: In(ids), scope: SpaceScope.INDIVIDUAL },
      select: ['id'],
    });
    return new Set(spaces.map(({ id }) => id));
  }

  private scopedQuery(admin: AuthenticatedUser): SelectQueryBuilder<AnswerReport> {
    const qb = this.reportsRepository
      .createQueryBuilder('report')
      .innerJoinAndSelect('report.message', 'message')
      .innerJoinAndSelect('report.user', 'user');
    return scopeUsersToSchool(qb, 'report.user_id', admin);
  }

  private async toResponse(report: AnswerReport, personalSpaces: Set<string>): Promise<AnswerReportResponseDto> {
    const hidden = (report.message.sources ?? []).some(({ spaceId }) => personalSpaces.has(spaceId));
    const question = hidden ? null : await this.messagesRepository.findOne({
      where: {
        conversationId: report.message.conversationId,
        role: MessageRole.USER,
        createdAt: LessThanOrEqual(report.message.createdAt),
      },
      order: { createdAt: 'DESC' },
    });
    return {
      id: report.id,
      messageId: report.messageId,
      reason: report.reason,
      comment: report.comment,
      status: report.status,
      user: {
        id: report.user.id,
        name: `${report.user.firstName} ${report.user.lastName}`.trim(),
        email: report.user.email,
      },
      question: question?.content ?? null,
      answer: hidden ? null : report.message.content,
      citations: (hidden ? [] : (report.message.citations ?? [])).map((citation) => ({
        documentId: citation.documentId,
        documentName: citation.documentName,
        spaceName: citation.spaceName,
        pageNumber: citation.pageNumber,
      })),
      createdAt: report.createdAt.toISOString(),
    };
  }
}
