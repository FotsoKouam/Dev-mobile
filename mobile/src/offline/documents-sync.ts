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
/** Garde-fou : jamais plus de 50 pages (5 000 documents) en une synchronisation. */
const MAX_PAGES = 50;

/**
 * Synchronisation différentielle de la liste : le serveur dit quels documents l'utilisateur
 * peut encore voir ; ceux qui ne sont plus autorisés sont retirés du téléphone avec leur fichier.
 * Les métadonnées (nom, version, taille) sont rafraîchies page par page.
 * Renvoie le nombre de documents retirés.
 */
export async function syncDocumentList(db: Db): Promise<number> {
  const manifest = await fetchDocumentsManifest();
  const removedPaths = await removeDocumentsNotIn(
    db,
    manifest.map((m) => m.id),
  );
  for (const path of removedPaths) deleteDocumentFile(path);

  // Premier chargement (liste locale vide) : rien n'est « nouveau », pas de notification.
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

/** Télécharge (ou met à jour) un document sur le téléphone. */
export async function downloadDocument(
  doc: CachedDocument,
  onProgress?: (fraction: number) => void,
): Promise<void> {
  const ctx = await currentDb();
  if (!ctx) return;
  const previousPath = doc.localPath;
  const path = await downloadDocumentFile(ctx.userKey, doc, onProgress);
  await markDocumentDownloaded(ctx.db, doc.id, doc.versionId, path);
  // L'ancienne version n'est effacée qu'une fois la nouvelle bien enregistrée.
  if (previousPath && previousPath !== path) deleteDocumentFile(previousPath);
}

/** Supprime le fichier d'un document du téléphone ; le document reste dans la liste. */
export async function removeDownload(documentId: string): Promise<void> {
  const ctx = await currentDb();
  if (!ctx) return;
  const doc = await getCachedDocument(ctx.db, documentId);
  if (doc?.localPath) deleteDocumentFile(doc.localPath);
  await clearDocumentDownload(ctx.db, documentId);
}

/** Déconnexion : efface les fichiers de l'utilisateur (la base est supprimée par ailleurs). */
export function clearDocumentFilesFor(userKey: string): void {
  deleteAllDocumentFiles(userKey);
}
