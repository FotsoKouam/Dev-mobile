import { Directory, File, Paths } from 'expo-file-system';
import { deleteDocumentPages, forgetOpenedDocument } from './document-pages';
import { documentDownloadRequest } from '../services/documents';
import type { UserDocument } from '../types/documents';

const ROOT = 'documents';

export function documentsDirectory(userKey: string): Directory {
  return new Directory(Paths.document, ROOT, userKey);
}

export function localFileName(doc: Pick<UserDocument, 'id' | 'versionId' | 'fileType'>): string {
  const safe = (s: string) => s.replace(/[^A-Za-z0-9-]/g, '');
  const ext = safe(doc.fileType).toLowerCase() || 'bin';
  return `${safe(doc.id)}-${safe(doc.versionId)}.${ext}`;
}

export class DocumentDownloadError extends Error {
  constructor(readonly reason: 'incomplete' | 'failed') {
    super(reason);
    this.name = 'DocumentDownloadError';
  }
}

export async function downloadDocumentFile(
  userKey: string,
  doc: UserDocument,
  onProgress?: (fraction: number) => void,
): Promise<string> {
  const dir = documentsDirectory(userKey);
  dir.create({ intermediates: true, idempotent: true });
  const finalFile = new File(dir, localFileName(doc));
  const partFile = new File(dir, `${localFileName(doc)}.part`);
  const { url, headers } = await documentDownloadRequest(doc.id);

  try {
    await File.downloadFileAsync(url, partFile, {
      headers,
      idempotent: true,
      onProgress: (p) => {
        if (onProgress && p.totalBytes > 0) onProgress(Math.min(1, p.bytesWritten / p.totalBytes));
      },
    });
    if (partFile.size !== doc.sizeBytes) throw new DocumentDownloadError('incomplete');
    if (finalFile.exists) finalFile.delete();
    await partFile.move(finalFile);
    return finalFile.uri;
  } catch (e) {
    if (partFile.exists) partFile.delete();
    throw e instanceof DocumentDownloadError ? e : new DocumentDownloadError('failed');
  }
}

export function deleteDocumentFile(localPath: string): void {
  deleteDocumentPages(localPath);
  try {
    const file = new File(localPath);
    if (file.exists) file.delete();
  } catch {
  }
}

export function deleteAllDocumentFiles(userKey: string): void {
  forgetOpenedDocument();
  try {
    const dir = documentsDirectory(userKey);
    if (dir.exists) dir.delete();
  } catch {
  }
}
