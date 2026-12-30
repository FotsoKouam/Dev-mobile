import { addFolder, forgetConversation, setConversationFolder } from '../../offline/cache';
import { currentDb } from '../../offline/db';
import { notifyOfflineChange } from '../../offline/sync';
import { archiveConversation, moveConversation } from '../../services/conversations';
import { createFolder } from '../../services/folders';
import type { Folder } from '../../types/chat';

/**
 * Actions sur les dossiers. Elles ont besoin du réseau (le serveur attribue l'id du dossier
 * et vérifie qu'il appartient à l'utilisateur) ; le cache local n'est mis à jour qu'après
 * confirmation. Les erreurs (ApiError) remontent à l'écran.
 */

/** POST /api/folders, puis ajout au cache. */
export async function createFolderAndCache(input: {
  name: string;
  description?: string;
  color: string;
}): Promise<Folder> {
  const folder = await createFolder(input);
  const ctx = await currentDb();
  if (ctx) await addFolder(ctx.db, folder);
  notifyOfflineChange();
  return folder;
}

/** PATCH /api/conversations/:id { folderId } (null = « Sans dossier »), puis mise à jour du cache. */
export async function moveConversationAndCache(conversationId: string, folderId: string | null): Promise<void> {
  await moveConversation(conversationId, folderId);
  const ctx = await currentDb();
  if (ctx) await setConversationFolder(ctx.db, conversationId, folderId);
  notifyOfflineChange();
}

/** Suppression : archivage côté serveur, puis oubli de la conversation dans le cache du téléphone. */
export async function deleteConversationAndCache(conversationId: string): Promise<void> {
  await archiveConversation(conversationId);
  const ctx = await currentDb();
  if (ctx) await forgetConversation(ctx.db, conversationId);
  notifyOfflineChange();
}
