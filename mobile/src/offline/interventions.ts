import type {
  AssistanceSheet,
  Intervention,
  InterventionDetail,
  InterventionPhoto,
  InterventionSummary,
  PhotoMarker,
} from '../types/assistance';
import { inTransaction, type Db } from './db';

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function cacheSheet(db: Db, sheet: AssistanceSheet): Promise<void> {
  await db.runAsync('INSERT OR REPLACE INTO assistance_sheets (code, payload, cached_at) VALUES (?, ?, ?)', [
    sheet.code,
    JSON.stringify(sheet),
    new Date().toISOString(),
  ]);
}

export async function getCachedSheet(db: Db, code: string): Promise<AssistanceSheet | null> {
  const row = await db.getFirstAsync<{ payload: string }>('SELECT payload FROM assistance_sheets WHERE code = ?', [code]);
  return row ? (JSON.parse(row.payload) as AssistanceSheet) : null;
}

export async function removeCachedSheet(db: Db, code: string): Promise<void> {
  await db.runAsync('DELETE FROM assistance_sheets WHERE code = ?', [code]);
}

interface InterventionRow {
  id: string;
  sheet_code: string;
  sheet_name: string;
  step_titles: string;
  started_at: string;
  finished_at: string | null;
}

const toIntervention = (r: InterventionRow): Intervention => ({
  id: r.id,
  sheetCode: r.sheet_code,
  sheetName: r.sheet_name,
  stepTitles: JSON.parse(r.step_titles) as string[],
  startedAt: r.started_at,
  finishedAt: r.finished_at ?? undefined,
});

export async function startOrResumeIntervention(
  db: Db,
  sheet: AssistanceSheet,
): Promise<{ intervention: InterventionDetail; resumed: boolean }> {
  const titles = JSON.stringify(sheet.steps.map((s) => s.title));
  const open = await db.getFirstAsync<InterventionRow>(
    'SELECT * FROM interventions WHERE sheet_code = ? AND finished_at IS NULL AND step_titles = ? ORDER BY started_at DESC',
    [sheet.code, titles],
  );
  if (open) {
    const detail = await getIntervention(db, open.id);
    if (detail) return { intervention: detail, resumed: Object.keys(detail.confirmedSteps).length > 0 || detail.photos.length > 0 };
  }
  const row: InterventionRow = {
    id: newId('int'),
    sheet_code: sheet.code,
    sheet_name: sheet.name,
    step_titles: titles,
    started_at: new Date().toISOString(),
    finished_at: null,
  };
  await db.runAsync(
    'INSERT INTO interventions (id, sheet_code, sheet_name, step_titles, started_at) VALUES (?, ?, ?, ?, ?)',
    [row.id, row.sheet_code, row.sheet_name, row.step_titles, row.started_at],
  );
  return { intervention: { ...toIntervention(row), confirmedSteps: {}, photos: [] }, resumed: false };
}

export async function getIntervention(db: Db, id: string): Promise<InterventionDetail | null> {
  const row = await db.getFirstAsync<InterventionRow>('SELECT * FROM interventions WHERE id = ?', [id]);
  if (!row) return null;
  const steps = await db.getAllAsync<{ step_index: number; confirmed_at: string }>(
    'SELECT step_index, confirmed_at FROM intervention_steps WHERE intervention_id = ?',
    [id],
  );
  const photos = await db.getAllAsync<{
    id: string;
    step_index: number;
    uri: string;
    aspect_ratio: number;
    markers: string;
    note: string | null;
    created_at: string;
  }>('SELECT * FROM intervention_photos WHERE intervention_id = ? ORDER BY step_index, created_at', [id]);
  return {
    ...toIntervention(row),
    confirmedSteps: Object.fromEntries(steps.map((s) => [s.step_index, s.confirmed_at])),
    photos: photos.map((p) => ({
      id: p.id,
      stepIndex: p.step_index,
      uri: p.uri,
      aspectRatio: p.aspect_ratio,
      markers: JSON.parse(p.markers) as PhotoMarker[],
      note: p.note ?? undefined,
      createdAt: p.created_at,
    })),
  };
}

export async function confirmStep(db: Db, interventionId: string, stepIndex: number): Promise<InterventionDetail | null> {
  const now = new Date().toISOString();
  await inTransaction(db, async () => {
    await db.runAsync(
      'INSERT OR IGNORE INTO intervention_steps (intervention_id, step_index, confirmed_at) VALUES (?, ?, ?)',
      [interventionId, stepIndex, now],
    );
    const row = await db.getFirstAsync<{ step_titles: string }>('SELECT step_titles FROM interventions WHERE id = ?', [
      interventionId,
    ]);
    const done = await db.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM intervention_steps WHERE intervention_id = ?',
      [interventionId],
    );
    if (row && (done?.n ?? 0) >= (JSON.parse(row.step_titles) as string[]).length) {
      await db.runAsync('UPDATE interventions SET finished_at = ? WHERE id = ? AND finished_at IS NULL', [now, interventionId]);
    }
  });
  return getIntervention(db, interventionId);
}

export function newPhotoId(): string {
  return newId('photo');
}

export async function addPhoto(db: Db, interventionId: string, photo: Omit<InterventionPhoto, 'createdAt'>): Promise<void> {
  await db.runAsync(
    'INSERT INTO intervention_photos (id, intervention_id, step_index, uri, aspect_ratio, markers, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [
      photo.id,
      interventionId,
      photo.stepIndex,
      photo.uri,
      photo.aspectRatio,
      JSON.stringify(photo.markers),
      photo.note ?? null,
      new Date().toISOString(),
    ],
  );
}

export async function listInterventions(db: Db): Promise<InterventionSummary[]> {
  const rows = await db.getAllAsync<InterventionRow & { confirmed_count: number; photo_count: number }>(
    `SELECT * FROM (
       SELECT i.*,
         (SELECT COUNT(*) FROM intervention_steps s WHERE s.intervention_id = i.id) AS confirmed_count,
         (SELECT COUNT(*) FROM intervention_photos p WHERE p.intervention_id = i.id) AS photo_count
       FROM interventions i
     ) WHERE confirmed_count > 0 OR photo_count > 0
     ORDER BY started_at DESC`,
  );
  return rows.map((r) => ({ ...toIntervention(r), confirmedCount: r.confirmed_count, photoCount: r.photo_count }));
}

export async function deleteIntervention(db: Db, id: string): Promise<string[]> {
  const photos = await db.getAllAsync<{ uri: string }>('SELECT uri FROM intervention_photos WHERE intervention_id = ?', [id]);
  await inTransaction(db, async () => {
    await db.runAsync('DELETE FROM intervention_photos WHERE intervention_id = ?', [id]);
    await db.runAsync('DELETE FROM intervention_steps WHERE intervention_id = ?', [id]);
    await db.runAsync('DELETE FROM interventions WHERE id = ?', [id]);
  });
  return photos.map((p) => p.uri);
}
