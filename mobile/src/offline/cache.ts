import type { ChatMessage, ConversationDetail, ConversationSummary, Folder, Reference } from '../types/chat';
import { inTransaction, type Db } from './db';

/** Longueur maximale d'un extrait stocké (le backend tronque déjà à 500 caractères). */
export const EXCERPT_MAX = 500;

interface ConversationRow {
  id: string;
  title: string;
  updated_at: string;
  folder_id: string | null;
}

interface FolderRow {
  id: string;
  name: string;
  description: string | null;
  color: string;
  conversation_count: number;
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

const toSummary = (r: ConversationRow): ConversationSummary => {
  const summary: ConversationSummary = { id: r.id, title: r.title, updatedAt: r.updated_at };
  if (r.folder_id) summary.folderId = r.folder_id;
  return summary;
};

const UPSERT_CONVERSATION = `INSERT INTO conversations (id, title, updated_at, folder_id) VALUES (?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET title = excluded.title, updated_at = excluded.updated_at, folder_id = excluded.folder_id`;

/** Le serveur fait foi : titre, date et dossier sont remplacés. */
export async function upsertConversations(db: Db, items: ConversationSummary[]): Promise<void> {
  if (items.length === 0) return;
  await inTransaction(db, async () => {
    for (const c of items) {
      await db.runAsync(UPSERT_CONVERSATION, [c.id, c.title, c.updatedAt, c.folderId ?? null]);
    }
  });
}

/** Conversations connues localement, les plus récentes d'abord (toutes, ou celles d'un dossier). */
export async function listCachedConversations(db: Db, folderId?: string): Promise<ConversationSummary[]> {
  const rows = folderId
    ? await db.getAllAsync<ConversationRow>(
        "SELECT id, title, updated_at, folder_id FROM conversations WHERE title <> '' AND folder_id = ? ORDER BY updated_at DESC",
        [folderId],
      )
    : await db.getAllAsync<ConversationRow>(
        "SELECT id, title, updated_at, folder_id FROM conversations WHERE title <> '' ORDER BY updated_at DESC",
      );
  return rows.map(toSummary);
}

/** Conversation déplacée (confirmé par le serveur) : dossier et compteurs mis à jour localement. */
export async function setConversationFolder(db: Db, id: string, folderId: string | null): Promise<void> {
  await inTransaction(db, async () => {
    const row = await db.getFirstAsync<{ folder_id: string | null }>(
      'SELECT folder_id FROM conversations WHERE id = ?',
      [id],
    );
    const previous = row?.folder_id ?? null;
    if (previous === folderId) return;
    await db.runAsync('UPDATE conversations SET folder_id = ? WHERE id = ?', [folderId, id]);
    if (previous) {
      await db.runAsync(
        'UPDATE folders SET conversation_count = MAX(conversation_count - 1, 0) WHERE id = ?',
        [previous],
      );
    }
    if (folderId) {
      await db.runAsync('UPDATE folders SET conversation_count = conversation_count + 1 WHERE id = ?', [folderId]);
    }
  });
}

// ── Dossiers ─────────────────────────────────────────────────────────────────

const toFolder = (r: FolderRow): Folder => ({
  id: r.id,
  name: r.name,
  description: r.description ?? undefined,
  color: r.color,
  conversationCount: r.conversation_count,
});

/** Remplace la liste locale par celle du serveur (dossiers supprimés ailleurs compris). */
export async function replaceFolders(db: Db, folders: Folder[]): Promise<void> {
  await inTransaction(db, async () => {
    await db.runAsync('DELETE FROM folders');
    for (const [i, f] of folders.entries()) {
      await db.runAsync(
        `INSERT INTO folders (id, name, description, color, conversation_count, position) VALUES (?, ?, ?, ?, ?, ?)`,
        [f.id, f.name, f.description ?? null, f.color, f.conversationCount, i],
      );
    }
    // Un dossier disparu du serveur : ses conversations repassent sans dossier (comme côté serveur).
    await db.runAsync('UPDATE conversations SET folder_id = NULL WHERE folder_id NOT IN (SELECT id FROM folders)');
  });
}

/** Ajoute un dossier créé à la fin de la liste locale. */
export async function addFolder(db: Db, folder: Folder): Promise<void> {
  const row = await db.getFirstAsync<{ next: number | null }>('SELECT MAX(position) + 1 AS next FROM folders');
  await db.runAsync(
    `INSERT OR REPLACE INTO folders (id, name, description, color, conversation_count, position) VALUES (?, ?, ?, ?, ?, ?)`,
    [folder.id, folder.name, folder.description ?? null, folder.color, folder.conversationCount, row?.next ?? 0],
  );
}

/** Dossier introuvable sur le serveur (404) : on l'oublie localement. */
export async function forgetFolder(db: Db, id: string): Promise<void> {
  await inTransaction(db, async () => {
    await db.runAsync('DELETE FROM folders WHERE id = ?', [id]);
    await db.runAsync('UPDATE conversations SET folder_id = NULL WHERE folder_id = ?', [id]);
  });
}

/** Une conversation vient d'être créée dans ce dossier. */
export async function incrementFolderCount(db: Db, id: string): Promise<void> {
  await db.runAsync('UPDATE folders SET conversation_count = conversation_count + 1 WHERE id = ?', [id]);
}

export async function listCachedFolders(db: Db): Promise<Folder[]> {
  const rows = await db.getAllAsync<FolderRow>(
    'SELECT id, name, description, color, conversation_count FROM folders ORDER BY position',
  );
  return rows.map(toFolder);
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
  await inTransaction(db, async () => {
    await db.runAsync(UPSERT_CONVERSATION, [detail.id, detail.title, detail.updatedAt, detail.folderId ?? null]);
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
  await inTransaction(db, async () => {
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
  const conv = await db.getFirstAsync<ConversationRow>(
    'SELECT id, title, updated_at, folder_id FROM conversations WHERE id = ?',
    [id],
  );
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
    ...(conv?.folder_id ? { folderId: conv.folder_id } : {}),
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
  await inTransaction(db, async () => {
    await db.runAsync(
      'DELETE FROM message_refs WHERE message_id IN (SELECT id FROM messages WHERE conversation_id = ?)',
      [id],
    );
    await db.runAsync('DELETE FROM messages WHERE conversation_id = ?', [id]);
    await db.runAsync('DELETE FROM conversations WHERE id = ?', [id]);
  });
}
