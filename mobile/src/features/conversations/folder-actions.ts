import { addFolder, forgetConversation, setConversationFolder } from '../../offline/cache';
import { currentDb } from '../../offline/db';
import { notifyOfflineChange } from '../../offline/sync';
import { archiveConversation, moveConversation } from '../../services/conversations';
import { createFolder } from '../../services/folders';
import type { Folder } from '../../types/chat';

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

export async function moveConversationAndCache(conversationId: string, folderId: string | null): Promise<void> {
  await moveConversation(conversationId, folderId);
  const ctx = await currentDb();
  if (ctx) await setConversationFolder(ctx.db, conversationId, folderId);
  notifyOfflineChange();
}

export async function deleteConversationAndCache(conversationId: string): Promise<void> {
  await archiveConversation(conversationId);
  const ctx = await currentDb();
  if (ctx) await forgetConversation(ctx.db, conversationId);
  notifyOfflineChange();
}
