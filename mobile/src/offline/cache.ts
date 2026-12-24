import type { ChatMessage, ConversationDetail, ConversationSummary, Reference } from '../types/chat';
import type { Db } from './db';

/** Longueur maximale d'un extrait stocké (le backend tronque déjà à 500 caractères). */
export const EXCERPT_MAX = 500;

interface ConversationRow {
  id: string;
  title: string;
  updated_at: string;
}

interface MessageRow {
  id: string;
  role: ChatMessage['role'];
  content: string;
  created_at: string;
}

interface RefRow {
  message_id: string;
  ref_id: string;
  document_name: string;
  location: string | null;
  page: number | null;
  excerpt: string | null;
}

const toSummary = (r: ConversationRow): ConversationSummary => ({ id: r.id, title: r.title, updatedAt: r.updated_at });

export async function upsertConversations(db: Db, items: ConversationSummary[]): Promise<void> {
  if (items.length === 0) return;
  await db.withTransactionAsync(async () => {
    for (const c of items) {
      await db.runAsync(
        `INSERT INTO conversations (id, title, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET title = excluded.title, updated_at = excluded.updated_at`,
        [c.id, c.title, c.updatedAt],
      );
    }
  });
}

/** Conversations connues localement, les plus récentes d'abord. */
export async function listCachedConversations(db: Db): Promise<ConversationSummary[]> {
  const rows = await db.getAllAsync<ConversationRow>(
    "SELECT id, title, updated_at FROM conversations WHERE title <> '' ORDER BY updated_at DESC",
  );
  return rows.map(toSummary);
}

async function insertMessages(db: Db, conversationId: string, messages: ChatMessage[], startAt: number) {
  for (const [i, m] of messages.entries()) {
    await db.runAsync('DELETE FROM message_refs WHERE message_id = ?', [m.id]);
    await db.runAsync(
      `INSERT OR REPLACE INTO messages (id, conversation_id, role, content, created_at, position)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [m.id, conversationId, m.role, m.content, m.createdAt, startAt + i],
    );
    for (const [j, r] of m.references.entries()) {
      await db.runAsync(
        `INSERT INTO message_refs (message_id, position, ref_id, document_name, location, page, excerpt)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [m.id, j, r.id, r.documentName, r.location ?? null, r.page ?? null, r.excerpt?.slice(0, EXCERPT_MAX) ?? null],
      );
    }
  }
}

/** Remplace l'historique local d'une conversation par celui du serveur. */
export async function saveConversationDetail(db: Db, detail: ConversationDetail): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO conversations (id, title, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET title = excluded.title, updated_at = excluded.updated_at`,
      [detail.id, detail.title, detail.updatedAt],
    );
    await db.runAsync(
      'DELETE FROM message_refs WHERE message_id IN (SELECT id FROM messages WHERE conversation_id = ?)',
      [detail.id],
    );
    await db.runAsync('DELETE FROM messages WHERE conversation_id = ?', [detail.id]);
    await insertMessages(db, detail.id, detail.messages, 0);
  });
}

/** Ajoute un échange (question + réponse) confirmé par le serveur à la fin de l'historique. */
export async function appendMessages(db: Db, conversationId: string, messages: ChatMessage[]): Promise<void> {
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<{ next: number | null }>(
      'SELECT MAX(position) + 1 AS next FROM messages WHERE conversation_id = ?',
      [conversationId],
    );
    await insertMessages(db, conversationId, messages, row?.next ?? 0);
    const last = messages[messages.length - 1];
    if (last) {
      await db.runAsync('UPDATE conversations SET updated_at = ? WHERE id = ?', [last.createdAt, conversationId]);
    }
  });
}

/** Historique local d'une conversation (null si elle n'a jamais été synchronisée). */
export async function getCachedConversation(db: Db, id: string): Promise<ConversationDetail | null> {
  const conv = await db.getFirstAsync<ConversationRow>('SELECT id, title, updated_at FROM conversations WHERE id = ?', [
    id,
  ]);
  const rows = await db.getAllAsync<MessageRow>(
    'SELECT id, role, content, created_at FROM messages WHERE conversation_id = ? ORDER BY position',
    [id],
  );
  if (!conv && rows.length === 0) return null;
  const refs = await db.getAllAsync<RefRow>(
    `SELECT r.message_id, r.ref_id, r.document_name, r.location, r.page, r.excerpt
     FROM message_refs r JOIN messages m ON m.id = r.message_id
     WHERE m.conversation_id = ? ORDER BY r.message_id, r.position`,
    [id],
  );
  const refsByMessage = new Map<string, Reference[]>();
  for (const r of refs) {
    const list = refsByMessage.get(r.message_id) ?? [];
    list.push({
      id: r.ref_id,
      documentName: r.document_name,
      location: r.location ?? undefined,
      page: r.page ?? undefined,
      excerpt: r.excerpt ?? undefined,
    });
    refsByMessage.set(r.message_id, list);
  }
  return {
    id,
    title: conv?.title ?? '',
    updatedAt: conv?.updated_at ?? '',
    messages: rows.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      createdAt: m.created_at,
      references: refsByMessage.get(m.id) ?? [],
      status: 'sent',
    })),
  };
}

/** Note l'ouverture d'une conversation : elle fera partie des historiques resynchronisés. */
export async function markOpened(db: Db, id: string, at = Date.now()): Promise<void> {
  await db.runAsync(
    `INSERT INTO conversations (id, title, updated_at, opened_at) VALUES (?, '', '', ?)
     ON CONFLICT(id) DO UPDATE SET opened_at = excluded.opened_at`,
    [id, at],
  );
}

export async function recentlyOpenedIds(db: Db, limit: number): Promise<string[]> {
  const rows = await db.getAllAsync<{ id: string }>(
    'SELECT id FROM conversations WHERE opened_at IS NOT NULL ORDER BY opened_at DESC LIMIT ?',
    [limit],
  );
  return rows.map((r) => r.id);
}

/** Conversation supprimée côté serveur (404) : on l'oublie localement. */
export async function forgetConversation(db: Db, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'DELETE FROM message_refs WHERE message_id IN (SELECT id FROM messages WHERE conversation_id = ?)',
      [id],
    );
    await db.runAsync('DELETE FROM messages WHERE conversation_id = ?', [id]);
    await db.runAsync('DELETE FROM conversations WHERE id = ?', [id]);
  });
}
