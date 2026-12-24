import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useFocusEffect } from 'expo-router';
import { useIsOnline } from '../../hooks/use-network-status';
import { useSessionExpired } from '../../hooks/use-session-expired';
import { listCachedFolders, replaceFolders } from '../../offline/cache';
import { currentDb } from '../../offline/db';
import { getOfflineVersion, notifyOfflineChange, subscribeOffline } from '../../offline/sync';
import { listFolders } from '../../services/folders';
import { isUnauthorized, messageForError } from '../../services/error-messages';
import type { Folder } from '../../types/chat';

export interface UseFoldersResult {
  folders: Folder[];
  errorMessage: string | null;
  refresh: () => Promise<void>;
}

/**
 * Dossiers de l'utilisateur : affichés depuis le cache local (disponibles hors ligne),
 * puis rafraîchis depuis GET /api/folders à chaque affichage quand le réseau est là.
 */
export function useFolders(): UseFoldersResult {
  const online = useIsOnline();
  const onSessionExpired = useSessionExpired();
  const offlineVersion = useSyncExternalStore(subscribeOffline, getOfflineVersion, getOfflineVersion);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      const ctx = await currentDb();
      if (!ctx) return;
      const cached = await listCachedFolders(ctx.db);
      if (active) setFolders(cached);
    })();
    return () => {
      active = false;
    };
  }, [offlineVersion]);

  const refresh = useCallback(async () => {
    if (!online) return;
    setErrorMessage(null);
    try {
      const items = await listFolders();
      const ctx = await currentDb();
      if (ctx) {
        await replaceFolders(ctx.db, items);
        notifyOfflineChange();
      } else {
        setFolders(items);
      }
    } catch (e) {
      if (isUnauthorized(e)) {
        await onSessionExpired();
        return;
      }
      setErrorMessage(messageForError(e));
    }
  }, [online, onSessionExpired]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return { folders, errorMessage, refresh };
}
