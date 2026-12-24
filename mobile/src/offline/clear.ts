import { currentUserKey, deleteUserDb } from './db';
import { resetOfflineEngine } from './sync';

/** Déconnexion : supprime le cache et la file d'attente de l'utilisateur connecté. */
export async function clearOfflineDataForCurrentUser(): Promise<void> {
  const userKey = await currentUserKey();
  if (userKey) await deleteUserDb(userKey);
  resetOfflineEngine();
}
