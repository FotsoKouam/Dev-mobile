import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ForbiddenException, ServiceUnavailableException } from '@nestjs/common';
import { SearchService } from './search.service.js';
import { RoleCode } from '../roles/enums/role-code.enum.js';
import { AssignmentStatus } from '../assignments/enums/assignment-status.enum.js';

describe('SearchService', () => {
  let service: SearchService;
  let chunksRepositoryMock: any;
  let assignmentsRepositoryMock: any;
  let spaceAccessServiceMock: any;
  let embeddingClientMock: any;

  let queryBuilderMock: any;

  beforeEach(() => {
    queryBuilderMock = {
      innerJoin: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      addSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      setParameter: vi.fn().mockReturnThis(),
      getRawMany: vi.fn().mockResolvedValue([]),
    };

    chunksRepositoryMock = {
      createQueryBuilder: vi.fn().mockReturnValue(queryBuilderMock),
    };

    assignmentsRepositoryMock = {
      find: vi.fn().mockResolvedValue([]),
    };

    spaceAccessServiceMock = {
      getAccessibleSpaceIds: vi.fn().mockResolvedValue(['sp-1', 'sp-2']),
    };

    embeddingClientMock = {
      embedQuery: vi.fn().mockResolvedValue(Array.from({ length: 768 }, () => 0.1)),
    };

    service = new SearchService(
      chunksRepositoryMock,
      assignmentsRepositoryMock,
      spaceAccessServiceMock,
      embeddingClientMock,
    );
  });

  it('admin refusé (403) sans appel à l embedding ni à la base pour platform_admin', async () => {
    await expect(
      service.search(
        { id: 'admin-1', isPlatformAdmin: true },
        { question: 'Quelles sont les consignes ?' },
      ),
    ).rejects.toThrow(ForbiddenException);

    expect(spaceAccessServiceMock.getAccessibleSpaceIds).not.toHaveBeenCalled();
    expect(embeddingClientMock.embedQuery).not.toHaveBeenCalled();
    expect(chunksRepositoryMock.createQueryBuilder).not.toHaveBeenCalled();
  });

  it('admin refusé (403) sans appel à l embedding ni à la base pour school_admin', async () => {
    assignmentsRepositoryMock.find.mockResolvedValue([
      {
        userId: 'admin-school-1',
        status: AssignmentStatus.ACTIVE,
        role: { code: RoleCode.SCHOOL_ADMIN },
      },
    ]);

    await expect(
      service.search(
        { id: 'admin-school-1', isPlatformAdmin: false },
        { question: 'Quelles sont les consignes ?' },
      ),
    ).rejects.toThrow(ForbiddenException);

    expect(spaceAccessServiceMock.getAccessibleSpaceIds).not.toHaveBeenCalled();
    expect(embeddingClientMock.embedQuery).not.toHaveBeenCalled();
    expect(chunksRepositoryMock.createQueryBuilder).not.toHaveBeenCalled();
  });

  it('liste d espaces vide → [] sans appel vectoriel ni embedding', async () => {
    spaceAccessServiceMock.getAccessibleSpaceIds.mockResolvedValue([]);

    const result = await service.search(
      { id: 'student-empty', isPlatformAdmin: false },
      { question: 'Quelles sont les consignes ?' },
    );

    expect(result).toEqual([]);
    expect(spaceAccessServiceMock.getAccessibleSpaceIds).toHaveBeenCalledWith({
      id: 'student-empty',
      isPlatformAdmin: false,
    });
    expect(embeddingClientMock.embedQuery).not.toHaveBeenCalled();
    expect(chunksRepositoryMock.createQueryBuilder).not.toHaveBeenCalled();
  });

  it('embedQuery appelé avec la question', async () => {
    const question = 'Quelles sont les consignes pour le TP de graphes ?';

    await service.search(
      { id: 'student-1', isPlatformAdmin: false },
      { question },
    );

    expect(embeddingClientMock.embedQuery).toHaveBeenCalledWith(question);
  });

  it('la requête porte uniquement sur les spaceIds renvoyés', async () => {
    spaceAccessServiceMock.getAccessibleSpaceIds.mockResolvedValue(['sp-allowed-1', 'sp-allowed-2']);

    await service.search(
      { id: 'student-1', isPlatformAdmin: false },
      { question: 'Une question valide ?' },
    );

    expect(queryBuilderMock.where).toHaveBeenCalledWith(
      'space.id IN (:...spaceIds)',
      { spaceIds: ['sp-allowed-1', 'sp-allowed-2'] },
    );
  });

  it('chunks sans embedding exclus et paramètres liés appliqués', async () => {
    await service.search(
      { id: 'student-1', isPlatformAdmin: false },
      { question: 'Une question valide ?' },
    );

    expect(queryBuilderMock.andWhere).toHaveBeenCalledWith('chunk.embedding IS NOT NULL');
    expect(queryBuilderMock.setParameter).toHaveBeenCalledWith(
      'queryVector',
      expect.stringMatching(/^\[.*\]$/),
    );
  });

  it('embedding en erreur → 503 générique', async () => {
    embeddingClientMock.embedQuery.mockRejectedValue(new Error('Gemini quota exceeded 429'));

    await expect(
      service.search(
        { id: 'student-1', isPlatformAdmin: false },
        { question: 'Une question valide ?' },
      ),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('un passage d un espace non accessible n est jamais renvoyé (simulation données en mémoire)', async () => {
    // Espaces accessibles uniquement : ['sp-isi']
    spaceAccessServiceMock.getAccessibleSpaceIds.mockResolvedValue(['sp-isi']);

    // Simuler le filtrage de la base de données en mémoire
    const inMemoryChunks = [
      {
        chunkId: 'chk-1',
        documentId: 'doc-1',
        documentName: 'TP_Graphes.pdf',
        spaceId: 'sp-isi',
        spaceName: 'Filière ISI',
        pageNumber: 2,
        content: 'Consignes de TP...',
        distance: '0.12',
      },
      {
        chunkId: 'chk-2',
        documentId: 'doc-2',
        documentName: 'Salaires_Novembre.pdf',
        spaceId: 'sp-teachers',
        spaceName: 'Enseignants',
        pageNumber: 1,
        content: 'Fiches de paie...',
        distance: '0.05',
      },
    ];

    queryBuilderMock.getRawMany.mockImplementation(async () => {
      // Simuler l'effet du filtre WHERE space.id IN (:...spaceIds)
      const allowedIds = queryBuilderMock.where.mock.calls[0][1].spaceIds;
      return inMemoryChunks.filter((c) => allowedIds.includes(c.spaceId));
    });

    const result = await service.search(
      { id: 'student-isi', isPlatformAdmin: false },
      { question: 'Fiches de paie et salaires' },
    );

    expect(result).toHaveLength(1);
    expect(result[0].spaceId).toBe('sp-isi');
    expect(result[0].documentName).toBe('TP_Graphes.pdf');
    expect(result.some((r) => r.spaceId === 'sp-teachers')).toBe(false);
  });
});
