import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConversationsController } from './conversations.controller.js';
import { ConversationStatus, MessageRole } from './conversation.enums.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';

describe('ConversationsController', () => {
  let controller: ConversationsController;
  let conversationsServiceMock: any;

  const mockStudentUser: AuthenticatedUser = {
    id: 'student-uuid-1',
    email: 'marie.nguema@campusia.cm',
    firstName: 'Marie',
    lastName: 'Nguema',
    authMethod: 'google' as any,
    status: 'active' as any,
    isPlatformAdmin: false,
  } as AuthenticatedUser;

  const mockAdminUser: AuthenticatedUser = {
    id: 'admin-uuid-1',
    email: 'admin@campusia.cm',
    firstName: 'Admin',
    lastName: 'Global',
    authMethod: 'local' as any,
    status: 'active' as any,
    isPlatformAdmin: true,
  } as AuthenticatedUser;

  beforeEach(() => {
    conversationsServiceMock = {
      createConversation: vi.fn().mockResolvedValue({
        id: 'conv-1',
        userId: mockStudentUser.id,
        title: 'Nouvelle conversation',
        status: ConversationStatus.ACTIVE,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      listConversations: vi.fn().mockResolvedValue({
        data: [],
        meta: { page: 1, limit: 20, total: 0 },
      }),
      getConversation: vi.fn().mockResolvedValue({
        id: 'conv-1',
        userId: mockStudentUser.id,
        title: 'Nouvelle conversation',
        status: ConversationStatus.ACTIVE,
        createdAt: new Date(),
        updatedAt: new Date(),
        messages: [],
      }),
      postMessage: vi.fn().mockResolvedValue({
        userMessage: {
          id: 'msg-1',
          conversationId: 'conv-1',
          role: MessageRole.USER,
          content: 'Quelles sont les consignes ?',
          citations: null,
          sources: null,
          createdAt: new Date(),
        },
        assistantMessage: {
          id: 'msg-2',
          conversationId: 'conv-1',
          role: MessageRole.ASSISTANT,
          content: 'Voici les consignes [1].',
          citations: [],
          sources: [],
          createdAt: new Date(),
        },
      }),
      updateConversation: vi.fn().mockResolvedValue({
        id: 'conv-1',
        userId: mockStudentUser.id,
        title: 'Titre mis à jour',
        status: ConversationStatus.ARCHIVED,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    };

    controller = new ConversationsController(conversationsServiceMock);
  });

  it('devrait être défini', () => {
    expect(controller).toBeDefined();
  });

  describe('createConversation', () => {
    it('appelle conversationsService.createConversation avec l utilisateur', async () => {
      const dto = { title: 'Ma conversation' };
      const res = await controller.createConversation(mockStudentUser, dto);

      expect(conversationsServiceMock.createConversation).toHaveBeenCalledWith(
        { id: mockStudentUser.id, isPlatformAdmin: false },
        dto,
      );
      expect(res.id).toBe('conv-1');
    });

    it('rejette avec 403 ForbiddenException pour un administrateur', async () => {
      conversationsServiceMock.createConversation.mockRejectedValue(
        new ForbiddenException('Le chat est réservé aux comptes utilisateurs.'),
      );

      await expect(
        controller.createConversation(mockAdminUser, { title: 'Test' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('listConversations', () => {
    it('appelle conversationsService.listConversations avec page et limit', async () => {
      const res = await controller.listConversations(mockStudentUser, 2, 10);

      expect(conversationsServiceMock.listConversations).toHaveBeenCalledWith(
        { id: mockStudentUser.id, isPlatformAdmin: false },
        2,
        10,
        undefined,
      );
      expect(res.data).toEqual([]);
    });

    it('transmet le filtre folderId au service', async () => {
      await controller.listConversations(mockStudentUser, 1, 50, 'folder-1');

      expect(conversationsServiceMock.listConversations).toHaveBeenCalledWith(
        { id: mockStudentUser.id, isPlatformAdmin: false },
        1,
        50,
        'folder-1',
      );
    });

    it('rejette avec 403 ForbiddenException pour un administrateur', async () => {
      conversationsServiceMock.listConversations.mockRejectedValue(
        new ForbiddenException('Le chat est réservé aux comptes utilisateurs.'),
      );

      await expect(controller.listConversations(mockAdminUser)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('getConversation', () => {
    it('appelle conversationsService.getConversation avec l id', async () => {
      const res = await controller.getConversation(
        mockStudentUser,
        '123e4567-e89b-12d3-a456-426614174000',
        1,
        50,
      );

      expect(conversationsServiceMock.getConversation).toHaveBeenCalledWith(
        { id: mockStudentUser.id, isPlatformAdmin: false },
        '123e4567-e89b-12d3-a456-426614174000',
        1,
        50,
      );
      expect(res.id).toBe('conv-1');
    });

    it('rejette avec 404 si la conversation n est pas trouvée', async () => {
      conversationsServiceMock.getConversation.mockRejectedValue(
        new NotFoundException('Conversation introuvable.'),
      );

      await expect(
        controller.getConversation(mockStudentUser, '123e4567-e89b-12d3-a456-426614174000'),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejette avec 403 ForbiddenException pour un administrateur', async () => {
      conversationsServiceMock.getConversation.mockRejectedValue(
        new ForbiddenException('Le chat est réservé aux comptes utilisateurs.'),
      );

      await expect(
        controller.getConversation(mockAdminUser, '123e4567-e89b-12d3-a456-426614174000'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('postMessage', () => {
    it('appelle conversationsService.postMessage avec l id et le DTO', async () => {
      const dto = { question: 'Quelles sont les consignes ?' };
      const res = await controller.postMessage(
        mockStudentUser,
        '123e4567-e89b-12d3-a456-426614174000',
        dto,
      );

      expect(conversationsServiceMock.postMessage).toHaveBeenCalledWith(
        { id: mockStudentUser.id, isPlatformAdmin: false },
        '123e4567-e89b-12d3-a456-426614174000',
        dto,
      );
      expect(res.userMessage.role).toBe(MessageRole.USER);
      expect(res.assistantMessage.role).toBe(MessageRole.ASSISTANT);
    });

    it('rejette avec 403 ForbiddenException pour un administrateur', async () => {
      conversationsServiceMock.postMessage.mockRejectedValue(
        new ForbiddenException('Le chat est réservé aux comptes utilisateurs.'),
      );

      await expect(
        controller.postMessage(mockAdminUser, '123e4567-e89b-12d3-a456-426614174000', {
          question: 'Question admin ?',
        }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('updateConversation', () => {
    it('appelle conversationsService.updateConversation', async () => {
      const dto = { title: 'Titre mis à jour', status: ConversationStatus.ARCHIVED };
      const res = await controller.updateConversation(
        mockStudentUser,
        '123e4567-e89b-12d3-a456-426614174000',
        dto,
      );

      expect(conversationsServiceMock.updateConversation).toHaveBeenCalledWith(
        { id: mockStudentUser.id, isPlatformAdmin: false },
        '123e4567-e89b-12d3-a456-426614174000',
        dto,
      );
      expect(res.title).toBe('Titre mis à jour');
      expect(res.status).toBe(ConversationStatus.ARCHIVED);
    });

    it('rejette avec 403 ForbiddenException pour un administrateur', async () => {
      conversationsServiceMock.updateConversation.mockRejectedValue(
        new ForbiddenException('Le chat est réservé aux comptes utilisateurs.'),
      );

      await expect(
        controller.updateConversation(
          mockAdminUser,
          '123e4567-e89b-12d3-a456-426614174000',
          { title: 'Test' },
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
