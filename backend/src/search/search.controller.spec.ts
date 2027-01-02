import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { SearchController } from './search.controller.js';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';

describe('SearchController', () => {
  let controller: SearchController;
  let searchServiceMock: any;

  beforeEach(() => {
    searchServiceMock = {
      searchPassages: vi.fn().mockResolvedValue([
        {
          chunkId: 'chunk-1',
          documentId: 'doc-1',
          documentName: 'Cours_Graphes.pdf',
          spaceId: 'sp-1',
          spaceName: 'Graphes et algorithmes',
          pageNumber: 1,
          content: 'Exemple de passage',
          distance: 0.15,
        },
      ]),
      searchAndAnswer: vi.fn().mockResolvedValue({
        answer: 'Exemple de réponse [1].',
        citations: [
          {
            number: 1,
            passage: 'Exemple de passage',
            documentName: 'Cours_Graphes.pdf',
            pageNumber: 1,
            spaceName: 'Graphes et algorithmes',
          },
        ],
        sources: [
          {
            chunkId: 'chunk-1',
            documentId: 'doc-1',
            documentName: 'Cours_Graphes.pdf',
            spaceId: 'sp-1',
            spaceName: 'Graphes et algorithmes',
            pageNumber: 1,
            content: 'Exemple de passage',
            distance: 0.15,
          },
        ],
      }),
    };

    controller = new SearchController(searchServiceMock);
  });

  it('devrait être défini', () => {
    expect(controller).toBeDefined();
  });

  it('appelle SearchService.searchAndAnswer avec l utilisateur et retourne la réponse générée citée', async () => {
    const mockUser: AuthenticatedUser = {
      id: 'student-1',
      email: 'student@campusia.cm',
      firstName: 'Marie',
      lastName: 'Nguema',
      authMethod: 'local' as any,
      status: 'active' as any,
      isPlatformAdmin: false,
    } as AuthenticatedUser;

    const dto = { question: 'Quelles sont les consignes pour le TP ?', limit: 5 };

    const response = await controller.search(mockUser, dto);

    expect(searchServiceMock.searchAndAnswer).toHaveBeenCalledWith(
      {
        id: 'student-1',
        isPlatformAdmin: false,
      },
      dto,
    );

    expect(response).toEqual({
      answer: 'Exemple de réponse [1].',
      citations: [
        {
          number: 1,
          passage: 'Exemple de passage',
          documentName: 'Cours_Graphes.pdf',
          pageNumber: 1,
          spaceName: 'Graphes et algorithmes',
        },
      ],
      sources: [
        {
          chunkId: 'chunk-1',
          documentId: 'doc-1',
          documentName: 'Cours_Graphes.pdf',
          spaceId: 'sp-1',
          spaceName: 'Graphes et algorithmes',
          pageNumber: 1,
          content: 'Exemple de passage',
          distance: 0.15,
        },
      ],
    });
  });

  it('rejette avec 403 ForbiddenException pour un utilisateur admin', async () => {
    const mockAdminUser: AuthenticatedUser = {
      id: 'admin-1',
      email: 'admin@campusia.cm',
      firstName: 'Admin',
      lastName: 'Global',
      authMethod: 'local' as any,
      status: 'active' as any,
      isPlatformAdmin: true,
    } as AuthenticatedUser;

    searchServiceMock.searchAndAnswer.mockRejectedValue(
      new ForbiddenException('Le chat est réservé aux comptes utilisateurs.'),
    );

    await expect(
      controller.search(mockAdminUser, { question: 'Question admin ?' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('searchPassages appelle SearchService.searchPassages sans générer de réponse', async () => {
    const mockUser = { id: 'student-1', isPlatformAdmin: false } as AuthenticatedUser;
    const dto = { question: 'consignes du TP', limit: 3 };

    const passages = await controller.searchPassages(mockUser, dto);

    expect(searchServiceMock.searchPassages).toHaveBeenCalledWith({ id: 'student-1', isPlatformAdmin: false }, dto);
    expect(searchServiceMock.searchAndAnswer).not.toHaveBeenCalled();
    expect(passages[0].documentName).toBe('Cours_Graphes.pdf');
  });
});
