import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ForbiddenException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConversationsService } from './conversations.service.js';
import { ConversationStatus, MessageRole } from './conversation.enums.js';
import { RoleCode } from '../roles/enums/role-code.enum.js';
import { AssignmentStatus } from '../assignments/enums/assignment-status.enum.js';

describe('ConversationsService', () => {
  let service: ConversationsService;
  let conversationsRepoMock: any;
  let messagesRepoMock: any;
  let assignmentsRepoMock: any;
  let searchServiceMock: any;
  let foldersRepoMock: any;
  let userDocumentsMock: any;

  const mockStudentUser = {
    id: 'student-uuid-1',
    isPlatformAdmin: false,
  };

  const mockAdminUser = {
    id: 'admin-uuid-1',
    isPlatformAdmin: true,
  };

  beforeEach(() => {
    conversationsRepoMock = {
      create: vi.fn((data) => ({ ...data, id: 'conv-uuid-1', createdAt: new Date(), updatedAt: new Date() })),
      save: vi.fn((data) => Promise.resolve({ ...data, id: data.id || 'conv-uuid-1', createdAt: data.createdAt || new Date(), updatedAt: new Date() })),
      findAndCount: vi.fn(),
      findOne: vi.fn(),
    };

    messagesRepoMock = {
      create: vi.fn((data) => ({ ...data, id: 'msg-uuid-1', createdAt: new Date() })),
      save: vi.fn((data) => Promise.resolve({ ...data, id: data.id || 'msg-uuid-1', createdAt: data.createdAt || new Date() })),
      count: vi.fn().mockResolvedValue(0),
      find: vi.fn().mockResolvedValue([]),
      findAndCount: vi.fn(),
    };

    assignmentsRepoMock = {
      find: vi.fn().mockResolvedValue([
        {
          id: 'assign-1',
          status: AssignmentStatus.ACTIVE,
          role: { code: RoleCode.STUDENT },
        },
      ]),
    };

    searchServiceMock = {
      searchAndAnswer: vi.fn().mockResolvedValue({
        answer: 'Réponse générée [1].',
        citations: [
          {
            marker: 1,
            chunkId: 'chunk-1',
            documentId: 'doc-1',
            documentName: 'Cours.pdf',
            spaceName: 'Espace 1',
            pageNumber: 1,
          },
        ],
        sources: [
          {
            chunkId: 'chunk-1',
            documentId: 'doc-1',
            documentName: 'Cours.pdf',
            spaceId: 'sp-1',
            spaceName: 'Espace 1',
            pageNumber: 1,
            content: 'Contenu source très pertinent...',
            distance: 0.12,
          },
        ],
      }),
    };

    foldersRepoMock = {
      findOne: vi.fn().mockResolvedValue(null),
    };

    userDocumentsMock = { findAvailableIds: vi.fn().mockResolvedValue(new Set(['doc-ok'])) };

    service = new ConversationsService(
      conversationsRepoMock,
      messagesRepoMock,
      assignmentsRepoMock,
      searchServiceMock,
      foldersRepoMock,
      userDocumentsMock,
    );
  });

  describe('Garde de rôle (assertNotAdmin)', () => {
    it('refuse (403) si l utilisateur est platform_admin', async () => {
      await expect(
        service.createConversation(mockAdminUser, { title: 'Test' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('refuse (403) si l utilisateur a une affectation school_admin active', async () => {
      assignmentsRepoMock.find.mockResolvedValue([
        {
          id: 'assign-admin',
          status: AssignmentStatus.ACTIVE,
          role: { code: RoleCode.SCHOOL_ADMIN },
        },
      ]);

      await expect(
        service.createConversation(mockStudentUser, { title: 'Test' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('createConversation', () => {
    it('crée une conversation avec titre personnalisé', async () => {
      const res = await service.createConversation(mockStudentUser, {
        title: 'Mon sujet de révision',
      });

      expect(conversationsRepoMock.create).toHaveBeenCalledWith({
        userId: mockStudentUser.id,
        title: 'Mon sujet de révision',
        status: ConversationStatus.ACTIVE,
      });
      expect(res.title).toBe('Mon sujet de révision');
      expect(res.status).toBe(ConversationStatus.ACTIVE);
    });

    it('crée une conversation avec titre par défaut si non renseigné', async () => {
      const res = await service.createConversation(mockStudentUser, {});

      expect(conversationsRepoMock.create).toHaveBeenCalledWith({
        userId: mockStudentUser.id,
        title: 'Nouvelle conversation',
        status: ConversationStatus.ACTIVE,
      });
      expect(res.title).toBe('Nouvelle conversation');
    });
  });

  describe('listConversations', () => {
    it('liste les conversations uniquement de l utilisateur connecté triées par updated_at DESC', async () => {
      const mockItems = [
        {
          id: 'conv-1',
          userId: mockStudentUser.id,
          title: 'Conv 1',
          status: ConversationStatus.ACTIVE,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      conversationsRepoMock.findAndCount.mockResolvedValue([mockItems, 1]);

      const res = await service.listConversations(mockStudentUser, 1, 10);

      expect(conversationsRepoMock.findAndCount).toHaveBeenCalledWith({
        where: { userId: mockStudentUser.id, status: ConversationStatus.ACTIVE },
        order: { updatedAt: 'DESC' },
        skip: 0,
        take: 10,
      });
      expect(res.data).toHaveLength(1);
      expect(res.meta.total).toBe(1);
    });
  });

  describe('getConversation', () => {
    it('renvoie la conversation et ses messages paginés triés par createdAt ASC', async () => {
      const mockConv = {
        id: 'conv-1',
        userId: mockStudentUser.id,
        title: 'Conv 1',
        status: ConversationStatus.ACTIVE,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const mockMessages = [
        {
          id: 'msg-1',
          conversationId: 'conv-1',
          role: MessageRole.USER,
          content: 'Bonjour',
          citations: null,
          sources: null,
          createdAt: new Date(),
        },
      ];

      conversationsRepoMock.findOne.mockResolvedValue(mockConv);
      messagesRepoMock.findAndCount.mockResolvedValue([mockMessages, 1]);

      const res = await service.getConversation(mockStudentUser, 'conv-1', 1, 50);

      expect(conversationsRepoMock.findOne).toHaveBeenCalledWith({
        where: { id: 'conv-1', userId: mockStudentUser.id },
      });
      expect(messagesRepoMock.findAndCount).toHaveBeenCalledWith({
        where: { conversationId: 'conv-1' },
        order: { createdAt: 'ASC' },
        skip: 0,
        take: 50,
      });
      expect(res.messages).toHaveLength(1);
    });

    it('renvoie 404 si la conversation appartient à un autre utilisateur', async () => {
      conversationsRepoMock.findOne.mockResolvedValue(null);

      await expect(
        service.getConversation(mockStudentUser, 'conv-other-user'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateConversation', () => {
    it('met à jour le titre et le statut d une conversation existante', async () => {
      const mockConv = {
        id: 'conv-1',
        userId: mockStudentUser.id,
        title: 'Ancien titre',
        status: ConversationStatus.ACTIVE,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      conversationsRepoMock.findOne.mockResolvedValue(mockConv);

      const res = await service.updateConversation(mockStudentUser, 'conv-1', {
        title: 'Nouveau titre',
        status: ConversationStatus.ARCHIVED,
      });

      expect(conversationsRepoMock.save).toHaveBeenCalled();
      expect(res.title).toBe('Nouveau titre');
      expect(res.status).toBe(ConversationStatus.ARCHIVED);
    });

    it('renvoie 404 lors de la mise à jour si conversation absente', async () => {
      conversationsRepoMock.findOne.mockResolvedValue(null);

      await expect(
        service.updateConversation(mockStudentUser, 'conv-absente', { title: 'Test' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('postMessage', () => {
    it('transmet les derniers échanges, sans les marqueurs de citation ni les questions sans réponse', async () => {
      conversationsRepoMock.findOne.mockResolvedValue({ id: 'conv-1', userId: mockStudentUser.id, title: 'TP' });
      messagesRepoMock.count.mockResolvedValue(3);
      messagesRepoMock.find.mockResolvedValue([
        { role: MessageRole.USER, content: 'Restée sans réponse' },
        { role: MessageRole.ASSISTANT, content: 'Le plus court chemin [1].' },
        { role: MessageRole.USER, content: 'Que calcule Dijkstra ?' },
      ]);

      await service.postMessage(mockStudentUser, 'conv-1', { question: 'Et avec quels poids ?' });

      expect(searchServiceMock.searchAndAnswer.mock.calls[0][2]).toEqual([
        { question: 'Que calcule Dijkstra ?', answer: 'Le plus court chemin.' },
      ]);
    });

    it('enregistre le message user, appelle SearchService, enregistre assistant, et met à jour updated_at', async () => {
      const mockConv = {
        id: 'conv-1',
        userId: mockStudentUser.id,
        title: 'Nouvelle conversation',
        status: ConversationStatus.ACTIVE,
        createdAt: new Date('2026-11-30T00:00:00Z'),
        updatedAt: new Date('2026-11-30T00:00:00Z'),
      };
      conversationsRepoMock.findOne.mockResolvedValue(mockConv);
      messagesRepoMock.count.mockResolvedValue(0);

      const res = await service.postMessage(mockStudentUser, 'conv-1', {
        question: 'Quelles sont les consignes pour le TP de graphes ?',
      });

      // 1. Message utilisateur sauvegardé
      expect(messagesRepoMock.create).toHaveBeenCalledWith({
        conversationId: 'conv-1',
        role: MessageRole.USER,
        content: 'Quelles sont les consignes pour le TP de graphes ?',
        citations: null,
        sources: null,
      });

      // 2. Appel SearchService
      expect(searchServiceMock.searchAndAnswer).toHaveBeenCalledWith(
        { id: mockStudentUser.id, isPlatformAdmin: false },
        { question: 'Quelles sont les consignes pour le TP de graphes ?' },
        [],
      );

      // 3. Message assistant sauvegardé
      expect(messagesRepoMock.create).toHaveBeenCalledWith({
        conversationId: 'conv-1',
        role: MessageRole.ASSISTANT,
        content: 'Réponse générée [1].',
        citations: [
          {
            marker: 1,
            chunkId: 'chunk-1',
            documentId: 'doc-1',
            documentName: 'Cours.pdf',
            spaceName: 'Espace 1',
            pageNumber: 1,
          },
        ],
        sources: [
          {
            chunkId: 'chunk-1',
            documentId: 'doc-1',
            documentName: 'Cours.pdf',
            spaceId: 'sp-1',
            spaceName: 'Espace 1',
            pageNumber: 1,
            content: 'Contenu source très pertinent...',
            distance: 0.12,
          },
        ],
        model: null,
        generation: null,
      });

      // 4. Titre automatique appliqué car premier message et titre par défaut
      expect(mockConv.title).toBe('Quelles sont les consignes pour le TP de graphes ?');
      expect(conversationsRepoMock.save).toHaveBeenCalledWith(mockConv);

      expect(res.userMessage.role).toBe(MessageRole.USER);
      expect(res.assistantMessage.role).toBe(MessageRole.ASSISTANT);
    });

    it('tronque le titre automatique à 60 caractères si la question est longue', async () => {
      const longQuestion = 'A'.repeat(80);
      const mockConv = {
        id: 'conv-1',
        userId: mockStudentUser.id,
        title: 'Nouvelle conversation',
        status: ConversationStatus.ACTIVE,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      conversationsRepoMock.findOne.mockResolvedValue(mockConv);
      messagesRepoMock.count.mockResolvedValue(0);

      await service.postMessage(mockStudentUser, 'conv-1', {
        question: longQuestion,
      });

      expect(mockConv.title.length).toBeLessThanOrEqual(61); // 60 + '…'
      expect(mockConv.title.endsWith('…')).toBe(true);
    });

    it('si la génération RAG échoue (503), le message user est enregistré et aucun message assistant n est créé', async () => {
      const mockConv = {
        id: 'conv-1',
        userId: mockStudentUser.id,
        title: 'Titre existant',
        status: ConversationStatus.ACTIVE,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      conversationsRepoMock.findOne.mockResolvedValue(mockConv);
      messagesRepoMock.count.mockResolvedValue(1);

      searchServiceMock.searchAndAnswer.mockRejectedValue(
        new ServiceUnavailableException('Service de réponse temporairement indisponible.'),
      );

      await expect(
        service.postMessage(mockStudentUser, 'conv-1', {
          question: 'Question qui provoque une panne LLM',
        }),
      ).rejects.toThrow(ServiceUnavailableException);

      // Le message utilisateur a bien été créé et sauvegardé
      expect(messagesRepoMock.save).toHaveBeenCalledTimes(1);
      // Le message assistant n'a jamais été créé
      expect(messagesRepoMock.create).toHaveBeenCalledTimes(1);
    });

    it('limite l extrait des sources à 500 caractères dans la persistance', async () => {
      const mockConv = {
        id: 'conv-1',
        userId: mockStudentUser.id,
        title: 'Titre',
        status: ConversationStatus.ACTIVE,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      conversationsRepoMock.findOne.mockResolvedValue(mockConv);
      messagesRepoMock.count.mockResolvedValue(1);

      const veryLongContent = 'X'.repeat(800);
      searchServiceMock.searchAndAnswer.mockResolvedValue({
        answer: 'Réponse avec source longue.',
        citations: [],
        sources: [
          {
            chunkId: 'chunk-long',
            documentId: 'doc-long',
            documentName: 'GrandDoc.pdf',
            spaceId: 'sp-1',
            spaceName: 'Espace 1',
            pageNumber: 1,
            content: veryLongContent,
            distance: 0.1,
          },
        ],
      });

      await service.postMessage(mockStudentUser, 'conv-1', {
        question: 'Question avec source longue ?',
      });

      expect(messagesRepoMock.create).toHaveBeenCalledWith(
        expect.objectContaining({
          role: MessageRole.ASSISTANT,
          sources: [
            expect.objectContaining({
              content: 'X'.repeat(500),
            }),
          ],
        }),
      );
    });

    it('renvoie 404 si la conversation n appartient pas à l utilisateur', async () => {
      conversationsRepoMock.findOne.mockResolvedValue(null);

      await expect(
        service.postMessage(mockStudentUser, 'conv-autre', { question: 'Hello ?' }),
      ).rejects.toThrow(NotFoundException);
    });
  });
  describe('Dossiers de conversation', () => {
    const ownFolder = { id: 'folder-own', userId: 'student-uuid-1', name: 'Maths' };
    const baseConv = () => ({
      id: 'conv-1',
      userId: 'student-uuid-1',
      title: 'Matrices',
      status: ConversationStatus.ACTIVE,
      folderId: null as string | null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    beforeEach(() => {
      foldersRepoMock.findOne.mockImplementation(({ where }: any) =>
        Promise.resolve(
          where.id === ownFolder.id && where.userId === ownFolder.userId ? ownFolder : null,
        ),
      );
    });

    it('renvoie folderId (null par défaut) dans la liste', async () => {
      conversationsRepoMock.findAndCount.mockResolvedValue([[baseConv()], 1]);
      const res = await service.listConversations(mockStudentUser, 1, 20);
      expect(res.data[0].folderId).toBeNull();
    });

    it('filtre la liste par dossier de l utilisateur', async () => {
      conversationsRepoMock.findAndCount.mockResolvedValue([
        [{ ...baseConv(), folderId: ownFolder.id }],
        1,
      ]);
      const res = await service.listConversations(mockStudentUser, 1, 20, ownFolder.id);
      expect(foldersRepoMock.findOne).toHaveBeenCalledWith({
        where: { id: ownFolder.id, userId: mockStudentUser.id },
      });
      expect(conversationsRepoMock.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: mockStudentUser.id, folderId: ownFolder.id, status: ConversationStatus.ACTIVE },
        }),
      );
      expect(res.data[0].folderId).toBe(ownFolder.id);
    });

    it('filtre par le dossier d un autre utilisateur : 404 sans requête de liste', async () => {
      await expect(
        service.listConversations(mockStudentUser, 1, 20, 'folder-other-user'),
      ).rejects.toThrow(NotFoundException);
      expect(conversationsRepoMock.findAndCount).not.toHaveBeenCalled();
    });

    it('déplace une conversation dans un dossier de l utilisateur', async () => {
      conversationsRepoMock.findOne.mockResolvedValue(baseConv());
      const res = await service.updateConversation(mockStudentUser, 'conv-1', {
        folderId: ownFolder.id,
      });
      expect(conversationsRepoMock.save).toHaveBeenCalledWith(
        expect.objectContaining({ folderId: ownFolder.id }),
      );
      expect(res.folderId).toBe(ownFolder.id);
    });

    it('folderId null : la conversation repasse sans dossier', async () => {
      conversationsRepoMock.findOne.mockResolvedValue({ ...baseConv(), folderId: ownFolder.id });
      const res = await service.updateConversation(mockStudentUser, 'conv-1', { folderId: null });
      expect(foldersRepoMock.findOne).not.toHaveBeenCalled();
      expect(res.folderId).toBeNull();
    });

    it('déplacement vers le dossier d un autre utilisateur : 404, rien n est enregistré', async () => {
      conversationsRepoMock.findOne.mockResolvedValue(baseConv());
      await expect(
        service.updateConversation(mockStudentUser, 'conv-1', { folderId: 'folder-other-user' }),
      ).rejects.toThrow(NotFoundException);
      expect(conversationsRepoMock.save).not.toHaveBeenCalled();
    });

    it('crée une conversation directement rangée dans un dossier', async () => {
      const res = await service.createConversation(mockStudentUser, { folderId: ownFolder.id });
      expect(res.folderId).toBe(ownFolder.id);
    });

    it('création dans le dossier d un autre utilisateur : 404', async () => {
      await expect(
        service.createConversation(mockStudentUser, { folderId: 'folder-other-user' }),
      ).rejects.toThrow(NotFoundException);
      expect(conversationsRepoMock.save).not.toHaveBeenCalled();
    });

    it('refuse (403) le déplacement pour platform_admin', async () => {
      await expect(
        service.updateConversation(mockAdminUser, 'conv-1', { folderId: ownFolder.id }),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
