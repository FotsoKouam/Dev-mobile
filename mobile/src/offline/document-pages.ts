import { File } from 'expo-file-system';
import { fetchAllDocumentPages } from '../services/document-pages';
import type { DocumentPageText } from '../types/document-pages';
import type { CachedDocument } from '../types/documents';

let lastOpened: { versionId: string; pages: DocumentPageText[] } | null = null;

const pagesFile = (localPath: string) => new File(`${localPath}.pages.json`);

async function readSavedPages(localPath?: string): Promise<DocumentPageText[] | null> {
  if (!localPath) return null;
  try {
    const file = pagesFile(localPath);
    return file.exists ? (JSON.parse(await file.text()) as DocumentPageText[]) : null;
  } catch {
    return null;
  }
}

function savePages(localPath: string, pages: DocumentPageText[]): void {
  try {
    pagesFile(localPath).write(JSON.stringify(pages));
  } catch {
  }
}

export async function loadDocumentPages(
  doc: Pick<CachedDocument, 'id' | 'versionId' | 'localPath'>,
): Promise<DocumentPageText[]> {
  if (lastOpened?.versionId === doc.versionId) return lastOpened.pages;
  const saved = await readSavedPages(doc.localPath);
  const pages = saved ?? (await fetchAllDocumentPages(doc.id).catch(() => []));
  if (pages.length === 0) return [];
  if (!saved && doc.localPath) savePages(doc.localPath, pages);
  lastOpened = { versionId: doc.versionId, pages };
  return pages;
}

export function forgetOpenedDocument(): void {
  lastOpened = null;
}

export function deleteDocumentPages(localPath: string): void {
  forgetOpenedDocument();
  try {
    const file = pagesFile(localPath);
    if (file.exists) file.delete();
  } catch {
  }
}
