import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useFocusEffect } from 'expo-router';
import { useIsOnline } from '../../hooks/use-network-status';
import { useSessionExpired } from '../../hooks/use-session-expired';
import { listCachedConversations, upsertConversations } from '../../offline/cache';
import { currentDb } from '../../offline/db';
import { getOfflineVersion, LIST_PAGE_SIZE, notifyOfflineChange, subscribeOffline } from '../../offline/sync';
import { listConversations } from '../../services/conversations';
import { isUnauthorized, messageForError } from '../../services/error-messages';
import type { ConversationSummary } from '../../types/chat';

export interface UseConversationsResult {
  conversations: ConversationSummary[];
  loading: boolean;
  errorMessage: string | null;
  online: boolean;
  refresh: () => Promise<void>;
}

/**
 * Liste des conversations : affichée depuis le cache local (disponible hors ligne),
 * puis rafraîchie depuis GET /api/conversations à chaque affichage quand le réseau est là.
 */
export function useConversations(): UseConversationsResult {
  const online = useIsOnline();
  const onSessionExpired = useSessionExpired();
  const offlineVersion = useSyncExternalStore(subscribeOffline, getOfflineVersion, getOfflineVersion);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Lecture du cache (au montage et après chaque synchronisation).
  useEffect(() => {
    let active = true;
    void (async () => {
      const ctx = await currentDb();
      if (!ctx) return;
      const cached = await listCachedConversations(ctx.db);
      if (active) setConversations(cached);
    })();
    return () => {
      active = false;
    };
  }, [offlineVersion]);

  const refresh = useCallback(async () => {
    if (!online) return; // hors ligne : le cache reste affiché avec le bandeau
    setLoading(true);
    setErrorMessage(null);
    try {
      const { items } = await listConversations(1, LIST_PAGE_SIZE);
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
      setErrorMessage(messageForError(e));
    } finally {
      setLoading(false);
    }
  }, [online, onSessionExpired]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return { conversations, loading, errorMessage, online, refresh };
}
