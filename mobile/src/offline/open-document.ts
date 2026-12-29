import * as Sharing from 'expo-sharing';
import { File } from 'expo-file-system';
import { getAccessToken } from '../services/session';
import { isDemoToken } from '../services/demo-backend';
import type { CachedDocument } from '../types/documents';

const MIME: Record<string, string> = {
  pdf: 'application/pdf',
  txt: 'text/plain',
  md: 'text/markdown',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

export type OpenResult = { kind: 'external' } | { kind: 'text'; text: string };

/**
 * Consulte un document déjà téléchargé (sans réseau) : le fichier local est confié à l'application
 * de lecture du téléphone. En mode démo, le faux fichier est du texte : il est renvoyé pour être affiché.
 * Lève une erreur si aucune application ne peut l'ouvrir.
 */
export async function openDocumentFile(doc: Pick<CachedDocument, 'localPath' | 'fileType'>): Promise<OpenResult> {
  if (!doc.localPath) throw new Error('not-downloaded');
  if (isDemoToken(await getAccessToken())) {
    return { kind: 'text', text: await new File(doc.localPath).text() };
  }
  if (!(await Sharing.isAvailableAsync())) throw new Error('no-viewer');
  await Sharing.shareAsync(doc.localPath, { mimeType: MIME[doc.fileType.toLowerCase()] ?? 'application/octet-stream' });
  return { kind: 'external' };
}
