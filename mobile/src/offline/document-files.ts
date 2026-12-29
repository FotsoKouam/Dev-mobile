import { Directory, File, Paths } from 'expo-file-system';
import { demoDocumentContent } from '../services/demo-backend';
import { documentDownloadRequest } from '../services/documents';
import type { UserDocument } from '../types/documents';

/**
 * Fichiers des documents enregistrés sur le téléphone.
 * Un dossier par utilisateur (même clé que sa base SQLite) : un autre compte ne voit pas ces fichiers,
 * et la déconnexion supprime tout le dossier.
 */
const ROOT = 'documents';

export function documentsDirectory(userKey: string): Directory {
  return new Directory(Paths.document, ROOT, userKey);
}

/** Nom de fichier sûr : l'identifiant du document et sa version, jamais le nom d'origine. */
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

/**
 * Télécharge la version courante d'un document. Le fichier est d'abord écrit sous un nom
 * provisoire puis renommé : une coupure réseau ne laisse jamais un fichier incomplet
 * qui passerait pour un document disponible.
 * Renvoie l'adresse locale du fichier.
 */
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
    if (__DEV__ && url === 'demo://download') {
      // Mode démo : le fichier est fabriqué sur place (aucun serveur).
      partFile.create({ overwrite: true });
      partFile.write(demoDocumentContent(doc.id));
      // Pas de contrôle de taille ici : il n'a de sens que pour un vrai téléchargement.
      if (finalFile.exists) finalFile.delete();
      partFile.move(finalFile);
      return finalFile.uri;
    } else {
      await File.downloadFileAsync(url, partFile, {
        headers,
        idempotent: true,
        onProgress: (p) => {
          if (onProgress && p.totalBytes > 0) onProgress(Math.min(1, p.bytesWritten / p.totalBytes));
        },
      });
    }
    if (partFile.size !== doc.sizeBytes) throw new DocumentDownloadError('incomplete');
    if (finalFile.exists) finalFile.delete();
    partFile.move(finalFile);
    return finalFile.uri;
  } catch (e) {
    if (partFile.exists) partFile.delete();
    throw e instanceof DocumentDownloadError ? e : new DocumentDownloadError('failed');
  }
}

/** Supprime un fichier local (sans erreur s'il n'existe déjà plus). */
export function deleteDocumentFile(localPath: string): void {
  try {
    const file = new File(localPath);
    if (file.exists) file.delete();
  } catch {
    // Fichier déjà absent ou inaccessible : rien à supprimer.
  }
}

/** Déconnexion : efface tous les documents enregistrés pour cet utilisateur. */
export function deleteAllDocumentFiles(userKey: string): void {
  try {
    const dir = documentsDirectory(userKey);
    if (dir.exists) dir.delete();
  } catch {
    // Dossier déjà absent.
  }
}
