import * as SecureStore from 'expo-secure-store';
import {
  clearDocumentDownload,
  downloadedBytes,
  getCachedDocument,
  listCachedDocuments,
  listDownloadedDocuments,
  markDocumentDownloaded,
  removeDocumentsNotIn,
  upsertDocuments,
} from '../../offline/documents-cache';
import { __closeAllForTests, currentDb } from '../../offline/db';
import type { UserDocument } from '../../types/documents';

const doc = (id: string, name: string, extra: Partial<UserDocument> = {}): UserDocument => ({
  id,
  name,
  fileType: 'pdf',
  spaceId: 's1',
  spaceName: 'Algo',
  versionId: `${id}-v1`,
  versionNumber: 1,
  mimeType: 'application/pdf',
  sizeBytes: 1000,
  checksumSha256: 'abc',
  updatedAt: '2026-12-01T00:00:00Z',
  ...extra,
});

async function db() {
  await SecureStore.setItemAsync('userId', 'docs-user');
  await SecureStore.setItemAsync('userEmail', 'docs@example.test');
  return (await currentDb())!.db;
}

afterEach(async () => {
  await __closeAllForTests();
});

describe('cache local des documents', () => {
  it('liste vide au départ, puis triée par nom sans tenir compte des majuscules', async () => {
    const d = await db();
    expect(await listCachedDocuments(d)).toEqual([]);
    await upsertDocuments(d, [doc('2', 'zèbre.pdf'), doc('1', 'Algèbre.pdf')]);
    expect((await listCachedDocuments(d)).map((x) => x.id)).toEqual(['1', '2']);
  });

  it('recherche par nom, caractères spéciaux traités comme du texte', async () => {
    const d = await db();
    await upsertDocuments(d, [doc('1', 'Cours_100%.pdf'), doc('2', 'Cours graphes.pdf')]);
    expect((await listCachedDocuments(d, 'graph')).map((x) => x.id)).toEqual(['2']);
    expect((await listCachedDocuments(d, '100%')).map((x) => x.id)).toEqual(['1']);
    expect(await listCachedDocuments(d, '_')).toHaveLength(1);
  });

  it('téléchargement : marqué, compté, puis effacé sans quitter la liste', async () => {
    const d = await db();
    await upsertDocuments(d, [doc('1', 'a.pdf', { sizeBytes: 300 }), doc('2', 'b.pdf', { sizeBytes: 700 })]);
    await markDocumentDownloaded(d, '1', '1-v1', 'file:///docs/1.pdf');
    await markDocumentDownloaded(d, '2', '2-v1', 'file:///docs/2.pdf');
    expect(await downloadedBytes(d)).toBe(1000);
    expect((await listDownloadedDocuments(d)).map((x) => x.localPath)).toEqual(['file:///docs/1.pdf', 'file:///docs/2.pdf']);
    await clearDocumentDownload(d, '1');
    expect(await downloadedBytes(d)).toBe(700);
    expect((await getCachedDocument(d, '1'))?.downloaded).toBe(false);
  });

  it('une nouvelle version sur le serveur rend le fichier local « périmé » sans le perdre', async () => {
    const d = await db();
    await upsertDocuments(d, [doc('1', 'a.pdf')]);
    await markDocumentDownloaded(d, '1', '1-v1', 'file:///docs/1.pdf');
    expect((await getCachedDocument(d, '1'))?.outdated).toBe(false);
    await upsertDocuments(d, [doc('1', 'a.pdf', { versionId: '1-v2', versionNumber: 2 })]);
    const cached = await getCachedDocument(d, '1');
    expect(cached?.outdated).toBe(true);
    expect(cached?.downloaded).toBe(true);
    expect(cached?.versionNumber).toBe(2);
  });

  it('un document que le serveur n\'autorise plus est retiré et son fichier signalé pour effacement', async () => {
    const d = await db();
    await upsertDocuments(d, [doc('1', 'a.pdf'), doc('2', 'b.pdf')]);
    await markDocumentDownloaded(d, '2', '2-v1', 'file:///docs/2.pdf');
    const toDelete = await removeDocumentsNotIn(d, ['1']);
    expect(toDelete).toEqual(['file:///docs/2.pdf']);
    expect((await listCachedDocuments(d)).map((x) => x.id)).toEqual(['1']);
    expect(await removeDocumentsNotIn(d, ['1'])).toEqual([]);
  });
});
