import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useIsOnline } from '../../hooks/use-network-status';
import { useSessionExpired } from '../../hooks/use-session-expired';
import { getCachedConversation, markOpened } from '../../offline/cache';
import { currentDb } from '../../offline/db';
import {
  enqueue,
  listOutbox,
  newLocalConversationKey,
  serverIdForLocalKey,
  setLocalConversationFolder,
  setOutboxStatus,
  type OutboxItem,
} from '../../offline/outbox';
import {
  clearConversationError,
  flushOutbox,
  getConversationError,
  getOfflineVersion,
  getSendingItem,
  notifyOfflineChange,
  registerSessionExpiredHandler,
  subscribeOffline,
  syncConversation,
} from '../../offline/sync';
import { messageForError } from '../../services/error-messages';
import { ApiError } from '../../services/http';
import type { ChatMessage } from '../../types/chat';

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

function toLocalMessage(item: OutboxItem, sendingId?: string): ChatMessage {
  // Tant qu'elle n'est pas en cours d'envoi, une question en file est « En attente de connexion ».
  const status: ChatMessage['status'] =
    item.localId === sendingId ? 'sending' : item.status === 'failed' ? 'failed' : 'pending';
  return { id: item.localId, role: 'user', content: item.question, createdAt: item.createdAt, references: [], status };
}

/**
 * Chat d'une conversation (ou d'une nouvelle conversation si `initialId` est absent ;
 * avec `folderId`, la nouvelle conversation est rangée dans ce dossier à sa création).
 * L'historique vient du cache local (disponible hors ligne) et est rafraîchi en ligne.
 * Chaque question passe par la file d'attente persistante : hors ligne elle reste
 * « En attente de connexion », y compris après un redémarrage, et part au retour du réseau.
 * Aucune question n'est journalisée.
 */
export function useChat(initialId?: string, folderId?: string): UseChatResult {
  const online = useIsOnline();
  const onSessionExpired = useSessionExpired();
  const offlineVersion = useSyncExternalStore(subscribeOffline, getOfflineVersion, getOfflineVersion);
  // Clé locale d'une nouvelle conversation, tant que le serveur ne l'a pas créée.
  const [localKey] = useState(() => (initialId ? undefined : newLocalConversationKey()));
  const [conversationId, setConversationId] = useState(initialId);
  const [title, setTitle] = useState<string | null>(null);
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [queued, setQueued] = useState<OutboxItem[]>([]);
  const [loading, setLoading] = useState(!!initialId);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Lecture locale : historique en cache + questions en file pour cette conversation.
  useEffect(() => {
    let active = true;
    void (async () => {
      const ctx = await currentDb();
      if (!ctx) return;
      let id = conversationId;
      if (!id && localKey) id = (await serverIdForLocalKey(ctx.db, localKey)) ?? undefined;
      const [detail, items] = await Promise.all([
        id ? getCachedConversation(ctx.db, id) : Promise.resolve(null),
        listOutbox(ctx.db, [id, localKey].filter((k): k is string => !!k)),
      ]);
      if (!active) return;
      if (id && id !== conversationId) setConversationId(id);
      if (detail) {
        setHistory(detail.messages);
        if (detail.title) setTitle(detail.title);
      }
      setQueued(items);
      if (detail?.messages.length) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [offlineVersion, conversationId, localKey]);

  // Conversation existante : marquée comme ouverte, puis historique rafraîchi si le réseau est là.
  useEffect(() => {
    if (!initialId) return;
    let active = true;
    void (async () => {
      const ctx = await currentDb();
      if (ctx) await markOpened(ctx.db, initialId);
      if (!online || !ctx) {
        if (active) setLoading(false);
        return;
      }
      try {
        await syncConversation(ctx.db, initialId);
      } catch (e) {
        // Réseau perdu : l'historique en cache reste affiché sans message d'erreur.
        if (active && !(e instanceof ApiError && e.kind === 'network')) setLoadError(messageForError(e));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [initialId, online]);

  // 401 pendant un chargement ou un envoi : retour à la connexion, la file reste enregistrée.
  useEffect(() => registerSessionExpiredHandler(onSessionExpired), [onSessionExpired]);

  const send = useCallback(
    (question: string) => {
      void (async () => {
        const ctx = await currentDb();
        const key = conversationId ?? localKey;
        if (!ctx || !key) return;
        clearConversationError(conversationId, localKey);
        setLoadError(null);
        if (!conversationId && localKey && folderId) await setLocalConversationFolder(ctx.db, localKey, folderId);
        await enqueue(ctx.db, key, question);
        notifyOfflineChange();
        if (online) await flushOutbox();
      })();
    },
    [conversationId, localKey, folderId, online],
  );

  const retry = useCallback(
    (messageId: string) => {
      void (async () => {
        const ctx = await currentDb();
        if (!ctx) return;
        clearConversationError(conversationId, localKey);
        await setOutboxStatus(ctx.db, messageId, 'pending');
        notifyOfflineChange();
        if (online) await flushOutbox();
      })();
    },
    [conversationId, localKey, online],
  );

  const sendingItem = getSendingItem();
  const keys = [conversationId, localKey];
  const sendingHere = !!sendingItem && keys.includes(sendingItem.conversationKey);
  const historyIds = new Set(history.map((m) => m.id));
  const messages = [
    ...history,
    ...queued.filter((q) => !historyIds.has(q.localId)).map((q) => toLocalMessage(q, sendingItem?.localId)),
  ];

  return {
    conversationId,
    title,
    messages,
    loading,
    sending: sendingHere,
    errorMessage: getConversationError(conversationId, localKey) ?? loadError,
    online,
    send,
    retry,
  };
}
