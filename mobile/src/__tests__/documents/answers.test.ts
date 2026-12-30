import * as SecureStore from 'expo-secure-store';
import {
  listPendingReports,
  listReportedMessageIds,
  listSavedAnswerIds,
  listSavedAnswers,
  markReportSent,
  queueReport,
  toggleSavedAnswer,
} from '../../offline/answers';
import { saveConversationDetail } from '../../offline/cache';
import { __closeAllForTests, currentDb } from '../../offline/db';

async function db() {
  await SecureStore.setItemAsync('userId', 'answers-user');
  await SecureStore.setItemAsync('userEmail', 'answers@example.test');
  return (await currentDb())!.db;
}

afterEach(async () => {
  await __closeAllForTests();
});

describe('réponses enregistrées et signalées', () => {
  it('enregistrer puis retirer une réponse', async () => {
    const d = await db();
    expect(await toggleSavedAnswer(d, 'm1')).toBe(true);
    expect(await toggleSavedAnswer(d, 'm2')).toBe(true);
    expect(await listSavedAnswerIds(d)).toEqual(expect.arrayContaining(['m1', 'm2']));
    expect(await toggleSavedAnswer(d, 'm1')).toBe(false);
    expect(await listSavedAnswerIds(d)).toEqual(['m2']);
  });

  it('un signalement est mis en file avec sa raison et son commentaire limité', async () => {
    const d = await db();
    const report = await queueReport(d, 'm1', 'wrong', `  ${'x'.repeat(800)}  `);
    expect(report.status).toBe('pending');
    expect(report.comment).toHaveLength(500);
    expect(await listPendingReports(d)).toHaveLength(1);
    expect(await listReportedMessageIds(d)).toEqual(['m1']);
  });

  it('un message déjà signalé ne l\'est pas deux fois', async () => {
    const d = await db();
    const first = await queueReport(d, 'm1', 'wrong');
    const second = await queueReport(d, 'm1', 'other', 'autre');
    expect(second.localId).toBe(first.localId);
    expect(second.reason).toBe('wrong');
    expect(await listPendingReports(d)).toHaveLength(1);
  });

  it('un signalement envoyé sort de la file mais reste connu', async () => {
    const d = await db();
    const r = await queueReport(d, 'm1', 'outdated');
    await markReportSent(d, r.localId);
    expect(await listPendingReports(d)).toEqual([]);
    expect(await listReportedMessageIds(d)).toEqual(['m1']);
  });

  it('sans commentaire : aucun champ commentaire', async () => {
    const d = await db();
    expect((await queueReport(d, 'm1', 'other', '   ')).comment).toBeUndefined();
  });

  it('liste les réponses enregistrées avec leur conversation, sans celles dont le message est inconnu', async () => {
    const d = await db();
    await saveConversationDetail(d, {
      id: 'c1',
      title: 'Les dérivées',
      updatedAt: '2026-12-29T10:00:00Z',
      messages: [
        { id: 'm1', role: 'assistant', content: 'Une dérivée mesure une variation.', createdAt: '2026-12-29T10:00:00Z', references: [], status: 'sent' },
      ],
    });
    await toggleSavedAnswer(d, 'm1');
    await toggleSavedAnswer(d, 'inconnu');
    const saved = await listSavedAnswers(d);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ messageId: 'm1', conversationId: 'c1', conversationTitle: 'Les dérivées' });
    expect(saved[0].content).toContain('dérivée');
  });
});
