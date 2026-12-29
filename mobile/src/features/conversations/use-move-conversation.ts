import { useCallback, useState } from 'react';
import { useIsOnline } from '../../hooks/use-network-status';
import { useSessionExpired } from '../../hooks/use-session-expired';
import { getStrings } from '../../i18n';
import { isUnauthorized, messageForError } from '../../services/error-messages';
import { ApiError } from '../../services/http';
import { moveConversationAndCache } from './folder-actions';

/** Déplacement d'une conversation (réseau requis) et message d'erreur à afficher. */
export function useMoveConversation() {
  const online = useIsOnline();
  const onSessionExpired = useSessionExpired();
  const [error, setError] = useState<string | null>(null);

  const move = useCallback(
    async (conversationId: string, folderId: string | null): Promise<boolean> => {
      const t = getStrings();
      if (!online) {
        setError(t.moveOffline);
        return false;
      }
      setError(null);
      try {
        await moveConversationAndCache(conversationId, folderId);
        return true;
      } catch (e) {
        if (isUnauthorized(e)) {
          await onSessionExpired();
          return false;
        }
        // 404 : dossier supprimé ou appartenant à un autre utilisateur (ou conversation disparue).
        if (e instanceof ApiError && e.kind === 'notFound') {
          setError(folderId ? t.folderNotFound : t.conversationNotFound);
          return false;
        }
        setError(messageForError(e));
        return false;
      }
    },
    [online, onSessionExpired],
  );

  return { move, error };
}
