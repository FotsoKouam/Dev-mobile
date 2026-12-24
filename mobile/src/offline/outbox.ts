import { inTransaction, type Db } from './db';

/**
 * File d'attente persistante des questions à envoyer.
 * pending : en attente d'envoi (hors ligne ou pas encore traitée) ; failed : refusée, à renvoyer à la main.
 */
export type OutboxStatus = 'pending' | 'failed';

export interface OutboxItem {
  localId: string;
  /** Id serveur de la conversation, ou clé locale « local:… » d'une conversation pas encore créée. */
  conversationKey: string;
  question: string;
  createdAt: string;
  status: OutboxStatus;
}

interface OutboxRow {
  local_id: string;
  conversation_key: string;
  question: string;
  created_at: string;
  status: OutboxStatus;
}

const LOCAL_PREFIX = 'local:';

function randomId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function newLocalConversationKey(): string {
  return LOCAL_PREFIX + randomId();
}

export function isLocalConversationKey(key: string): boolean {
  return key.startsWith(LOCAL_PREFIX);
}

const toItem = (r: OutboxRow): OutboxItem => ({
  localId: r.local_id,
  conversationKey: r.conversation_key,
  question: r.question,
  createdAt: r.created_at,
  status: r.status,
});

export async function enqueue(db: Db, conversationKey: string, question: string): Promise<OutboxItem> {
  const item: OutboxItem = {
    localId: `q-${randomId()}`,
    conversationKey,
    question,
    createdAt: new Date().toISOString(),
    status: 'pending',
  };
  const row = await db.getFirstAsync<{ next: number | null }>('SELECT MAX(seq) + 1 AS next FROM outbox');
  await db.runAsync(
    'INSERT INTO outbox (local_id, seq, conversation_key, question, created_at, status) VALUES (?, ?, ?, ?, ?, ?)',
    [item.localId, row?.next ?? 1, item.conversationKey, item.question, item.createdAt, item.status],
  );
  return item;
}

/** Questions en file, dans l'ordre de saisie (toutes ou celles d'une conversation). */
export async function listOutbox(db: Db, conversationKeys?: string[]): Promise<OutboxItem[]> {
  if (conversationKeys && conversationKeys.length === 0) return [];
  const rows = conversationKeys
    ? await db.getAllAsync<OutboxRow>(
        `SELECT local_id, conversation_key, question, created_at, status FROM outbox
         WHERE conversation_key IN (${conversationKeys.map(() => '?').join(', ')}) ORDER BY seq`,
        conversationKeys,
      )
    : await db.getAllAsync<OutboxRow>(
        'SELECT local_id, conversation_key, question, created_at, status FROM outbox ORDER BY seq',
      );
  return rows.map(toItem);
}

export async function setOutboxStatus(db: Db, localId: string, status: OutboxStatus): Promise<void> {
  await db.runAsync('UPDATE outbox SET status = ? WHERE local_id = ?', [status, localId]);
}

export async function removeFromOutbox(db: Db, localId: string): Promise<void> {
  await db.runAsync('DELETE FROM outbox WHERE local_id = ?', [localId]);
}

/** La conversation locale a été créée sur le serveur : les questions suivantes y sont rattachées. */
export async function resolveLocalConversation(db: Db, localKey: string, serverId: string): Promise<void> {
  await inTransaction(db, async () => {
    await db.runAsync('INSERT OR REPLACE INTO local_conversations (local_key, server_id) VALUES (?, ?)', [
      localKey,
      serverId,
    ]);
    await db.runAsync('UPDATE outbox SET conversation_key = ? WHERE conversation_key = ?', [serverId, localKey]);
  });
}

export async function serverIdForLocalKey(db: Db, localKey: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ server_id: string }>(
    'SELECT server_id FROM local_conversations WHERE local_key = ?',
    [localKey],
  );
  return row?.server_id ?? null;
}

/** Conversation pas encore créée, ouverte depuis un dossier : elle y sera rangée à sa création. */
export async function setLocalConversationFolder(db: Db, localKey: string, folderId: string): Promise<void> {
  await db.runAsync('INSERT OR REPLACE INTO local_conversation_folders (local_key, folder_id) VALUES (?, ?)', [
    localKey,
    folderId,
  ]);
}

export async function folderForLocalKey(db: Db, localKey: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ folder_id: string }>(
    'SELECT folder_id FROM local_conversation_folders WHERE local_key = ?',
    [localKey],
  );
  return row?.folder_id ?? null;
}
