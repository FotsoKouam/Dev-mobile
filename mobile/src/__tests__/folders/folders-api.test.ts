import { createConversation, listConversations, moveConversation } from '../../services/conversations';
import { createFolder, listFolders } from '../../services/folders';

jest.mock('../../config/env', () => ({ API_URL: 'https://api.example.test', ANDROID_CLIENT_ID: '' }));

const fetchMock = jest.fn();
beforeEach(() => {
  fetchMock.mockReset();
  (globalThis as { fetch: unknown }).fetch = fetchMock;
});

const json = (status: number, body: unknown = {}) => ({ ok: status < 400, status, json: async () => body });
const conv = (folderId: string | null) => ({
  id: 'c1',
  userId: 'u1',
  title: 'Dérivées',
  status: 'active',
  folderId,
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
});

describe('API dossiers', () => {
  it('GET /api/folders : dossiers et conversationCount', async () => {
    fetchMock.mockResolvedValue(
      json(200, [{ id: 'f1', name: 'Maths', description: null, color: '#001F3F', conversationCount: 3 }]),
    );
    expect(await listFolders()).toEqual([
      { id: 'f1', name: 'Maths', description: undefined, color: '#001F3F', conversationCount: 3 },
    ]);
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.example.test/api/folders');
  });

  it('POST /api/folders avec nom, description et couleur', async () => {
    fetchMock.mockResolvedValue(
      json(201, { id: 'f2', name: 'Bac', description: 'Annales', color: '#F59E0B', conversationCount: 0 }),
    );
    await createFolder({ name: 'Bac', description: 'Annales', color: '#F59E0B' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.example.test/api/folders');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ name: 'Bac', description: 'Annales', color: '#F59E0B' });
  });

  it('GET /api/conversations?folderId= : filtre et dossier de chaque conversation', async () => {
    fetchMock.mockResolvedValue(json(200, { data: [conv('f1')], meta: { page: 1, limit: 50, total: 1 } }));
    const { items } = await listConversations(1, 50, 'f1');
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.example.test/api/conversations?page=1&limit=50&folderId=f1');
    expect(items[0].folderId).toBe('f1');
  });

  it('sans filtre, la requête reste inchangée', async () => {
    fetchMock.mockResolvedValue(json(200, { data: [conv(null)], meta: { page: 1, limit: 50, total: 1 } }));
    const { items } = await listConversations(1, 50);
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.example.test/api/conversations?page=1&limit=50');
    expect(items[0].folderId).toBeUndefined();
  });

  it('PATCH /api/conversations/:id { folderId } ; null = « Sans dossier »', async () => {
    fetchMock.mockResolvedValue(json(200, conv(null)));
    await moveConversation('c1', null);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.example.test/api/conversations/c1');
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body)).toEqual({ folderId: null });
  });

  it('POST /api/conversations avec folderId pour une conversation créée dans un dossier', async () => {
    fetchMock.mockResolvedValue(json(201, conv('f1')));
    const created = await createConversation('Dérivées', 'f1');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ title: 'Dérivées', folderId: 'f1' });
    expect(created.folderId).toBe('f1');
  });

  it('404 (dossier d’un autre utilisateur) → ApiError notFound', async () => {
    fetchMock.mockResolvedValue(json(404));
    await expect(moveConversation('c1', 'f-autre')).rejects.toMatchObject({ kind: 'notFound', status: 404 });
  });
});
