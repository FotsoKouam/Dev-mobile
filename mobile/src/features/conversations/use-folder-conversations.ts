import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useFocusEffect } from 'expo-router';
import { useIsOnline } from '../../hooks/use-network-status';
import { useSessionExpired } from '../../hooks/use-session-expired';
import { forgetFolder, listCachedConversations, listCachedFolders, upsertConversations } from '../../offline/cache';
import { currentDb } from '../../offline/db';
import { getOfflineVersion, LIST_PAGE_SIZE, notifyOfflineChange, subscribeOffline } from '../../offline/sync';
import { listConversations } from '../../services/conversations';
import { isUnauthorized, messageForError } from '../../services/error-messages';
import { ApiError } from '../../services/http';
import { getStrings } from '../../i18n';
import type { ConversationSummary, Folder } from '../../types/chat';

export interface UseFolderConversationsResult {
  folder: Folder | null;
  conversations: ConversationSummary[];
  loading: boolean;
  errorMessage: string | null;
  online: boolean;
}

/**
 * Conversations d'un dossier : lues dans le cache (hors ligne), rafraîchies en ligne via
 * GET /api/conversations?folderId=. Un 404 (dossier supprimé ou d'un autre utilisateur)
 * retire le dossier du cache et affiche « Dossier introuvable ».
 */
export function useFolderConversations(folderId: string): UseFolderConversationsResult {
  const online = useIsOnline();
  const onSessionExpired = useSessionExpired();
  const offlineVersion = useSyncExternalStore(subscribeOffline, getOfflineVersion, getOfflineVersion);
  const [folder, setFolder] = useState<Folder | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      const ctx = await currentDb();
      if (!ctx) return;
      const [folders, items] = await Promise.all([
        listCachedFolders(ctx.db),
        listCachedConversations(ctx.db, folderId),
      ]);
      if (!active) return;
      setFolder(folders.find((f) => f.id === folderId) ?? null);
      setConversations(items);
    })();
    return () => {
      active = false;
    };
  }, [offlineVersion, folderId]);

  const refresh = useCallback(async () => {
    if (!online) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const { items } = await listConversations(1, LIST_PAGE_SIZE, folderId);
      const ctx = await currentDb();
      if (ctx) {
        await upsertConversations(ctx.db, items);
        notifyOfflineChange();
      } else {
        setConversations(items);
      }
    } catch (e) {
      if (isUnauthorized(e)) {
        await onSessionExpired();
        return;
      }
      if (e instanceof ApiError && e.kind === 'notFound') {
        const ctx = await currentDb();
        if (ctx) await forgetFolder(ctx.db, folderId);
        notifyOfflineChange();
        setErrorMessage(getStrings().folderNotFound);
        return;
      }
      setErrorMessage(messageForError(e));
    } finally {
      setLoading(false);
    }
  }, [online, onSessionExpired, folderId]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return { folder, conversations, loading, errorMessage, online };
}
