import { useCallback, useEffect, useRef, useState } from 'react';
import { useIsOnline } from '../../hooks/use-network-status';
import { useSessionExpired } from '../../hooks/use-session-expired';
import { createConversation, getConversation, postMessage } from '../../services/conversations';
import { ApiError } from '../../services/http';
import { isUnauthorized, messageForError } from '../../services/error-messages';
import type { ChatMessage } from '../../types/chat';

const TITLE_MAX = 60;
let localSeq = 0;

export interface UseChatResult {
  conversationId?: string;
  title: string | null;
  messages: ChatMessage[];
  loading: boolean;
  sending: boolean;
  errorMessage: string | null;
  online: boolean;
  send: (question: string) => void;
  /** Renvoie une question restée « Non envoyé ». */
  retry: (messageId: string) => void;
}

/**
 * Chat d'une conversation (ou d'une nouvelle conversation si `initialId` est absent).
 * Hors ligne : la question est gardée « En attente de connexion » et n'est pas envoyée ;
 * elle part automatiquement au retour du réseau. Aucune question n'est journalisée.
 */
export function useChat(initialId?: string): UseChatResult {
  const online = useIsOnline();
  const onSessionExpired = useSessionExpired();
  const idRef = useRef<string | undefined>(initialId);
  const loadedRef = useRef(!initialId);
  const [conversationId, setConversationId] = useState(initialId);
  const [title, setTitle] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(!!initialId && online);
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleError = useCallback(
    async (error: unknown) => {
      if (isUnauthorized(error)) {
        await onSessionExpired();
        return;
      }
      setErrorMessage(messageForError(error));
    },
    [onSessionExpired],
  );

  // Chargement de l'historique (une seule fois, dès que le réseau est disponible).
  useEffect(() => {
    if (!initialId || loadedRef.current || !online) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    getConversation(initialId)
      .then((detail) => {
        if (!active) return;
        loadedRef.current = true;
        setTitle(detail.title);
        // Conserve les questions locales en attente saisies avant le chargement.
        setMessages((prev) => [...detail.messages, ...prev.filter((m) => m.status === 'pending')]);
      })
      .catch(async (e) => {
        if (active) await handleError(e);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialId, online, handleError]);

  const deliver = useCallback(
    async (local: ChatMessage) => {
      setSending(true);
      setErrorMessage(null);
      setMessages((prev) => prev.map((m) => (m.id === local.id ? { ...m, status: 'sending' } : m)));
      try {
        let id = idRef.current;
        if (!id) {
          let created;
          try {
            created = await createConversation(local.content.slice(0, TITLE_MAX));
          } catch (e) {
            // 404 sur la création = route absente du serveur (backend non à jour), pas une conversation perdue.
            throw e instanceof ApiError && e.kind === 'notFound' ? new ApiError('unavailable', 404) : e;
          }
          id = created.id;
          idRef.current = id;
          setConversationId(id);
          setTitle(created.title);
        }
        const { userMessage, assistantMessage } = await postMessage(id, local.content);
        setMessages((prev) => prev.flatMap((m) => (m.id === local.id ? [userMessage, assistantMessage] : [m])));
      } catch (e) {
        setMessages((prev) => prev.map((m) => (m.id === local.id ? { ...m, status: 'failed' } : m)));
        await handleError(e);
      } finally {
        setSending(false);
      }
    },
    [handleError],
  );

  const send = useCallback(
    (question: string) => {
      localSeq += 1;
      const local: ChatMessage = {
        id: `local-${localSeq}`,
        role: 'user',
        content: question,
        createdAt: new Date().toISOString(),
        references: [],
        status: online ? 'sending' : 'pending',
      };
      setMessages((prev) => [...prev, local]);
      if (online) void deliver(local);
    },
    [online, deliver],
  );

  const retry = useCallback(
    (messageId: string) => {
      const failed = messages.find((m) => m.id === messageId && m.status === 'failed');
      if (!failed || sending) return;
      if (online) void deliver(failed);
      else setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, status: 'pending' } : m)));
    },
    [messages, sending, online, deliver],
  );

  // Retour du réseau : envoie les questions en attente, une à la fois.
  useEffect(() => {
    if (!online || sending || loading) return;
    const next = messages.find((m) => m.status === 'pending');
    if (next) void deliver(next);
  }, [online, sending, loading, messages, deliver]);

  return { conversationId, title, messages, loading, sending, errorMessage, online, send, retry };
}
