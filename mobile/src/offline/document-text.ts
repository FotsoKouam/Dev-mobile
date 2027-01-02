import { File } from 'expo-file-system';
import { fetchDocumentPages } from '../services/documents';
import { currentDb } from './db';

interface StoredDocument {
  id: string;
  local_path: string | null;
  file_type: string;
}

async function findDocument(name: string, documentId?: string): Promise<StoredDocument | null> {
  const ctx = await currentDb();
  if (!ctx) return null;
  return ctx.db.getFirstAsync<StoredDocument>(
    `SELECT id, local_path, file_type FROM documents WHERE ${documentId ? 'id' : 'name'} = ? ORDER BY local_path IS NULL`,
    [documentId ?? name],
  );
}

async function loadPagesAround(documentId: string, page: number): Promise<string | null> {
  const pages = await fetchDocumentPages(documentId, page);
  if (pages.length === 0) return null;
  return pages.map((p) => `--- Page ${p.pageNumber} ---\n\n${p.text.replace(/\s+/g, ' ').trim()}`).join('\n\n');
}

export async function loadDocumentText(
  documentName: string,
  target: { documentId?: string; page?: number } = {},
): Promise<string | null> {
  try {
    const stored = await findDocument(documentName, target.documentId);
    if (stored?.local_path && ['txt', 'md'].includes(stored.file_type.toLowerCase())) {
      return await new File(stored.local_path).text();
    }
    const documentId = target.documentId ?? stored?.id;
    if (!documentId || target.page == null) return null;
    return await loadPagesAround(documentId, target.page);
  } catch {
    return null;
  }
}
