import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { SearchController } from './search.controller.js';
import { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';

describe('SearchController', () => {
  let controller: SearchController;
  let searchServiceMock: any;

  beforeEach(() => {
    searchServiceMock = {
      search: vi.fn().mockResolvedValue([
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
    };

    controller = new SearchController(searchServiceMock);
  });

  it('devrait être défini', () => {
    expect(controller).toBeDefined();
  });

  it('appelle SearchService.search avec l utilisateur et retourne { data: [...] }', async () => {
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

    expect(searchServiceMock.search).toHaveBeenCalledWith(
      {
        id: 'student-1',
        isPlatformAdmin: false,
      },
      dto,
    );

    expect(response).toEqual({
      data: [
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

    searchServiceMock.search.mockRejectedValue(
      new ForbiddenException('Le chat est réservé aux comptes utilisateurs.'),
    );

    await expect(
      controller.search(mockAdminUser, { question: 'Question admin ?' }),
    ).rejects.toThrow(ForbiddenException);
  });
});
