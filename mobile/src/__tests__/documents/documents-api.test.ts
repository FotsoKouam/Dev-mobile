import { documentDownloadRequest, fetchDocumentPages, fetchDocumentsManifest, listUserDocuments } from '../../services/documents';

jest.mock('../../config/env', () => ({ API_URL: 'https://api.example.test/', ANDROID_CLIENT_ID: '' }));
jest.mock('../../services/session', () => ({ getAccessToken: jest.fn().mockResolvedValue('jeton-test') }));

const fetchMock = jest.fn();
beforeEach(() => {
  fetchMock.mockReset();
  (globalThis as { fetch: unknown }).fetch = fetchMock;
});

const json = (status: number, body: unknown = {}) => ({ ok: status < 400, status, json: async () => body });
const doc = {
  id: 'd1',
  name: 'Cours.pdf',
  fileType: 'pdf',
  spaceId: 's1',
  spaceName: 'Algo',
  versionId: 'v1',
  versionNumber: 1,
  mimeType: 'application/pdf',
  sizeBytes: 2048,
  checksumSha256: 'abc',
  updatedAt: '2026-12-01T00:00:00Z',
};

describe('API documents', () => {
  it('GET /api/me/documents : pagination et recherche', async () => {
    fetchMock.mockResolvedValue(json(200, { data: [doc], meta: { page: 2, limit: 10, total: 11 } }));
    const res = await listUserDocuments(2, 10, { search: 'cours' });
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.example.test/api/me/documents?page=2&limit=10&search=cours');
    expect(res).toEqual({ items: [doc], total: 11 });
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer jeton-test');
  });

  it('GET /api/me/documents/manifest : liste légère', async () => {
    const item = { id: 'd1', versionId: 'v1', versionNumber: 1, sizeBytes: 2048, checksumSha256: 'abc' };
    fetchMock.mockResolvedValue(json(200, { items: [item], generatedAt: '2026-12-29T00:00:00Z' }));
    expect(await fetchDocumentsManifest()).toEqual([item]);
  });

  it('adresse de téléchargement avec le jeton', async () => {
    const req = await documentDownloadRequest('d 1');
    expect(req.url).toBe('https://api.example.test/api/me/documents/d%201/download');
    expect(req.headers).toEqual({ Authorization: 'Bearer jeton-test' });
  });

  it('GET /api/me/documents/:id/pages : page citée et voisines', async () => {
    fetchMock.mockResolvedValue(json(200, { documentId: 'd1', pages: [{ pageNumber: 12, text: 'Texte' }] }));
    expect(await fetchDocumentPages('d1', 12)).toEqual([{ pageNumber: 12, text: 'Texte' }]);
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.example.test/api/me/documents/d1/pages?page=12');
  });
});
