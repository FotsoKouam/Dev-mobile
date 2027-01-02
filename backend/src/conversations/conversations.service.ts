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
import { Folder } from '../folders/folder.entity.js';
import { ConversationStatus, MessageRole } from './conversation.enums.js';
import { SearchService } from '../search/search.service.js';
import { UserDocumentsService } from '../user-documents/user-documents.service.js';
import { ConversationTurn } from '../llm/prompt-builder.js';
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
const HISTORY_TURNS = 3;
const HISTORY_ANSWER_LENGTH = 600;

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
    @InjectRepository(Folder)
    private readonly foldersRepository: Repository<Folder>,
    private readonly userDocumentsService: UserDocumentsService,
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
    if (dto.folderId) {
      await this.assertFolderOwned(user.id, dto.folderId);
      conversation.folderId = dto.folderId;
    }

    const saved = await this.conversationsRepository.save(conversation);
    this.logger.log(`Conversation créée : ${saved.id} pour l'utilisateur ${user.id}`);

    return this.toListItem(saved);
  }

  /**
   * Liste les conversations de l'utilisateur, paginées et triées par updated_at DESC.
   * Avec `folderId`, seules celles de ce dossier (404 s'il n'appartient pas à l'utilisateur).
   */
  async listConversations(
    user: ConversationsUserContext,
    page = 1,
    limit = 20,
    folderId?: string,
  ): Promise<ConversationListResponseDto> {
    await this.assertNotAdmin(user);

    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(Math.max(1, Number(limit) || 20), 50);

    if (folderId) {
      await this.assertFolderOwned(user.id, folderId);
    }

    const [items, total] = await this.conversationsRepository.findAndCount({
      where: folderId
        ? { userId: user.id, folderId, status: ConversationStatus.ACTIVE }
        : { userId: user.id, status: ConversationStatus.ACTIVE },
      order: { updatedAt: 'DESC' },
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
    });

    return {
      data: items.map((conv) => this.toListItem(conv)),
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

    const citedIds = messages.flatMap((m) => (m.citations ?? []).map(({ documentId }) => documentId));
    const available = await this.userDocumentsService.findAvailableIds(user.id, [...new Set(citedIds)]);
    const item = this.toListItem(conversation);

    return {
      id: item.id,
      userId: item.userId,
      title: item.title,
      status: item.status,
      folderId: item.folderId,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      messages: messages.map((m) => this.mapMessageToDto(m, available)),
      messagesMeta: {
        page: safePage,
        limit: safeLimit,
        total: totalMessages,
      },
    };
  }

  /**
   * Modifie le titre, le statut (ex: archivage) ou le dossier d'une conversation.
   * `folderId: null` la remet « sans dossier » ; un dossier d'un autre utilisateur renvoie 404.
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

    if (dto.folderId !== undefined) {
      if (dto.folderId !== null) {
        await this.assertFolderOwned(user.id, dto.folderId);
      }
      conversation.folderId = dto.folderId;
    }

    const updated = await this.conversationsRepository.save(conversation);
    this.logger.log(`Conversation modifiée : ${updated.id} pour l'utilisateur ${user.id}`);

    return this.toListItem(updated);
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

    const history = existingMessagesCount > 0 ? await this.recentTurns(conversation.id) : [];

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
      history,
    );

    // 5. Tronquer les extraits de sources à 500 caractères maximum et omettre tout embedding
    const formattedSources = (ragResult.sources || []).map((source) => ({
      chunkId: source.chunkId,
      documentId: source.documentId,
      documentName: source.documentName,
      spaceId: source.spaceId,
      spaceName: source.spaceName,
      pageNumber: source.pageNumber,
      versionNumber: source.versionNumber,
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
      model: ragResult.generation?.model ?? null,
      generation: ragResult.generation
        ? { temperature: ragResult.generation.temperature, historyTurns: ragResult.generation.historyTurns }
        : null,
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

  private async recentTurns(conversationId: string): Promise<ConversationTurn[]> {
    const messages = await this.messagesRepository.find({
      where: { conversationId },
      order: { createdAt: 'DESC' },
      take: HISTORY_TURNS * 2 + 2,
    });
    const turns: ConversationTurn[] = [];
    let question: string | null = null;
    for (const message of messages.reverse()) {
      if (message.role === MessageRole.USER) {
        question = message.content;
      } else if (question) {
        turns.push({
          question,
          answer: message.content.replace(/\s*\[\d+\]/g, '').slice(0, HISTORY_ANSWER_LENGTH),
        });
        question = null;
      }
    }
    return turns.slice(-HISTORY_TURNS);
  }

  /** Le dossier doit appartenir à l'utilisateur ; sinon 404 (on ne révèle pas son existence). */
  private async assertFolderOwned(userId: string, folderId: string): Promise<void> {
    const folder = await this.foldersRepository.findOne({
      where: { id: folderId, userId },
    });
    if (!folder) {
      throw new NotFoundException('Dossier introuvable.');
    }
  }

  private toListItem(conversation: Conversation): ConversationListItemDto {
    return {
      id: conversation.id,
      userId: conversation.userId,
      title: conversation.title,
      status: conversation.status,
      folderId: conversation.folderId ?? null,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
    };
  }

  private mapMessageToDto(entity: Message, available?: Set<string>): MessageResponseDto {
    return {
      id: entity.id,
      conversationId: entity.conversationId,
      role: entity.role,
      content: entity.content,
      citations: available
        ? (entity.citations?.map((c) => ({ ...c, available: available.has(c.documentId) })) ?? null)
        : entity.citations,
      sources: entity.sources,
      model: entity.model ?? null,
      createdAt: entity.createdAt,
    };
  }
}
