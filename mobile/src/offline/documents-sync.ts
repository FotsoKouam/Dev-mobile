import { notifyDocumentsAdded } from '../notifications/notifier';
import { fetchDocumentsManifest, listUserDocuments } from '../services/documents';
import type { CachedDocument } from '../types/documents';
import { currentDb, type Db } from './db';
import { deleteAllDocumentFiles, deleteDocumentFile, downloadDocumentFile } from './document-files';
import {
  clearDocumentDownload,
  getCachedDocument,
  markDocumentDownloaded,
  removeDocumentsNotIn,
  upsertDocuments,
} from './documents-cache';

const PAGE_SIZE = 100;
const MAX_PAGES = 50;

export async function syncDocumentList(db: Db): Promise<number> {
  const manifest = await fetchDocumentsManifest();
  const removedPaths = await removeDocumentsNotIn(
    db,
    manifest.map((m) => m.id),
  );
  for (const path of removedPaths) deleteDocumentFile(path);

  const known = new Set((await db.getAllAsync<{ id: string }>('SELECT id FROM documents')).map((r) => r.id));
  let added = 0;
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { items, total } = await listUserDocuments(page, PAGE_SIZE);
    await upsertDocuments(db, items);
    added += items.filter((d) => !known.has(d.id)).length;
    if (page * PAGE_SIZE >= total || items.length === 0) break;
  }
  if (known.size > 0 && added > 0) void notifyDocumentsAdded(added);
  return removedPaths.length;
}

export async function downloadDocument(
  doc: CachedDocument,
  onProgress?: (fraction: number) => void,
): Promise<void> {
  const ctx = await currentDb();
  if (!ctx) return;
  const previousPath = doc.localPath;
  const path = await downloadDocumentFile(ctx.userKey, doc, onProgress);
  await markDocumentDownloaded(ctx.db, doc.id, doc.versionId, path);
  if (previousPath && previousPath !== path) deleteDocumentFile(previousPath);
}

export async function removeDownload(documentId: string): Promise<void> {
  const ctx = await currentDb();
  if (!ctx) return;
  const doc = await getCachedDocument(ctx.db, documentId);
  if (doc?.localPath) deleteDocumentFile(doc.localPath);
  await clearDocumentDownload(ctx.db, documentId);
}

export function clearDocumentFilesFor(userKey: string): void {
  deleteAllDocumentFiles(userKey);
}
