import { loadDocumentText } from '../../offline/document-text';
import * as db from '../../offline/db';
import * as documents from '../../services/documents';

jest.mock('../../offline/db');
jest.mock('../../services/documents');
jest.mock('expo-file-system', () => ({
  File: class {
    text = async () => 'contenu du téléphone';
  },
}));

const pagesMock = documents.fetchDocumentPages as jest.Mock;
const getFirstAsync = jest.fn();

beforeEach(() => {
  pagesMock.mockReset().mockResolvedValue([
    { pageNumber: 11, text: 'Avant' },
    { pageNumber: 12, text: 'Passage\ncité' },
  ]);
  getFirstAsync.mockReset().mockResolvedValue({ id: 'd1', local_path: null, file_type: 'pdf' });
  (db.currentDb as jest.Mock).mockResolvedValue({ db: { getFirstAsync } });
});

describe('loadDocumentText', () => {
  it('demande au serveur les pages autour de la citation', async () => {
    expect(await loadDocumentText('Cours.pdf', { page: 12 })).toBe('--- Page 11 ---\n\nAvant\n\n--- Page 12 ---\n\nPassage cité');
    expect(pagesMock).toHaveBeenCalledWith('d1', 12);
  });

  it('lit un texte déjà sur le téléphone sans réseau', async () => {
    getFirstAsync.mockResolvedValue({ id: 'd1', local_path: 'file:///cours.txt', file_type: 'txt' });
    expect(await loadDocumentText('cours.txt', { page: 1 })).toBe('contenu du téléphone');
    expect(pagesMock).not.toHaveBeenCalled();
  });

  it('renvoie null sans réseau : le passage cité reste affiché seul', async () => {
    pagesMock.mockRejectedValue(new Error('réseau'));
    expect(await loadDocumentText('Cours.pdf', { documentId: 'd1', page: 12 })).toBeNull();
  });
});
