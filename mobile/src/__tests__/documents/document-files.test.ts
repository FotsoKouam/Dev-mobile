import { DocumentDownloadError, downloadDocumentFile, localFileName } from '../../offline/document-files';
import type { UserDocument } from '../../types/documents';

// Faux stockage de fichiers en mémoire (le module natif n'existe pas en test).
const mockFs = new Map<string, { size: number }>();
const mockDownload = jest.fn();

jest.mock('expo-file-system', () => {
  class Directory {
    uri: string;
    exists = true;
    constructor(...parts: Array<string | { uri: string }>) {
      this.uri = parts.map((p) => (typeof p === 'string' ? p : p.uri)).join('/');
    }
    create() {}
    delete() {}
  }
  class File {
    uri: string;
    constructor(...parts: Array<string | { uri: string }>) {
      this.uri = parts.map((p) => (typeof p === 'string' ? p : p.uri)).join('/');
    }
    get exists() {
      return mockFs.has(this.uri);
    }
    get size() {
      return mockFs.get(this.uri)?.size ?? 0;
    }
    delete() {
      mockFs.delete(this.uri);
    }
    async move(dest: File) {
      await Promise.resolve();
      mockFs.set(dest.uri, mockFs.get(this.uri)!);
      mockFs.delete(this.uri);
    }
    static downloadFileAsync = (...args: unknown[]) => mockDownload(...args);
  }
  return { Directory, File, Paths: { document: { uri: 'file:///doc' } } };
});
jest.mock('../../config/env', () => ({ API_URL: 'https://api.example.test', ANDROID_CLIENT_ID: '' }));
jest.mock('../../services/session', () => ({ getAccessToken: jest.fn().mockResolvedValue('jeton-test') }));

const doc: UserDocument = {
  id: 'd1',
  name: 'Mon cours ../secret.pdf',
  fileType: 'pdf',
  spaceId: 's1',
  spaceName: 'Algo',
  versionId: 'v1',
  versionNumber: 1,
  mimeType: 'application/pdf',
  sizeBytes: 500,
  checksumSha256: 'abc',
  updatedAt: '2026-12-01T00:00:00Z',
};

beforeEach(() => {
  mockFs.clear();
  mockDownload.mockReset();
});

describe('fichiers de documents', () => {
  it('nom de fichier local sans caractère dangereux, jamais le nom d\'origine', () => {
    expect(localFileName({ id: 'd1', versionId: 'v1', fileType: 'pdf' })).toBe('d1-v1.pdf');
    expect(localFileName({ id: '../x', versionId: 'v/1', fileType: 'P.DF' })).toBe('x-v1.pdf');
  });

  it('télécharge avec le jeton, renomme le fichier provisoire et renvoie son adresse', async () => {
    mockDownload.mockImplementation(async (_url: string, dest: { uri: string }, opts: { onProgress?: (p: unknown) => void }) => {
      opts.onProgress?.({ bytesWritten: 250, totalBytes: 500 });
      mockFs.set(dest.uri, { size: 500 });
    });
    const progress: number[] = [];
    const path = await downloadDocumentFile('user1', doc, (f) => progress.push(f));
    expect(path).toBe('file:///doc/documents/user1/d1-v1.pdf');
    expect(mockFs.has(`${path}.part`)).toBe(false);
    expect(mockFs.get(path)?.size).toBe(500);
    expect(progress).toEqual([0.5]);
    const [url, , opts] = mockDownload.mock.calls[0];
    expect(url).toBe('https://api.example.test/api/me/documents/d1/download');
    expect(opts.headers).toEqual({ Authorization: 'Bearer jeton-test' });
  });

  it('fichier incomplet : refusé et supprimé, aucun fichier ne reste', async () => {
    mockDownload.mockImplementation(async (_u: string, dest: { uri: string }) => {
      mockFs.set(dest.uri, { size: 120 });
    });
    await expect(downloadDocumentFile('user1', doc)).rejects.toMatchObject({ reason: 'incomplete' });
    expect(mockFs.size).toBe(0);
  });

  it('coupure réseau pendant le téléchargement : erreur claire et fichier provisoire nettoyé', async () => {
    mockDownload.mockImplementation(async (_u: string, dest: { uri: string }) => {
      mockFs.set(dest.uri, { size: 10 });
      throw new Error('network');
    });
    const err = await downloadDocumentFile('user1', doc).catch((e) => e);
    expect(err).toBeInstanceOf(DocumentDownloadError);
    expect(err.reason).toBe('failed');
    expect(mockFs.size).toBe(0);
  });
});
