import { currentUserKey, deleteUserDb } from './db';
import { clearDocumentFilesFor } from './documents-sync';
import { resetOfflineEngine } from './sync';

/** Déconnexion : supprime le cache, la file d'attente et les documents enregistrés de l'utilisateur connecté. */
export async function clearOfflineDataForCurrentUser(): Promise<void> {
  const userKey = await currentUserKey();
  if (userKey) {
    clearDocumentFilesFor(userKey);
    await deleteUserDb(userKey);
  }
  resetOfflineEngine();
}
