import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AssignmentStatus } from '../assignments/enums/assignment-status.enum.js';
import { MessageRole } from '../conversations/conversation.enums.js';
import { Conversation } from '../conversations/conversation.entity.js';
import { Message } from '../conversations/message.entity.js';
import { NO_INFO_FALLBACK } from '../llm/prompt-builder.js';
import type {
  ConversationActivityResponseDto,
  QueryConversationActivityDto,
} from './conversation-monitoring.dto.js';

export interface MonitoringViewer {
  id: string;
  isPlatformAdmin?: boolean;
  schoolId?: string | null;
}

interface CountRow {
  conversationId: string;
  questions: string;
  answers: string;
  unanswered: string;
}

@Injectable()
export class ConversationMonitoringService {
  constructor(
    @InjectRepository(Conversation)
    private readonly conversationsRepository: Repository<Conversation>,
    @InjectRepository(Message)
    private readonly messagesRepository: Repository<Message>,
  ) {}

  async list(
    viewer: MonitoringViewer,
    query: QueryConversationActivityDto,
  ): Promise<ConversationActivityResponseDto> {
    const [conversations, total] = await this.scopedQuery(viewer, query.search)
      .addSelect(['user.id', 'user.firstName', 'user.lastName', 'user.email'])
      .orderBy('conversation.updatedAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    const counts = new Map<string, CountRow>();
    if (conversations.length > 0) {
      const rows = await this.countQuery()
        .addSelect('message.conversationId', 'conversationId')
        .where('message.conversationId IN (:...ids)', { ids: conversations.map((c) => c.id) })
        .groupBy('message.conversationId')
        .getRawMany<CountRow>();
      rows.forEach((r) => counts.set(r.conversationId, r));
    }

    // Totaux sur tout le périmètre filtré, pas seulement la page affichée
    const scope = this.scopedQuery(viewer, query.search).select('conversation.id');
    const totals = await this.countQuery()
      .where(`message.conversationId IN (${scope.getQuery()})`)
      .setParameters(scope.getParameters())
      .getRawOne<CountRow>();

    const failed = (row?: CountRow) => Math.max(0, Number(row?.questions ?? 0) - Number(row?.answers ?? 0));

    return {
      data: conversations.map((c) => {
        const row = counts.get(c.id);
        return {
          id: c.id,
          user: {
            name: `${c.user.firstName || ''} ${c.user.lastName || ''}`.trim() || c.user.email,
            email: c.user.email,
          },
          status: c.status,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
          questionCount: Number(row?.questions ?? 0),
          unansweredCount: Number(row?.unanswered ?? 0),
          failedCount: failed(row),
        };
      }),
      meta: { page: query.page, limit: query.limit, total },
      summary: {
        conversations: total,
        questions: Number(totals?.questions ?? 0),
        unanswered: Number(totals?.unanswered ?? 0),
        failed: failed(totals),
      },
    };
  }

  private countQuery() {
    return this.messagesRepository
      .createQueryBuilder('message')
      .select('COUNT(*) FILTER (WHERE message.role = :userRole)', 'questions')
      .addSelect('COUNT(*) FILTER (WHERE message.role = :assistantRole)', 'answers')
      .addSelect('COUNT(*) FILTER (WHERE message.content = :fallback)', 'unanswered')
      .setParameters({
        userRole: MessageRole.USER,
        assistantRole: MessageRole.ASSISTANT,
        fallback: NO_INFO_FALLBACK,
      });
  }

  /** Un administrateur d'école ne voit que les utilisateurs de son école. */
  private scopedQuery(viewer: MonitoringViewer, search?: string) {
    const qb = this.conversationsRepository
      .createQueryBuilder('conversation')
      .innerJoin('conversation.user', 'user');

    if (!viewer.isPlatformAdmin) {
      if (!viewer.schoolId) {
        throw new ForbiddenException('Périmètre d école non défini pour cet administrateur.');
      }
      qb.andWhere(
        `EXISTS (SELECT 1 FROM assignments a WHERE a.user_id = conversation.user_id
           AND a.school_id = :schoolId AND a.status = :activeStatus)`,
        { schoolId: viewer.schoolId, activeStatus: AssignmentStatus.ACTIVE },
      );
    }
    if (search?.trim()) {
      qb.andWhere("(user.email ILIKE :search OR CONCAT(user.firstName, ' ', user.lastName) ILIKE :search)", {
        search: `%${search.trim()}%`,
      });
    }
    return qb;
  }
}
