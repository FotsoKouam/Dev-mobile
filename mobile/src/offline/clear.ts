import { currentUserKey, deleteUserDb } from './db';
import { clearDocumentFilesFor } from './documents-sync';
import { deleteAllInterventionPhotos } from './intervention-photos';
import { resetOfflineEngine } from './sync';

export async function clearOfflineDataForCurrentUser(): Promise<void> {
  const userKey = await currentUserKey();
  if (userKey) {
    clearDocumentFilesFor(userKey);
    deleteAllInterventionPhotos(userKey);
    await deleteUserDb(userKey);
  }
  resetOfflineEngine();
}
