import * as SQLite from 'expo-sqlite';
import { getSessionUser } from '../services/session';


export type Db = SQLite.SQLiteDatabase;

const SCHEMA_V1 = `
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  opened_at INTEGER
);
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY NOT NULL,
  conversation_id TEXT NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL,
  position INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages (conversation_id, position);
CREATE TABLE IF NOT EXISTS message_refs (
  message_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  ref_id TEXT NOT NULL,
  document_name TEXT NOT NULL,
  location TEXT,
  page INTEGER,
  excerpt TEXT,
  PRIMARY KEY (message_id, position)
);
CREATE TABLE IF NOT EXISTS outbox (
  local_id TEXT PRIMARY KEY NOT NULL,
  seq INTEGER NOT NULL,
  conversation_key TEXT NOT NULL,
  question TEXT NOT NULL,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS local_conversations (
  local_key TEXT PRIMARY KEY NOT NULL,
  server_id TEXT NOT NULL
);
`;

const SCHEMA_V2 = `
ALTER TABLE conversations ADD COLUMN folder_id TEXT;
CREATE TABLE IF NOT EXISTS folders (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT NOT NULL,
  conversation_count INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS local_conversation_folders (
  local_key TEXT PRIMARY KEY NOT NULL,
  folder_id TEXT NOT NULL
);
`;

const SCHEMA_V3 = `
CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  space_id TEXT NOT NULL,
  space_name TEXT NOT NULL,
  version_id TEXT NOT NULL,
  version_number INTEGER NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  checksum_sha256 TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  local_path TEXT,
  local_version_id TEXT,
  downloaded_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_documents_name ON documents (name);
`;

const SCHEMA_V4 = `
CREATE TABLE IF NOT EXISTS saved_answers (
  message_id TEXT PRIMARY KEY NOT NULL,
  saved_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS answer_reports (
  local_id TEXT PRIMARY KEY NOT NULL,
  message_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  comment TEXT,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_answer_reports_status ON answer_reports (status, created_at);
`;

const SCHEMA_V5 = `
CREATE TABLE IF NOT EXISTS assistance_sheets (
  code TEXT PRIMARY KEY NOT NULL,
  payload TEXT NOT NULL,
  cached_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS interventions (
  id TEXT PRIMARY KEY NOT NULL,
  sheet_code TEXT NOT NULL,
  sheet_name TEXT NOT NULL,
  step_titles TEXT NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_interventions_started ON interventions (started_at);
CREATE TABLE IF NOT EXISTS intervention_steps (
  intervention_id TEXT NOT NULL,
  step_index INTEGER NOT NULL,
  confirmed_at TEXT NOT NULL,
  PRIMARY KEY (intervention_id, step_index)
);
CREATE TABLE IF NOT EXISTS intervention_photos (
  id TEXT PRIMARY KEY NOT NULL,
  intervention_id TEXT NOT NULL,
  step_index INTEGER NOT NULL,
  uri TEXT NOT NULL,
  aspect_ratio REAL NOT NULL,
  markers TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_intervention_photos ON intervention_photos (intervention_id, step_index);
`;

const MIGRATIONS = [SCHEMA_V1, SCHEMA_V2, SCHEMA_V3, SCHEMA_V4, SCHEMA_V5];
const SCHEMA_VERSION = MIGRATIONS.length;

export function userKeyOf(identity: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < identity.length; i += 1) {
    const c = identity.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x5bd1e995) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

export function dbNameFor(userKey: string): string {
  return `campusia-cache-${userKey}.db`;
}

export async function currentUserKey(): Promise<string | null> {
  const user = await getSessionUser();
  const identity = user.id || user.email;
  return identity ? userKeyOf(identity) : null;
}

const handles = new Map<string, Promise<Db>>();

async function openAndMigrate(userKey: string): Promise<Db> {
  const db = await SQLite.openDatabaseAsync(dbNameFor(userKey));
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  for (let version = row?.user_version ?? 0; version < SCHEMA_VERSION; version += 1) {
    await db.execAsync(MIGRATIONS[version]);
    await db.execAsync(`PRAGMA user_version = ${version + 1}`);
  }
  return db;
}

export function openUserDb(userKey: string): Promise<Db> {
  let handle = handles.get(userKey);
  if (!handle) {
    handle = openAndMigrate(userKey);
    handles.set(userKey, handle);
    handle.catch(() => handles.delete(userKey));
  }
  return handle;
}

export async function currentDb(): Promise<{ db: Db; userKey: string } | null> {
  const userKey = await currentUserKey();
  if (!userKey) return null;
  return { db: await openUserDb(userKey), userKey };
}

const transactionQueues = new WeakMap<Db, Promise<void>>();

export function inTransaction(db: Db, task: () => Promise<void>): Promise<void> {
  const previous = transactionQueues.get(db) ?? Promise.resolve();
  const run = previous.catch(() => undefined).then(() => db.withTransactionAsync(task));
  transactionQueues.set(
    db,
    run.catch(() => undefined),
  );
  return run;
}

export async function deleteUserDb(userKey: string): Promise<void> {
  const handle = handles.get(userKey);
  handles.delete(userKey);
  if (handle) {
    try {
      await (await handle).closeAsync();
    } catch {
    }
  }
  try {
    await SQLite.deleteDatabaseAsync(dbNameFor(userKey));
  } catch {
  }
}

export async function __closeAllForTests(): Promise<void> {
  const all = [...handles.values()];
  handles.clear();
  await Promise.all(all.map(async (h) => (await h).closeAsync().catch(() => undefined)));
}
