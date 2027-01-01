import * as Sharing from 'expo-sharing';
import { File } from 'expo-file-system';
import type { CachedDocument } from '../types/documents';

const MIME: Record<string, string> = {
  pdf: 'application/pdf',
  txt: 'text/plain',
  md: 'text/markdown',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

const TEXT_TYPES = ['txt', 'md'];

export type OpenResult = { kind: 'external' } | { kind: 'text'; text: string };

export async function openDocumentFile(doc: Pick<CachedDocument, 'localPath' | 'fileType'>): Promise<OpenResult> {
  if (!doc.localPath) throw new Error('not-downloaded');
  const type = doc.fileType.toLowerCase();
  if (TEXT_TYPES.includes(type)) return { kind: 'text', text: await new File(doc.localPath).text() };
  if (!(await Sharing.isAvailableAsync())) throw new Error('no-viewer');
  await Sharing.shareAsync(doc.localPath, { mimeType: MIME[type] ?? 'application/octet-stream' });
  return { kind: 'external' };
}
