import { useCallback, useState } from 'react';
import { useIsOnline } from '../../hooks/use-network-status';
import { useSessionExpired } from '../../hooks/use-session-expired';
import { getStrings } from '../../i18n';
import { isUnauthorized, messageForError } from '../../services/error-messages';
import { ApiError } from '../../services/http';
import { deleteConversationAndCache } from './folder-actions';

export function useDeleteConversation() {
  const online = useIsOnline();
  const onSessionExpired = useSessionExpired();
  const [error, setError] = useState<string | null>(null);

  const remove = useCallback(
    async (conversationId: string) => {
      const t = getStrings();
      if (!online) {
        setError(t.deleteOffline);
        return;
      }
      setError(null);
      try {
        await deleteConversationAndCache(conversationId);
      } catch (e) {
        if (isUnauthorized(e)) {
          await onSessionExpired();
          return;
        }
        setError(e instanceof ApiError && e.kind === 'notFound' ? t.conversationNotFound : messageForError(e));
      }
    },
    [online, onSessionExpired],
  );

  return { remove, error };
}
