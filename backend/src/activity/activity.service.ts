import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { PaginatedResponseDto } from '../common/dto/pagination.dto.js';
import { requireSchool, scopeUsersToSchool } from '../common/school-scope.js';
import { Conversation } from '../conversations/conversation.entity.js';
import { MessageRole } from '../conversations/conversation.enums.js';
import { Message } from '../conversations/message.entity.js';
import { Document } from '../documents/document.entity.js';
import { DocumentStatus } from '../documents/document.enums.js';
import {
  ActivitySummaryDto,
  ConversationActivityDto,
  DailyQuestionsDto,
  ProcessingDocumentDto,
} from './dto/activity-response.dto.js';
import {
  QueryConversationActivityDto,
  QueryProcessingDto,
  UNFINISHED_STATUSES,
} from './dto/query-activity.dto.js';

const DAY = 24 * 60 * 60 * 1000;
const UNANSWERED = `message.role = 'assistant' AND COALESCE(jsonb_array_length(message.citations), 0) = 0`;
const QUESTION = `message.role = 'user'`;

@Injectable()
export class ActivityService {
  constructor(
    @InjectRepository(Conversation)
    private readonly conversationsRepository: Repository<Conversation>,
    @InjectRepository(Message)
    private readonly messagesRepository: Repository<Message>,
    @InjectRepository(Document)
    private readonly documentsRepository: Repository<Document>,
  ) {}

  async getSummary(days: number, admin: AuthenticatedUser): Promise<ActivitySummaryDto> {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const since = new Date(today.getTime() - (days - 1) * DAY);
    const messages = () =>
      scopeUsersToSchool(
        this.messagesRepository
          .createQueryBuilder('message')
          .innerJoin('message.conversation', 'conversation')
          .where('message.createdAt >= :since', { since }),
        'conversation.user_id',
        admin,
      );

    const [totals, daily, documents] = await Promise.all([
      messages()
        .select(`COUNT(*) FILTER (WHERE ${QUESTION})`, 'questions')
        .addSelect(`COUNT(*) FILTER (WHERE message.role = 'assistant')`, 'answers')
        .addSelect(`COUNT(*) FILTER (WHERE ${UNANSWERED})`, 'unanswered')
        .addSelect('COUNT(DISTINCT conversation.userId)', 'activeUsers')
        .getRawOne(),
      messages()
        .andWhere('message.role = :role', { role: MessageRole.USER })
        .select(`to_char(message.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')`, 'date')
        .addSelect('COUNT(*)', 'questions')
        .groupBy('date')
        .getRawMany<{ date: string; questions: string }>(),
      this.unfinishedDocuments(admin)
        .select('document.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .groupBy('document.status')
        .getRawMany<{ status: DocumentStatus; count: string }>(),
    ]);

    const errors = Number(documents.find((row) => row.status === DocumentStatus.ERROR)?.count ?? 0);
    const unfinished = documents.reduce((sum, row) => sum + Number(row.count), 0);
    return {
      days,
      questions: Number(totals.questions),
      answers: Number(totals.answers),
      unanswered: Number(totals.unanswered),
      activeUsers: Number(totals.activeUsers),
      processing: unfinished - errors,
      errors,
      daily: this.fillDays(since, days, new Map(daily.map((row) => [row.date, Number(row.questions)]))),
    };
  }

  async getConversations(
    query: QueryConversationActivityDto,
    admin: AuthenticatedUser,
  ): Promise<PaginatedResponseDto<ConversationActivityDto>> {
    const qb = scopeUsersToSchool(
      this.conversationsRepository.createQueryBuilder('conversation').innerJoinAndSelect('conversation.user', 'user'),
      'conversation.user_id',
      admin,
    );
    if (query.search?.trim()) {
      qb.andWhere(`(user.email ILIKE :search OR CONCAT(user.firstName, ' ', user.lastName) ILIKE :search)`, {
        search: `%${query.search.trim()}%`,
      });
    }
    const [conversations, total] = await qb
      .orderBy('conversation.updatedAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    const counts = await this.countMessages(conversations.map((conversation) => conversation.id));
    return {
      data: conversations.map((conversation) => ({
        id: conversation.id,
        user: {
          id: conversation.user.id,
          name: `${conversation.user.firstName} ${conversation.user.lastName}`.trim(),
          email: conversation.user.email,
        },
        questions: counts.get(conversation.id)?.questions ?? 0,
        unanswered: counts.get(conversation.id)?.unanswered ?? 0,
        createdAt: conversation.createdAt.toISOString(),
        updatedAt: conversation.updatedAt.toISOString(),
      })),
      meta: { page: query.page, limit: query.limit, total },
    };
  }

  async getProcessing(
    query: QueryProcessingDto,
    admin: AuthenticatedUser,
  ): Promise<PaginatedResponseDto<ProcessingDocumentDto>> {
    const qb = this.unfinishedDocuments(admin).addSelect(['space.id', 'space.name']);
    if (query.status) qb.andWhere('document.status = :status', { status: query.status });
    const [documents, total] = await qb
      .orderBy('document.updatedAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return {
      data: documents.map((document) => ({
        id: document.id,
        name: document.name,
        status: document.status,
        errorMessage: document.errorMessage ?? null,
        spaceName: document.space.name,
        updatedAt: document.updatedAt.toISOString(),
      })),
      meta: { page: query.page, limit: query.limit, total },
    };
  }

  private unfinishedDocuments(admin: AuthenticatedUser): SelectQueryBuilder<Document> {
    const qb = this.documentsRepository
      .createQueryBuilder('document')
      .innerJoin('document.space', 'space')
      .where('document.status IN (:...statuses)', { statuses: UNFINISHED_STATUSES });
    return admin.isPlatformAdmin
      ? qb
      : qb.andWhere('space.schoolId = :schoolId', { schoolId: requireSchool(admin) });
  }

  private async countMessages(
    conversationIds: string[],
  ): Promise<Map<string, { questions: number; unanswered: number }>> {
    if (conversationIds.length === 0) return new Map();
    const rows = await this.messagesRepository
      .createQueryBuilder('message')
      .select('message.conversationId', 'id')
      .addSelect(`COUNT(*) FILTER (WHERE ${QUESTION})`, 'questions')
      .addSelect(`COUNT(*) FILTER (WHERE ${UNANSWERED})`, 'unanswered')
      .where('message.conversationId IN (:...conversationIds)', { conversationIds })
      .groupBy('message.conversationId')
      .getRawMany<{ id: string; questions: string; unanswered: string }>();
    return new Map(
      rows.map((row) => [row.id, { questions: Number(row.questions), unanswered: Number(row.unanswered) }]),
    );
  }

  private fillDays(since: Date, days: number, counts: Map<string, number>): DailyQuestionsDto[] {
    return Array.from({ length: days }, (_, index) => {
      const date = new Date(since.getTime() + index * DAY).toISOString().slice(0, 10);
      return { date, questions: counts.get(date) ?? 0 };
    });
  }
}
