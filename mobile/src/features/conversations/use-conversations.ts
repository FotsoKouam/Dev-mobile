import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useIsOnline } from '../../hooks/use-network-status';
import { useSessionExpired } from '../../hooks/use-session-expired';
import { listConversations } from '../../services/conversations';
import { isUnauthorized, messageForError } from '../../services/error-messages';
import type { ConversationSummary } from '../../types/chat';

const PAGE_SIZE = 50;

export interface UseConversationsResult {
  conversations: ConversationSummary[];
  loading: boolean;
  errorMessage: string | null;
  online: boolean;
  refresh: () => Promise<void>;
}

/** Liste des conversations (GET /api/conversations), rechargée à chaque affichage de l'écran. */
export function useConversations(): UseConversationsResult {
  const online = useIsOnline();
  const onSessionExpired = useSessionExpired();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!online) return; // hors ligne : pas d'appel, le bandeau est affiché
    setLoading(true);
    setErrorMessage(null);
    try {
      const { items } = await listConversations(1, PAGE_SIZE);
      setConversations(items);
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
