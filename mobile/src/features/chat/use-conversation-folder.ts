import { useEffect, useState, useSyncExternalStore } from 'react';
import { currentDb } from '../../offline/db';
import { getOfflineVersion, subscribeOffline } from '../../offline/sync';

/** Dossier actuel d'une conversation (cache local), relu à chaque changement hors ligne/déplacement. */
export function useConversationFolder(conversationId?: string): string | null {
  const version = useSyncExternalStore(subscribeOffline, getOfflineVersion, getOfflineVersion);
  const [folderId, setFolderId] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void (async () => {
      const ctx = await currentDb();
      if (!ctx || !conversationId) {
        if (active) setFolderId(null);
        return;
      }
      const row = await ctx.db.getFirstAsync<{ folder_id: string | null }>(
        'SELECT folder_id FROM conversations WHERE id = ?',
        [conversationId],
      );
      if (active) setFolderId(row?.folder_id ?? null);
    })();
    return () => {
      active = false;
    };
  }, [conversationId, version]);
  return folderId;
}
