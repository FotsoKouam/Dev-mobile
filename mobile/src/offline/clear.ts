import { currentUserKey, deleteUserDb } from './db';
import { clearDocumentFilesFor } from './documents-sync';
import { resetOfflineEngine } from './sync';

export async function clearOfflineDataForCurrentUser(): Promise<void> {
  const userKey = await currentUserKey();
  if (userKey) {
    clearDocumentFilesFor(userKey);
    await deleteUserDb(userKey);
  }
  resetOfflineEngine();
}
