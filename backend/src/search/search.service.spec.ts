import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ForbiddenException, ServiceUnavailableException } from '@nestjs/common';
import { SearchService } from './search.service.js';
import { RoleCode } from '../roles/enums/role-code.enum.js';
import { AssignmentStatus } from '../assignments/enums/assignment-status.enum.js';
import { NO_INFO_FALLBACK } from '../llm/prompt-builder.js';

describe('SearchService', () => {
  let service: SearchService;
  let chunksRepositoryMock: any;
  let assignmentsRepositoryMock: any;
  let spaceAccessServiceMock: any;
  let embeddingClientMock: any;
  let llmServiceMock: any;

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

    llmServiceMock = {
      generate: vi.fn().mockResolvedValue({
        text: 'Le cours de graphes explique l algorithme [1].',
      }),
    };

    service = new SearchService(
      chunksRepositoryMock,
      assignmentsRepositoryMock,
      spaceAccessServiceMock,
      embeddingClientMock,
      llmServiceMock,
    );
  });

  describe('search (vector search)', () => {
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

    it('sans embeddings, répond avec les passages trouvés par mots', async () => {
      embeddingClientMock.embedQuery.mockRejectedValue(new Error('429'));
      queryBuilderMock.getRawMany.mockResolvedValue([{ chunkId: 'c1', content: 'code RX-4417', pageNumber: 1 }]);
      const results = await service.search({ id: 'student-1' }, { question: 'RX-4417' });
      expect(results.map((r) => r.chunkId)).toEqual(['c1']);
      expect(queryBuilderMock.setParameter).toHaveBeenCalledWith('keywords', 'rx | 4417');
    });

    it('cherche aussi avec la question précédente pour comprendre la suite', async () => {
      await service.search({ id: 'student-1' }, { question: 'Et avec quels poids ?' }, [
        { question: 'Que calcule Dijkstra ?', answer: 'Un chemin.' },
      ]);
      expect(embeddingClientMock.embedQuery.mock.calls.map(([query]: [string]) => query)).toEqual([
        'Et avec quels poids ?',
        'Que calcule Dijkstra ?\nEt avec quels poids ?',
      ]);
    });

    it('la page de recherche ne garde que les passages qui contiennent un mot cherché', async () => {
      const row = (chunkId: string, distance?: string) => ({ chunkId, documentName: 'Cours.pdf', pageNumber: 1, content: chunkId, distance });
      const question = { question: 'dijkstra' };
      queryBuilderMock.getRawMany
        .mockResolvedValueOnce([row('avec-le-mot')])
        .mockResolvedValueOnce([row('proche', '0.1'), row('avec-le-mot', '0.3')]);
      const found = await service.searchPassages({ id: 'student-1' }, question);
      expect(found.map(({ chunkId }) => chunkId)).toEqual(['avec-le-mot']);

      queryBuilderMock.getRawMany.mockResolvedValueOnce([]).mockResolvedValueOnce([row('proche', '0.1')]);
      expect(await service.searchPassages({ id: 'student-1' }, { question: 'xyzabc' })).toEqual([]);
    });

    it('un passage d un espace non accessible n est jamais renvoyé (simulation données en mémoire)', async () => {
      spaceAccessServiceMock.getAccessibleSpaceIds.mockResolvedValue(['sp-isi']);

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

  describe('searchAndAnswer (RAG generation)', () => {
    it('admin refusé sans appel au LLM ni à la recherche', async () => {
      await expect(
        service.searchAndAnswer(
          { id: 'admin-1', isPlatformAdmin: true },
          { question: 'Question test' },
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(llmServiceMock.generate).not.toHaveBeenCalled();
      expect(embeddingClientMock.embedQuery).not.toHaveBeenCalled();
    });

    it('pas de passage trouvé → réponse fixe sans appel au LLM', async () => {
      spaceAccessServiceMock.getAccessibleSpaceIds.mockResolvedValue([]);

      const result = await service.searchAndAnswer(
        { id: 'student-1', isPlatformAdmin: false },
        { question: 'Question introuvable' },
      );

      expect(result.answer).toBe(NO_INFO_FALLBACK);
      expect(result.citations).toEqual([]);
      expect(result.sources).toEqual([]);
      expect(llmServiceMock.generate).not.toHaveBeenCalled();
    });

    it('aucun passage hors liste transmis au modèle LLM', async () => {
      spaceAccessServiceMock.getAccessibleSpaceIds.mockResolvedValue(['sp-allowed']);

      queryBuilderMock.getRawMany.mockResolvedValue([
        {
          chunkId: 'chk-1',
          documentId: 'doc-1',
          documentName: 'Cours_Graphes.pdf',
          spaceId: 'sp-allowed',
          spaceName: 'Filière ISI',
          pageNumber: 2,
          content: 'Contenu légitime du cours de graphes.',
          distance: '0.10',
        },
      ]);

      const result = await service.searchAndAnswer(
        { id: 'student-1', isPlatformAdmin: false },
        { question: 'Expliquer le cours de graphes' },
      );

      expect(llmServiceMock.generate).toHaveBeenCalledTimes(1);
      const promptArg = llmServiceMock.generate.mock.calls[0][0];

      // Vérifie que seuls les passages autorisés sont dans le prompt
      expect(promptArg.userPrompt).toContain('Cours_Graphes.pdf');
      expect(promptArg.userPrompt).toContain('Filière ISI');
      expect(result.sources).toHaveLength(1);
      expect(result.sources[0].spaceId).toBe('sp-allowed');
      expect(result.citations).toHaveLength(1);
      expect(result.citations[0].documentName).toBe('Cours_Graphes.pdf');
    });

    it('réponse introuvable → aucune source renvoyée', async () => {
      queryBuilderMock.getRawMany.mockResolvedValue([
        { chunkId: 'c1', documentName: 'Cours.pdf', spaceName: 'ISI', pageNumber: 1, content: 'Graphes', distance: '0.5' },
      ]);
      llmServiceMock.generate.mockResolvedValue({ text: NO_INFO_FALLBACK });
      const result = await service.searchAndAnswer({ id: 'student-1' }, { question: 'Recette du ndolé ?' });
      expect(result).toMatchObject({ answer: NO_INFO_FALLBACK, citations: [], sources: [] });
    });
  });
});
