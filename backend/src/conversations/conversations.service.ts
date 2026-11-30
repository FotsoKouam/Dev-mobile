import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from './conversation.entity.js';
import { Message } from './message.entity.js';
import { ConversationStatus, MessageRole } from './conversation.enums.js';
import { SearchService } from '../search/search.service.js';
import { Assignment } from '../assignments/assignment.entity.js';
import { AssignmentStatus } from '../assignments/enums/assignment-status.enum.js';
import { RoleCode } from '../roles/enums/role-code.enum.js';
import { CreateConversationDto } from './dto/create-conversation.dto.js';
import { PostMessageDto } from './dto/post-message.dto.js';
import { UpdateConversationDto } from './dto/update-conversation.dto.js';
import {
  ConversationDetailDto,
  ConversationListItemDto,
  ConversationListResponseDto,
} from './dto/conversation-response.dto.js';
import {
  MessageResponseDto,
  PostMessageResponseDto,
} from './dto/message-response.dto.js';

export interface ConversationsUserContext {
  id: string;
  isPlatformAdmin?: boolean;
}

const DEFAULT_CONVERSATION_TITLE = 'Nouvelle conversation';

@Injectable()
export class ConversationsService {
  private readonly logger = new Logger(ConversationsService.name);

  constructor(
    @InjectRepository(Conversation)
    private readonly conversationsRepository: Repository<Conversation>,
    @InjectRepository(Message)
    private readonly messagesRepository: Repository<Message>,
    @InjectRepository(Assignment)
    private readonly assignmentsRepository: Repository<Assignment>,
    private readonly searchService: SearchService,
  ) {}

  /**
   * Vérifie que l'utilisateur n'est ni platform_admin ni school_admin.
   */
  async assertNotAdmin(user: ConversationsUserContext): Promise<void> {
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

  /**
   * Crée une conversation vide pour l'utilisateur connecté.
   */
  async createConversation(
    user: ConversationsUserContext,
    dto: CreateConversationDto,
  ): Promise<ConversationListItemDto> {
    await this.assertNotAdmin(user);

    const title = dto.title?.trim() || DEFAULT_CONVERSATION_TITLE;

    const conversation = this.conversationsRepository.create({
      userId: user.id,
      title,
      status: ConversationStatus.ACTIVE,
    });

    const saved = await this.conversationsRepository.save(conversation);
    this.logger.log(`Conversation créée : ${saved.id} pour l'utilisateur ${user.id}`);

    return {
      id: saved.id,
      userId: saved.userId,
      title: saved.title,
      status: saved.status,
      createdAt: saved.createdAt,
      updatedAt: saved.updatedAt,
    };
  }

  /**
   * Liste les conversations de l'utilisateur, paginées et triées par updated_at DESC.
   */
  async listConversations(
    user: ConversationsUserContext,
    page = 1,
    limit = 20,
  ): Promise<ConversationListResponseDto> {
    await this.assertNotAdmin(user);

    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(Math.max(1, Number(limit) || 20), 50);

    const [items, total] = await this.conversationsRepository.findAndCount({
      where: { userId: user.id },
      order: { updatedAt: 'DESC' },
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
    });

    return {
      data: items.map((conv) => ({
        id: conv.id,
        userId: conv.userId,
        title: conv.title,
        status: conv.status,
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt,
      })),
      meta: {
        page: safePage,
        limit: safeLimit,
        total,
      },
    };
  }

  /**
   * Récupère une conversation spécifique et ses messages pour l'utilisateur connecté.
   * Renvoie 404 si la conversation n'appartient pas à l'utilisateur.
   */
  async getConversation(
    user: ConversationsUserContext,
    conversationId: string,
    page = 1,
    limit = 50,
  ): Promise<ConversationDetailDto> {
    await this.assertNotAdmin(user);

    const conversation = await this.conversationsRepository.findOne({
      where: { id: conversationId, userId: user.id },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation introuvable.');
    }

    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(Math.max(1, Number(limit) || 50), 100);

    const [messages, totalMessages] = await this.messagesRepository.findAndCount({
      where: { conversationId: conversation.id },
      order: { createdAt: 'ASC' },
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
    });

    return {
      id: conversation.id,
      userId: conversation.userId,
      title: conversation.title,
      status: conversation.status,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
      messages: messages.map((m) => this.mapMessageToDto(m)),
      messagesMeta: {
        page: safePage,
        limit: safeLimit,
        total: totalMessages,
      },
    };
  }

  /**
   * Modifie le titre ou le statut d'une conversation (ex: archivage).
   */
  async updateConversation(
    user: ConversationsUserContext,
    conversationId: string,
    dto: UpdateConversationDto,
  ): Promise<ConversationListItemDto> {
    await this.assertNotAdmin(user);

    const conversation = await this.conversationsRepository.findOne({
      where: { id: conversationId, userId: user.id },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation introuvable.');
    }

    if (dto.title !== undefined) {
      const trimmedTitle = dto.title.trim();
      conversation.title = trimmedTitle || DEFAULT_CONVERSATION_TITLE;
    }

    if (dto.status !== undefined) {
      conversation.status = dto.status;
    }

    const updated = await this.conversationsRepository.save(conversation);
    this.logger.log(`Conversation modifiée : ${updated.id} pour l'utilisateur ${user.id}`);

    return {
      id: updated.id,
      userId: updated.userId,
      title: updated.title,
      status: updated.status,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }

  /**
   * Ajoute un message utilisateur et génère la réponse assistant via le pipeline RAG.
   * Si la génération échoue (503), le message utilisateur reste enregistré et l'erreur est propagée.
   */
  async postMessage(
    user: ConversationsUserContext,
    conversationId: string,
    dto: PostMessageDto,
  ): Promise<PostMessageResponseDto> {
    await this.assertNotAdmin(user);

    // 1. Vérification de la propriété stricte (404 si inexistante ou non propriétaire)
    const conversation = await this.conversationsRepository.findOne({
      where: { id: conversationId, userId: user.id },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation introuvable.');
    }

    const question = dto.question.trim();

    // 2. Vérifier s'il s'agit du tout premier message pour le titre automatique
    const existingMessagesCount = await this.messagesRepository.count({
      where: { conversationId: conversation.id },
    });

    // 3. Enregistrement du message utilisateur
    const userMessageEntity = this.messagesRepository.create({
      conversationId: conversation.id,
      role: MessageRole.USER,
      content: question,
      citations: null,
      sources: null,
    });
    const savedUserMessage = await this.messagesRepository.save(userMessageEntity);

    // 4. Appel du pipeline RAG existant de SearchService
    // Si SearchService lève une exception (ex: 503 ServiceUnavailableException), elle est propagée
    // et le message utilisateur reste sauvegardé en base sans message assistant
    const ragResult = await this.searchService.searchAndAnswer(
      { id: user.id, isPlatformAdmin: false },
      { question },
    );

    // 5. Tronquer les extraits de sources à 500 caractères maximum et omettre tout embedding
    const formattedSources = (ragResult.sources || []).map((source) => ({
      chunkId: source.chunkId,
      documentId: source.documentId,
      documentName: source.documentName,
      spaceId: source.spaceId,
      spaceName: source.spaceName,
      pageNumber: source.pageNumber,
      content:
        source.content && source.content.length > 500
          ? source.content.slice(0, 500)
          : source.content,
      distance: source.distance,
    }));

    // 6. Enregistrement du message assistant
    const assistantMessageEntity = this.messagesRepository.create({
      conversationId: conversation.id,
      role: MessageRole.ASSISTANT,
      content: ragResult.answer,
      citations: ragResult.citations || [],
      sources: formattedSources,
    });
    const savedAssistantMessage = await this.messagesRepository.save(
      assistantMessageEntity,
    );

    // 7. Mise à jour de updated_at de la conversation et titre automatique si premier message
    conversation.updatedAt = new Date();
    if (existingMessagesCount === 0 && conversation.title === DEFAULT_CONVERSATION_TITLE) {
      // Titre = première question tronquée à 60 caractères
      const autoTitle = question.length > 60 ? `${question.slice(0, 60).trim()}…` : question;
      conversation.title = autoTitle;
    }
    await this.conversationsRepository.save(conversation);

    this.logger.log(
      `Messages enregistrés pour la conversation ${conversation.id} (utilisateur ${user.id})`,
    );

    return {
      userMessage: this.mapMessageToDto(savedUserMessage),
      assistantMessage: this.mapMessageToDto(savedAssistantMessage),
    };
  }

  private mapMessageToDto(entity: Message): MessageResponseDto {
    return {
      id: entity.id,
      conversationId: entity.conversationId,
      role: entity.role,
      content: entity.content,
      citations: entity.citations,
      sources: entity.sources,
      createdAt: entity.createdAt,
    };
  }
}
