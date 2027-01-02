import * as SecureStore from 'expo-secure-store';
import { currentDb } from '../../offline/db';
import {
  addPhoto,
  cacheSheet,
  confirmStep,
  deleteIntervention,
  getCachedSheet,
  getIntervention,
  listInterventions,
  startOrResumeIntervention,
} from '../../offline/interventions';
import { sheet } from '../fixtures/assistance';

async function db() {
  await SecureStore.setItemAsync('userId', 'u1');
  return (await currentDb())!.db;
}

describe('interventions sur le téléphone', () => {
  it('garde la fiche pour le hors ligne', async () => {
    const d = await db();
    await cacheSheet(d, sheet);
    await cacheSheet(d, { ...sheet, name: 'Nouveau nom' });
    expect((await getCachedSheet(d, 'PROJ-A12'))?.name).toBe('Nouveau nom');
    expect(await getCachedSheet(d, 'X')).toBeNull();
  });

  it('confirme les étapes puis termine l’intervention', async () => {
    const d = await db();
    const { intervention } = await startOrResumeIntervention(d, sheet);
    const first = await confirmStep(d, intervention.id, 0);
    expect(first?.confirmedSteps[0]).toBeTruthy();
    expect(first?.finishedAt).toBeUndefined();
    expect((await confirmStep(d, intervention.id, 0))?.finishedAt).toBeUndefined();
    expect((await confirmStep(d, intervention.id, 1))?.finishedAt).toBeTruthy();
  });

  it('reprend une intervention non terminée, mais pas une intervention finie ni une fiche modifiée', async () => {
    const d = await db();
    const a = await startOrResumeIntervention(d, sheet);
    await confirmStep(d, a.intervention.id, 0);
    const b = await startOrResumeIntervention(d, sheet);
    expect(b.resumed).toBe(true);
    expect(b.intervention.id).toBe(a.intervention.id);
    const changed = await startOrResumeIntervention(d, { ...sheet, steps: [sheet.steps[0]] });
    expect(changed.intervention.id).not.toBe(a.intervention.id);
    await confirmStep(d, a.intervention.id, 1);
    const c = await startOrResumeIntervention(d, sheet);
    expect(c.resumed).toBe(false);
    expect(c.intervention.id).not.toBe(a.intervention.id);
  });

  it('enregistre les photos annotées et liste seulement les interventions commencées', async () => {
    const d = await db();
    const { intervention } = await startOrResumeIntervention(d, sheet);
    expect(await listInterventions(d)).toEqual([]);
    await addPhoto(d, intervention.id, { id: 'p1', stepIndex: 1, uri: 'file:///p1.jpg', aspectRatio: 0.75, markers: [{ x: 0.5, y: 0.2 }], note: 'Rayure' });
    const [item] = await listInterventions(d);
    expect(item).toMatchObject({ sheetName: 'Vidéoprojecteur', photoCount: 1, confirmedCount: 0 });
    expect((await getIntervention(d, intervention.id))?.photos[0]).toMatchObject({ stepIndex: 1, markers: [{ x: 0.5, y: 0.2 }], note: 'Rayure' });
    expect(await deleteIntervention(d, intervention.id)).toEqual(['file:///p1.jpg']);
    expect(await getIntervention(d, intervention.id)).toBeNull();
  });
});
