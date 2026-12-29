import * as Sharing from 'expo-sharing';
import { openDocumentFile } from '../../offline/open-document';

jest.mock('../../services/session', () => ({ getAccessToken: jest.fn(async () => 'real-token') }));

describe('openDocumentFile', () => {
  it('confie le fichier local à l’application de lecture, avec son type', async () => {
    const result = await openDocumentFile({ localPath: 'file:///a.pdf', fileType: 'pdf' });
    expect(result).toEqual({ kind: 'external' });
    expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///a.pdf', { mimeType: 'application/pdf' });
  });

  it('refuse un document qui n’est pas téléchargé', async () => {
    await expect(openDocumentFile({ localPath: undefined as never, fileType: 'pdf' })).rejects.toThrow();
  });

  it('échoue s’il n’y a aucune application pour l’ouvrir', async () => {
    (Sharing.isAvailableAsync as jest.Mock).mockResolvedValueOnce(false);
    await expect(openDocumentFile({ localPath: 'file:///a.pdf', fileType: 'pdf' })).rejects.toThrow('no-viewer');
  });
});
