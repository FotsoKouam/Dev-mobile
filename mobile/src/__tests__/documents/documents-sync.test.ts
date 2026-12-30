import * as SecureStore from 'expo-secure-store';
import { __closeAllForTests, currentDb } from '../../offline/db';
import { downloadDocument, removeDownload, syncDocumentList } from '../../offline/documents-sync';
import { getCachedDocument, listCachedDocuments, markDocumentDownloaded } from '../../offline/documents-cache';
import * as files from '../../offline/document-files';
import * as api from '../../services/documents';
import * as notifier from '../../notifications/notifier';
import type { UserDocument } from '../../types/documents';

jest.mock('../../services/documents');
jest.mock('../../offline/document-files');
jest.mock('../../notifications/notifier', () => ({ notifyDocumentsAdded: jest.fn() }));

const apiMock = api as jest.Mocked<typeof api>;
const filesMock = files as jest.Mocked<typeof files>;

const doc = (id: string, extra: Partial<UserDocument> = {}): UserDocument => ({
  id,
  name: `${id}.pdf`,
  fileType: 'pdf',
  spaceId: 's1',
  spaceName: 'Algo',
  versionId: `${id}-v1`,
  versionNumber: 1,
  mimeType: 'application/pdf',
  sizeBytes: 100,
  checksumSha256: 'abc',
  updatedAt: '2026-12-01T00:00:00Z',
  ...extra,
});

const manifestOf = (ids: string[]) =>
  ids.map((id) => ({ id, versionId: `${id}-v1`, versionNumber: 1, sizeBytes: 100, checksumSha256: 'abc' }));

async function db() {
  await SecureStore.setItemAsync('userId', 'sync-user');
  await SecureStore.setItemAsync('userEmail', 'sync@example.test');
  return (await currentDb())!;
}

beforeEach(() => {
  // Seuls nos simulacres sont remis à zéro : ceux d'expo-secure-store doivent rester actifs.
  for (const fn of [...Object.values(apiMock), ...Object.values(filesMock)]) {
    if (jest.isMockFunction(fn)) fn.mockReset();
  }
});
afterEach(async () => {
  await __closeAllForTests();
});

describe('synchronisation des documents', () => {
  it('notifie les nouveaux documents, mais pas le tout premier chargement', async () => {
    const { db: d } = await db();
    const notify = notifier.notifyDocumentsAdded as jest.Mock;
    notify.mockClear();
    apiMock.fetchDocumentsManifest.mockResolvedValue(manifestOf(['a']));
    apiMock.listUserDocuments.mockResolvedValue({ items: [doc('a')], total: 1 });
    await syncDocumentList(d);
    expect(notify).not.toHaveBeenCalled();

    apiMock.fetchDocumentsManifest.mockResolvedValue(manifestOf(['a', 'b', 'c']));
    apiMock.listUserDocuments.mockResolvedValue({ items: [doc('a'), doc('b'), doc('c')], total: 3 });
    await syncDocumentList(d);
    expect(notify).toHaveBeenCalledWith(2);

    notify.mockClear();
    await syncDocumentList(d);
    expect(notify).not.toHaveBeenCalled();
  });

  it('enregistre la liste du serveur, page par page', async () => {
    const { db: d } = await db();
    apiMock.fetchDocumentsManifest.mockResolvedValue(manifestOf(['a', 'b']));
    apiMock.listUserDocuments
      .mockResolvedValueOnce({ items: [doc('a')], total: 101 })
      .mockResolvedValueOnce({ items: [doc('b')], total: 101 });
    expect(await syncDocumentList(d)).toBe(0);
    expect(apiMock.listUserDocuments).toHaveBeenCalledTimes(2);
    expect((await listCachedDocuments(d)).map((x) => x.id)).toEqual(['a', 'b']);
  });

  it('retire du téléphone un document que le serveur n\'autorise plus, fichier compris', async () => {
    const { db: d } = await db();
    apiMock.fetchDocumentsManifest.mockResolvedValue(manifestOf(['a']));
    apiMock.listUserDocuments.mockResolvedValue({ items: [doc('a')], total: 1 });
    const { upsertDocuments } = jest.requireActual('../../offline/documents-cache');
    await upsertDocuments(d, [doc('a'), doc('gone')]);
    await markDocumentDownloaded(d, 'gone', 'gone-v1', 'file:///docs/gone.pdf');
    expect(await syncDocumentList(d)).toBe(1);
    expect(filesMock.deleteDocumentFile).toHaveBeenCalledWith('file:///docs/gone.pdf');
    expect(await getCachedDocument(d, 'gone')).toBeNull();
  });

  it('télécharger : fichier enregistré et document marqué', async () => {
    const { db: d } = await db();
    const { upsertDocuments } = jest.requireActual('../../offline/documents-cache');
    await upsertDocuments(d, [doc('a')]);
    filesMock.downloadDocumentFile.mockResolvedValue('file:///docs/a-a-v1.pdf');
    const cached = (await getCachedDocument(d, 'a'))!;
    await downloadDocument(cached);
    const after = await getCachedDocument(d, 'a');
    expect(after?.downloaded).toBe(true);
    expect(after?.localPath).toBe('file:///docs/a-a-v1.pdf');
  });

  it('mise à jour : l\'ancien fichier n\'est effacé qu\'après le nouveau', async () => {
    const { db: d } = await db();
    const { upsertDocuments } = jest.requireActual('../../offline/documents-cache');
    await upsertDocuments(d, [doc('a')]);
    await markDocumentDownloaded(d, 'a', 'a-v1', 'file:///docs/old.pdf');
    await upsertDocuments(d, [doc('a', { versionId: 'a-v2', versionNumber: 2 })]);
    filesMock.downloadDocumentFile.mockRejectedValueOnce(new Error('coupure'));
    await expect(downloadDocument((await getCachedDocument(d, 'a'))!)).rejects.toThrow();
    expect(filesMock.deleteDocumentFile).not.toHaveBeenCalled();
    expect((await getCachedDocument(d, 'a'))?.localPath).toBe('file:///docs/old.pdf');
    filesMock.downloadDocumentFile.mockResolvedValueOnce('file:///docs/new.pdf');
    await downloadDocument((await getCachedDocument(d, 'a'))!);
    expect(filesMock.deleteDocumentFile).toHaveBeenCalledWith('file:///docs/old.pdf');
    expect((await getCachedDocument(d, 'a'))?.outdated).toBe(false);
  });

  it('supprimer le téléchargement : le fichier part, le document reste dans la liste', async () => {
    const { db: d } = await db();
    const { upsertDocuments } = jest.requireActual('../../offline/documents-cache');
    await upsertDocuments(d, [doc('a')]);
    await markDocumentDownloaded(d, 'a', 'a-v1', 'file:///docs/a.pdf');
    await removeDownload('a');
    expect(filesMock.deleteDocumentFile).toHaveBeenCalledWith('file:///docs/a.pdf');
    const after = await getCachedDocument(d, 'a');
    expect(after?.downloaded).toBe(false);
  });
});
