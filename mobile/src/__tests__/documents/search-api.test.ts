import { searchPassages } from '../../services/search';

jest.mock('../../config/env', () => ({ API_URL: 'https://api.example.test', ANDROID_CLIENT_ID: '' }));

const fetchMock = jest.fn();
beforeEach(() => {
  fetchMock.mockReset();
  (globalThis as { fetch: unknown }).fetch = fetchMock;
});

describe('recherche directe', () => {
  it('POST /api/search/passages : question nettoyée et passages convertis', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [
        {
          chunkId: 'c1',
          documentId: 'd1',
          documentName: 'Cours.pdf',
          spaceId: 's1',
          spaceName: 'Algo',
          pageNumber: 4,
          content: 'Un graphe est…',
          distance: 0.1,
        },
      ],
    });
    const res = await searchPassages('  graphe  ', 5);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.example.test/api/search/passages');
    expect(JSON.parse(init.body)).toEqual({ question: 'graphe', limit: 5 });
    expect(res).toEqual([
      { chunkId: 'c1', documentId: 'd1', documentName: 'Cours.pdf', spaceId: 's1', spaceName: 'Algo', page: 4, content: 'Un graphe est…' },
    ]);
  });

  it('une question trop longue est coupée à 500 caractères', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => [] });
    await searchPassages('a'.repeat(900));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).question).toHaveLength(500);
  });
});
