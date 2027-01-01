import { ForbiddenException, Injectable, UnprocessableEntityException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, LessThanOrEqual, Repository } from 'typeorm';
import { AssignmentStatus } from '../assignments/enums/assignment-status.enum.js';
import type { PaginatedResponseDto } from '../common/dto/pagination.dto.js';
import { MessageRole } from '../conversations/conversation.enums.js';
import { Message } from '../conversations/message.entity.js';
import { SpaceScope } from '../spaces/space.enums.js';
import { Space } from '../spaces/space.entity.js';
import { AnswerReport } from './answer-report.entity.js';
import type { AnswerReportResponseDto } from './dto/answer-report-response.dto.js';
import type { CreateAnswerReportDto } from './dto/create-answer-report.dto.js';
import type { QueryAnswerReportsDto } from './dto/query-answer-reports.dto.js';

export interface ReportViewer {
  id: string;
  isPlatformAdmin?: boolean;
  schoolId?: string | null;
}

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

  /** Enregistre (ou met à jour) le signalement d'une réponse de ses propres conversations. */
  async create(userId: string, dto: CreateAnswerReportDto): Promise<{ id: string; messageId: string }> {
    const message = await this.messagesRepository.findOne({
      where: { id: dto.messageId, role: MessageRole.ASSISTANT },
      relations: ['conversation'],
    });
    // 422 et non 404 : le mobile garde en file les signalements qui reçoivent 404 (route absente)
    if (!message || message.conversation.userId !== userId) {
      throw new UnprocessableEntityException('Réponse introuvable.');
    }

    const existing = await this.reportsRepository.findOne({
      where: { messageId: dto.messageId, userId },
    });
    const report = existing ?? this.reportsRepository.create({ messageId: dto.messageId, userId });
    report.reason = dto.reason;
    report.comment = dto.comment?.trim() || null;

    const saved = await this.reportsRepository.save(report);
    return { id: saved.id, messageId: saved.messageId };
  }

  /** Retire son propre signalement ; sans effet s'il n'existe pas. */
  async cancel(userId: string, messageId: string): Promise<void> {
    await this.reportsRepository.delete({ messageId, userId });
  }

  async list(
    viewer: ReportViewer,
    query: QueryAnswerReportsDto,
  ): Promise<PaginatedResponseDto<AnswerReportResponseDto>> {
    const qb = this.reportsRepository
      .createQueryBuilder('report')
      .innerJoinAndSelect('report.message', 'message')
      .innerJoinAndSelect('report.user', 'user');

    // Un administrateur d'école ne voit que les signalements des utilisateurs de son école
    if (!viewer.isPlatformAdmin) {
      if (!viewer.schoolId) {
        throw new ForbiddenException('Périmètre d école non défini pour cet administrateur.');
      }
      qb.andWhere(
        `EXISTS (SELECT 1 FROM assignments a WHERE a.user_id = report.user_id
           AND a.school_id = :schoolId AND a.status = :activeStatus)`,
        { schoolId: viewer.schoolId, activeStatus: AssignmentStatus.ACTIVE },
      );
    }
    if (query.reason) {
      qb.andWhere('report.reason = :reason', { reason: query.reason });
    }

    const [reports, total] = await qb
      .orderBy('report.createdAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    const personalSpaces = await this.findPersonalSpaces(reports);
    const data = await Promise.all(reports.map((r) => this.toResponse(r, personalSpaces)));
    return { data, meta: { page: query.page, limit: query.limit, total } };
  }

  /** Les espaces personnels ne sont jamais visibles dans le portail (conventions §5). */
  private async findPersonalSpaces(reports: AnswerReport[]): Promise<Set<string>> {
    const ids = reports.flatMap((r) => (r.message.sources ?? []).map((s) => s.spaceId));
    if (ids.length === 0) return new Set();
    const spaces = await this.spacesRepository.find({
      where: { id: In(ids), scope: SpaceScope.INDIVIDUAL },
      select: ['id'],
    });
    return new Set(spaces.map((s) => s.id));
  }

  private async toResponse(
    report: AnswerReport,
    personalSpaces: Set<string>,
  ): Promise<AnswerReportResponseDto> {
    const { message, user } = report;
    const hidden = (message.sources ?? []).some((s) => personalSpaces.has(s.spaceId));
    const question = hidden
      ? null
      : await this.messagesRepository.findOne({
          where: {
            conversationId: message.conversationId,
            role: MessageRole.USER,
            createdAt: LessThanOrEqual(message.createdAt),
          },
          order: { createdAt: 'DESC' },
        });

    return {
      id: report.id,
      messageId: report.messageId,
      reason: report.reason,
      comment: report.comment,
      createdAt: report.createdAt,
      reporter: {
        id: user.id,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email,
        email: user.email,
      },
      question: question?.content ?? null,
      answer: hidden ? null : message.content,
      citations: hidden
        ? []
        : (message.citations ?? []).map((c) => ({
            documentName: c.documentName,
            spaceName: c.spaceName,
            pageNumber: c.pageNumber,
          })),
    };
  }
}
