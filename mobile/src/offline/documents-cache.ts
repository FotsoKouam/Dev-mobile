import type { CachedDocument, UserDocument } from '../types/documents';
import { inTransaction, type Db } from './db';

interface DocumentRow {
  id: string;
  name: string;
  file_type: string;
  space_id: string;
  space_name: string;
  version_id: string;
  version_number: number;
  mime_type: string;
  size_bytes: number;
  checksum_sha256: string;
  updated_at: string;
  local_path: string | null;
  local_version_id: string | null;
}

const toCached = (r: DocumentRow): CachedDocument => {
  const downloaded = r.local_path !== null;
  const doc: CachedDocument = {
    id: r.id,
    name: r.name,
    fileType: r.file_type,
    spaceId: r.space_id,
    spaceName: r.space_name,
    versionId: r.version_id,
    versionNumber: r.version_number,
    mimeType: r.mime_type,
    sizeBytes: r.size_bytes,
    checksumSha256: r.checksum_sha256,
    updatedAt: r.updated_at,
    downloaded,
    outdated: downloaded && r.local_version_id !== r.version_id,
  };
  if (r.local_path) doc.localPath = r.local_path;
  return doc;
};

const UPSERT = `INSERT INTO documents
  (id, name, file_type, space_id, space_name, version_id, version_number, mime_type, size_bytes, checksum_sha256, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET name = excluded.name, file_type = excluded.file_type, space_id = excluded.space_id,
    space_name = excluded.space_name, version_id = excluded.version_id, version_number = excluded.version_number,
    mime_type = excluded.mime_type, size_bytes = excluded.size_bytes, checksum_sha256 = excluded.checksum_sha256,
    updated_at = excluded.updated_at`;

/** Le serveur fait foi pour les métadonnées ; l'état du fichier local est conservé. */
export async function upsertDocuments(db: Db, docs: UserDocument[]): Promise<void> {
  if (docs.length === 0) return;
  await inTransaction(db, async () => {
    for (const d of docs) {
      await db.runAsync(UPSERT, [
        d.id,
        d.name,
        d.fileType,
        d.spaceId,
        d.spaceName,
        d.versionId,
        d.versionNumber,
        d.mimeType,
        d.sizeBytes,
        d.checksumSha256,
        d.updatedAt,
      ]);
    }
  });
}

/** Liste locale (hors ligne comprise), triée par nom, avec filtre optionnel sur le nom. */
export async function listCachedDocuments(db: Db, search?: string): Promise<CachedDocument[]> {
  const term = search?.trim();
  const rows = term
    ? await db.getAllAsync<DocumentRow>(
        `SELECT * FROM documents WHERE name LIKE ? ESCAPE '\\' ORDER BY name COLLATE NOCASE`,
        [`%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`],
      )
    : await db.getAllAsync<DocumentRow>('SELECT * FROM documents ORDER BY name COLLATE NOCASE');
  return rows.map(toCached);
}

export async function getCachedDocument(db: Db, id: string): Promise<CachedDocument | null> {
  const row = await db.getFirstAsync<DocumentRow>('SELECT * FROM documents WHERE id = ?', [id]);
  return row ? toCached(row) : null;
}

/** Enregistre qu'une version du document est maintenant sur le téléphone. */
export async function markDocumentDownloaded(db: Db, id: string, versionId: string, localPath: string): Promise<void> {
  await db.runAsync(
    'UPDATE documents SET local_path = ?, local_version_id = ?, downloaded_at = ? WHERE id = ?',
    [localPath, versionId, new Date().toISOString(), id],
  );
}

/** Le fichier local a été supprimé : le document reste dans la liste, sans téléchargement. */
export async function clearDocumentDownload(db: Db, id: string): Promise<void> {
  await db.runAsync('UPDATE documents SET local_path = NULL, local_version_id = NULL, downloaded_at = NULL WHERE id = ?', [id]);
}

/** Documents dont le fichier est sur le téléphone. */
export async function listDownloadedDocuments(db: Db): Promise<CachedDocument[]> {
  const rows = await db.getAllAsync<DocumentRow>(
    'SELECT * FROM documents WHERE local_path IS NOT NULL ORDER BY name COLLATE NOCASE',
  );
  return rows.map(toCached);
}

/** Espace occupé par les documents téléchargés, en octets. */
export async function downloadedBytes(db: Db): Promise<number> {
  const row = await db.getFirstAsync<{ total: number | null }>(
    'SELECT SUM(size_bytes) AS total FROM documents WHERE local_path IS NOT NULL',
  );
  return row?.total ?? 0;
}

/**
 * Retire de la liste locale les documents que le serveur n'autorise plus.
 * Renvoie les chemins des fichiers à effacer du téléphone.
 */
export async function removeDocumentsNotIn(db: Db, allowedIds: string[]): Promise<string[]> {
  const allowed = new Set(allowedIds);
  const rows = await db.getAllAsync<{ id: string; local_path: string | null }>('SELECT id, local_path FROM documents');
  const gone = rows.filter((r) => !allowed.has(r.id));
  if (gone.length === 0) return [];
  await inTransaction(db, async () => {
    for (const r of gone) await db.runAsync('DELETE FROM documents WHERE id = ?', [r.id]);
  });
  return gone.flatMap((r) => (r.local_path ? [r.local_path] : []));
}
