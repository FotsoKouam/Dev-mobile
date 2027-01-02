import { deleteDocumentPages, forgetOpenedDocument, loadDocumentPages } from '../../offline/document-pages';
import { fetchAllDocumentPages } from '../../services/document-pages';

const mockFiles = new Map<string, string>();
jest.mock('expo-file-system', () => ({
  File: class {
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
    }
    get exists() {
      return mockFiles.has(this.uri);
    }
    async text() {
      return mockFiles.get(this.uri);
    }
    write(content: string) {
      mockFiles.set(this.uri, content);
    }
    delete() {
      mockFiles.delete(this.uri);
    }
  },
}));
jest.mock('../../services/document-pages', () => ({ fetchAllDocumentPages: jest.fn() }));

const fetchPages = fetchAllDocumentPages as jest.Mock;
const pages = [{ pageNumber: 1, text: 'Les graphes' }];
const doc = { id: 'd1', versionId: 'v1', localPath: 'file:///d1.pdf' };

beforeEach(() => {
  mockFiles.clear();
  fetchPages.mockReset();
  forgetOpenedDocument();
});

describe('texte d’un document', () => {
  it('garde le texte avec le fichier pour le relire hors ligne', async () => {
    fetchPages.mockResolvedValueOnce(pages);
    expect(await loadDocumentPages(doc)).toEqual(pages);
    forgetOpenedDocument();
    fetchPages.mockRejectedValueOnce(new Error('hors ligne'));
    expect(await loadDocumentPages(doc)).toEqual(pages);
    expect(fetchPages).toHaveBeenCalledTimes(1);
  });

  it('n’enregistre rien pour un document non téléchargé', async () => {
    fetchPages.mockResolvedValueOnce(pages);
    expect(await loadDocumentPages({ ...doc, localPath: undefined })).toEqual(pages);
    expect(mockFiles.size).toBe(0);
  });

  it('efface le texte en même temps que le fichier', async () => {
    fetchPages.mockResolvedValueOnce(pages);
    await loadDocumentPages(doc);
    deleteDocumentPages(doc.localPath);
    expect(mockFiles.size).toBe(0);
  });

  it('renvoie une liste vide si le serveur ne répond pas', async () => {
    fetchPages.mockRejectedValueOnce(new Error('réseau'));
    expect(await loadDocumentPages(doc)).toEqual([]);
  });
});
