import { createConversation, getConversation, listConversations, postMessage } from '../services/conversations';
import { listFolders } from '../services/folders';
import { isUnauthorized, messageForError } from '../services/error-messages';
import { ApiError } from '../services/http';
import {
  appendMessages,
  forgetConversation,
  incrementFolderCount,
  recentlyOpenedIds,
  replaceFolders,
  saveConversationDetail,
  upsertConversations,
} from './cache';
import { currentDb, type Db } from './db';
import { notifyAnswerReady } from '../notifications/notifier';
import { syncDocumentList } from './documents-sync';
import { flushReports } from './reports-sync';
import {
  folderForLocalKey,
  isLocalConversationKey,
  listOutbox,
  removeFromOutbox,
  resolveLocalConversation,
  serverIdForLocalKey,
  setOutboxStatus,
  type OutboxItem,
} from './outbox';

export const LIST_PAGE_SIZE = 50;
export const RECENT_HISTORIES = 5;
const TITLE_MAX = 60;

let version = 0;
const listeners = new Set<() => void>();

export function subscribeOffline(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getOfflineVersion(): number {
  return version;
}

export function notifyOfflineChange(): void {
  version += 1;
  listeners.forEach((l) => l());
}

let sending: OutboxItem | null = null;
const errors = new Map<string, string>();
const sessionExpiredHandlers: (() => Promise<void>)[] = [];
let flushing: Promise<void> | null = null;

export function getSendingItem(): OutboxItem | null {
  return sending;
}

export function getConversationError(...keys: (string | undefined)[]): string | null {
  for (const k of keys) {
    if (k && errors.has(k)) return errors.get(k) ?? null;
  }
  return null;
}

export function clearConversationError(...keys: (string | undefined)[]): void {
  keys.forEach((k) => k && errors.delete(k));
}

export function registerSessionExpiredHandler(handler: () => Promise<void>): () => void {
  sessionExpiredHandlers.push(handler);
  return () => {
    const i = sessionExpiredHandlers.lastIndexOf(handler);
    if (i >= 0) sessionExpiredHandlers.splice(i, 1);
  };
}

async function expireSession(): Promise<void> {
  const handler = sessionExpiredHandlers[sessionExpiredHandlers.length - 1];
  if (handler) await handler();
}

export function resetOfflineEngine(): void {
  sending = null;
  errors.clear();
  flushing = null;
  flushAgain = false;
  notifyOfflineChange();
}

export async function syncConversationList(db: Db): Promise<boolean> {
  try {
    const { items } = await listConversations(1, LIST_PAGE_SIZE);
    await upsertConversations(db, items);
    notifyOfflineChange();
    return true;
  } catch (e) {
    if (isUnauthorized(e)) {
      await expireSession();
      return false;
    }
    throw e;
  }
}

export async function syncFolders(db: Db): Promise<boolean> {
  try {
    await replaceFolders(db, await listFolders());
    notifyOfflineChange();
    return true;
  } catch (e) {
    if (isUnauthorized(e)) {
      await expireSession();
      return false;
    }
    throw e;
  }
}

export async function syncConversation(db: Db, id: string): Promise<boolean> {
  try {
    await saveConversationDetail(db, await getConversation(id));
    notifyOfflineChange();
    return true;
  } catch (e) {
    if (isUnauthorized(e)) {
      await expireSession();
      return false;
    }
    if (e instanceof ApiError && e.kind === 'notFound') {
      await forgetConversation(db, id);
      notifyOfflineChange();
      return true;
    }
    throw e;
  }
}

export async function syncNow(): Promise<void> {
  const ctx = await currentDb();
  if (!ctx) return;
  try {
    if (!(await syncConversationList(ctx.db))) return;
    try {
      if (!(await syncFolders(ctx.db))) return;
    } catch {
    }
    for (const id of await recentlyOpenedIds(ctx.db, RECENT_HISTORIES)) {
      if (!(await syncConversation(ctx.db, id))) return;
    }
  } catch {
  }
  await flushOutbox();
  try {
    await flushReports(ctx.db);
  } catch (e) {
    if (isUnauthorized(e)) await expireSession();
  }
  try {
    await syncDocumentList(ctx.db);
  } catch (e) {
    if (isUnauthorized(e)) await expireSession();
  }
}

async function resolveConversationId(db: Db, item: OutboxItem): Promise<string> {
  if (!isLocalConversationKey(item.conversationKey)) return item.conversationKey;
  const known = await serverIdForLocalKey(db, item.conversationKey);
  if (known) return known;
  const title = item.question.slice(0, TITLE_MAX);
  const folderId = (await folderForLocalKey(db, item.conversationKey)) ?? undefined;
  let created;
  try {
    try {
      created = folderId ? await createConversation(title, folderId) : await createConversation(title);
    } catch (e) {
      if (!(folderId && e instanceof ApiError && e.kind === 'notFound')) throw e;
      created = await createConversation(title);
    }
  } catch (e) {
    throw e instanceof ApiError && e.kind === 'notFound' ? new ApiError('unavailable', 404) : e;
  }
  await upsertConversations(db, [created]);
  if (created.folderId) await incrementFolderCount(db, created.folderId);
  await resolveLocalConversation(db, item.conversationKey, created.id);
  if (errors.has(item.conversationKey)) {
    errors.set(created.id, errors.get(item.conversationKey) ?? '');
    errors.delete(item.conversationKey);
  }
  notifyOfflineChange();
  return created.id;
}

async function runFlush(): Promise<void> {
  const ctx = await currentDb();
  if (!ctx) return;
  const { db } = ctx;
  for (;;) {
    const next = (await listOutbox(db)).find((i) => i.status === 'pending');
    if (!next) return;
    sending = next;
    notifyOfflineChange();
    let conversationId: string | undefined;
    try {
      conversationId = await resolveConversationId(db, next);
      const { userMessage, assistantMessage } = await postMessage(conversationId, next.question);
      await appendMessages(db, conversationId, [userMessage, assistantMessage]);
      await removeFromOutbox(db, next.localId);
      void notifyAnswerReady(conversationId);
      clearConversationError(conversationId, next.conversationKey);
    } catch (e) {
      sending = null;
      if (isUnauthorized(e)) {
        notifyOfflineChange();
        await expireSession();
        return;
      }
      if (e instanceof ApiError && e.kind === 'network') {
        notifyOfflineChange();
        return;
      }
      await setOutboxStatus(db, next.localId, 'failed');
      errors.set(conversationId ?? next.conversationKey, messageForError(e));
    }
    sending = null;
    notifyOfflineChange();
  }
}

let flushAgain = false;

export function flushOutbox(): Promise<void> {
  if (flushing) {
    flushAgain = true;
    return flushing;
  }
  flushing = (async () => {
    do {
      flushAgain = false;
      await runFlush();
    } while (flushAgain);
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}
