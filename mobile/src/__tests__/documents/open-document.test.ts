import * as Sharing from 'expo-sharing';
import { openDocumentFile } from '../../offline/open-document';

const mockPreview = jest.fn();

jest.mock('expo-file-system', () => ({
  File: class {
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
    }
    preview(options: unknown) {
      return mockPreview(this.uri, options);
    }
    async text() {
      return `contenu de ${this.uri}`;
    }
  },
}));

describe('openDocumentFile', () => {
  it('ouvre le fichier dans le lecteur du téléphone, sans le partager', async () => {
    const result = await openDocumentFile({ localPath: 'file:///a.pdf', fileType: 'pdf' });
    expect(result).toEqual({ kind: 'external' });
    expect(mockPreview).toHaveBeenCalledWith('file:///a.pdf', { mimeType: 'application/pdf' });
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
  });

  it('sans lecteur installé, propose les autres applications', async () => {
    mockPreview.mockRejectedValueOnce(new Error('aucun lecteur'));
    await openDocumentFile({ localPath: 'file:///a.pdf', fileType: 'pdf' });
    expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///a.pdf', { mimeType: 'application/pdf' });
  });

  it('un document texte est affiché dans l’application, sans application externe', async () => {
    const result = await openDocumentFile({ localPath: 'file:///notes.txt', fileType: 'txt' });
    expect(result).toEqual({ kind: 'text', text: 'contenu de file:///notes.txt' });
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
  });

  it('refuse un document qui n’est pas téléchargé', async () => {
    await expect(openDocumentFile({ localPath: undefined as never, fileType: 'pdf' })).rejects.toThrow();
  });

  it('échoue s’il n’y a aucune application pour l’ouvrir', async () => {
    mockPreview.mockRejectedValueOnce(new Error('aucun lecteur'));
    (Sharing.isAvailableAsync as jest.Mock).mockResolvedValueOnce(false);
    await expect(openDocumentFile({ localPath: 'file:///a.pdf', fileType: 'pdf' })).rejects.toThrow('no-viewer');
  });
});
