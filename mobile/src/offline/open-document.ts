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

/**
 * Consulte un document déjà téléchargé (sans réseau). Un document texte (.txt, .md) est renvoyé pour
 * être affiché dans l'application ; les autres (PDF, Word…) sont confiés à l'application de lecture
 * du téléphone. Lève une erreur si aucune application ne peut l'ouvrir.
 */
export async function openDocumentFile(doc: Pick<CachedDocument, 'localPath' | 'fileType'>): Promise<OpenResult> {
  if (!doc.localPath) throw new Error('not-downloaded');
  const type = doc.fileType.toLowerCase();
  if (TEXT_TYPES.includes(type)) return { kind: 'text', text: await new File(doc.localPath).text() };
  if (!(await Sharing.isAvailableAsync())) throw new Error('no-viewer');
  await Sharing.shareAsync(doc.localPath, { mimeType: MIME[type] ?? 'application/octet-stream' });
  return { kind: 'external' };
}
