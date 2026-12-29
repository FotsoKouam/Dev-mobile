import type { Db } from './db';

/** Raisons proposées pour signaler une réponse incorrecte. */
export type ReportReason = 'wrong' | 'outdated' | 'unsupported' | 'other';
export const REPORT_REASONS: ReportReason[] = ['wrong', 'outdated', 'unsupported', 'other'];

export interface AnswerReport {
  localId: string;
  messageId: string;
  reason: ReportReason;
  comment?: string;
  createdAt: string;
  /** pending : à envoyer au serveur ; sent : reçu par le serveur ; rejected : refusé définitivement par le serveur. */
  status: 'pending' | 'sent' | 'rejected';
}

interface ReportRow {
  local_id: string;
  message_id: string;
  reason: ReportReason;
  comment: string | null;
  created_at: string;
  status: 'pending' | 'sent' | 'rejected';
}

const toReport = (r: ReportRow): AnswerReport => ({
  localId: r.local_id,
  messageId: r.message_id,
  reason: r.reason,
  ...(r.comment ? { comment: r.comment } : {}),
  createdAt: r.created_at,
  status: r.status,
});

/** Bascule « réponse enregistrée » ; renvoie le nouvel état. */
export async function toggleSavedAnswer(db: Db, messageId: string): Promise<boolean> {
  const existing = await db.getFirstAsync<{ message_id: string }>(
    'SELECT message_id FROM saved_answers WHERE message_id = ?',
    [messageId],
  );
  if (existing) {
    await db.runAsync('DELETE FROM saved_answers WHERE message_id = ?', [messageId]);
    return false;
  }
  await db.runAsync('INSERT INTO saved_answers (message_id, saved_at) VALUES (?, ?)', [
    messageId,
    new Date().toISOString(),
  ]);
  return true;
}

export async function listSavedAnswerIds(db: Db): Promise<string[]> {
  const rows = await db.getAllAsync<{ message_id: string }>('SELECT message_id FROM saved_answers ORDER BY saved_at DESC');
  return rows.map((r) => r.message_id);
}

export interface SavedAnswer {
  messageId: string;
  content: string;
  conversationId: string;
  conversationTitle: string;
  savedAt: string;
}

/** Réponses enregistrées avec leur conversation d'origine, les plus récentes d'abord. */
export async function listSavedAnswers(db: Db): Promise<SavedAnswer[]> {
  const rows = await db.getAllAsync<{
    message_id: string;
    content: string;
    conversation_id: string;
    title: string;
    saved_at: string;
  }>(
    `SELECT s.message_id, m.content, m.conversation_id, c.title, s.saved_at
       FROM saved_answers s
       JOIN messages m ON m.id = s.message_id
       JOIN conversations c ON c.id = m.conversation_id
      ORDER BY s.saved_at DESC`,
  );
  return rows.map((r) => ({
    messageId: r.message_id,
    content: r.content,
    conversationId: r.conversation_id,
    conversationTitle: r.title,
    savedAt: r.saved_at,
  }));
}

function randomId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Enregistre un signalement sur le téléphone ; il sera envoyé dès que possible. Un message n'est signalé qu'une fois. */
export async function queueReport(
  db: Db,
  messageId: string,
  reason: ReportReason,
  comment?: string,
): Promise<AnswerReport> {
  const existing = await db.getFirstAsync<ReportRow>('SELECT * FROM answer_reports WHERE message_id = ?', [messageId]);
  if (existing) return toReport(existing);
  const row: ReportRow = {
    local_id: randomId(),
    message_id: messageId,
    reason,
    comment: comment?.trim() ? comment.trim().slice(0, 500) : null,
    created_at: new Date().toISOString(),
    status: 'pending',
  };
  await db.runAsync(
    'INSERT INTO answer_reports (local_id, message_id, reason, comment, created_at, status) VALUES (?, ?, ?, ?, ?, ?)',
    [row.local_id, row.message_id, row.reason, row.comment, row.created_at, row.status],
  );
  return toReport(row);
}

export async function listReportedMessageIds(db: Db): Promise<string[]> {
  const rows = await db.getAllAsync<{ message_id: string }>('SELECT message_id FROM answer_reports');
  return rows.map((r) => r.message_id);
}

export async function listPendingReports(db: Db): Promise<AnswerReport[]> {
  const rows = await db.getAllAsync<ReportRow>(
    "SELECT * FROM answer_reports WHERE status = 'pending' ORDER BY created_at",
  );
  return rows.map(toReport);
}

export async function markReportSent(db: Db, localId: string): Promise<void> {
  await db.runAsync("UPDATE answer_reports SET status = 'sent' WHERE local_id = ?", [localId]);
}

/** Le serveur refuse ce signalement de façon définitive (données invalides) : inutile de le renvoyer. */
export async function markReportRejected(db: Db, localId: string): Promise<void> {
  await db.runAsync("UPDATE answer_reports SET status = 'rejected' WHERE local_id = ?", [localId]);
}

/** Annule le signalement d'un message : le retire du téléphone et renvoie son état d'alors (undefined : aucun). */
export async function cancelReport(db: Db, messageId: string): Promise<AnswerReport['status'] | undefined> {
  const row = await db.getFirstAsync<ReportRow>('SELECT * FROM answer_reports WHERE message_id = ?', [messageId]);
  if (!row) return undefined;
  await db.runAsync('DELETE FROM answer_reports WHERE message_id = ?', [messageId]);
  return row.status;
}
