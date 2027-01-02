import * as SecureStore from 'expo-secure-store';
import { ApiError, apiRequest } from '../../services/http';
import { postMessage, toChatMessage, toReferences } from '../../services/conversations';

jest.mock('../../config/env', () => ({ API_URL: 'https://api.example.test/', ANDROID_CLIENT_ID: '' }));

const fetchMock = jest.fn();
beforeEach(() => {
  fetchMock.mockReset();
  (globalThis as { fetch: unknown }).fetch = fetchMock;
});

const json = (status: number, body: unknown = {}) => ({ ok: status < 400, status, json: async () => body });

describe('apiRequest', () => {
  it('envoie le jeton en Authorization: Bearer et construit l’URL depuis env', async () => {
    await SecureStore.setItemAsync('accessToken', 'tok');
    fetchMock.mockResolvedValue(json(200, { data: [], meta: { page: 1, limit: 5, total: 0 } }));
    await apiRequest('/api/conversations', { query: { page: 1, limit: 5 } });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.example.test/api/conversations?page=1&limit=5');
    expect(init.headers.Authorization).toBe('Bearer tok');
  });

  it.each([
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [404, 'notFound'],
    [503, 'unavailable'],
    [500, 'server'],
  ])('mappe le statut %i vers %s', async (status, kind) => {
    fetchMock.mockResolvedValue(json(status));
    await expect(apiRequest('/x')).rejects.toMatchObject({ kind, status });
  });

  it('erreur réseau → kind network, sans détail technique', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed: secret detail'));
    const err = (await apiRequest('/x').catch((e: unknown) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.kind).toBe('network');
    expect(err.message).toBe('network');
  });
});

describe('service conversations', () => {
  it('une réponse sans citation n’affiche aucune référence', () => {
    const message = toChatMessage({
      id: 'm', conversationId: 'c', role: 'assistant', content: 'Je ne trouve pas cette information.', createdAt: '', citations: [],
      sources: [{ chunkId: 'k', documentId: 'd', documentName: 'A.pdf', spaceId: 's', spaceName: '', pageNumber: 1, content: 'x' }],
    });
    expect(message.references).toEqual([]);
  });

  it('POST /messages avec { question } et convertit citations + sources en références', async () => {
    fetchMock.mockResolvedValue(
      json(201, {
        userMessage: { id: 'u', conversationId: 'c', role: 'user', content: 'Q ?', createdAt: '2025-01-01T00:00:00Z' },
        assistantMessage: {
          id: 'a',
          conversationId: 'c',
          role: 'assistant',
          content: 'R [1]',
          createdAt: '2025-01-01T00:00:01Z',
          citations: [{ marker: 1, chunkId: 'k1', documentId: 'd', documentName: 'Cours.pdf', spaceName: 'Maths', pageNumber: 12 }],
          sources: [
            { chunkId: 'k1', documentId: 'd', documentName: 'Cours.pdf', spaceId: 's', spaceName: 'Maths', pageNumber: 12, content: 'extrait', distance: 0.1 },
            { chunkId: 'k2', documentId: 'd', documentName: 'Autre.pdf', spaceId: 's', spaceName: 'Maths', pageNumber: 3, content: 'non cité', distance: 0.5 },
          ],
        },
      }),
    );
    const res = await postMessage('c', 'Q ?');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.example.test/api/conversations/c/messages');
    expect(JSON.parse(init.body)).toEqual({ question: 'Q ?' });
    expect(res.assistantMessage.references).toEqual([
      { id: 'k1', documentName: 'Cours.pdf', location: 'Maths', page: 12, excerpt: 'extrait' },
    ]);
  });

  it('sans citations, toutes les sources deviennent des références', () => {
    const refs = toReferences({
      citations: null,
      sources: [{ chunkId: 'k', documentId: 'd', documentName: 'A.pdf', spaceId: 's', spaceName: '', pageNumber: 1, content: 'x' }],
    });
    expect(refs).toEqual([{ id: 'k', documentName: 'A.pdf', location: undefined, page: 1, excerpt: 'x' }]);
  });
});
