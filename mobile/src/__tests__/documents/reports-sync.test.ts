import * as SecureStore from 'expo-secure-store';
import { listPendingReports, listReportedMessageIds, queueReport } from '../../offline/answers';
import { __closeAllForTests, currentDb } from '../../offline/db';
import { flushReports } from '../../offline/reports-sync';
import { ApiError } from '../../services/http';
import * as reports from '../../services/reports';

jest.mock('../../services/reports');
const sendMock = reports.sendAnswerReport as jest.Mock;

async function db() {
  await SecureStore.setItemAsync('userId', 'rs-user');
  await SecureStore.setItemAsync('userEmail', 'rs@example.test');
  return (await currentDb())!.db;
}

beforeEach(() => sendMock.mockReset());
afterEach(async () => {
  await __closeAllForTests();
});

const statusOf = async (d: Awaited<ReturnType<typeof db>>, messageId: string) =>
  (await d.getFirstAsync<{ status: string }>('SELECT status FROM answer_reports WHERE message_id = ?', [messageId]))?.status;

describe('envoi des signalements', () => {
  it('envoie dans l\'ordre et marque chacun comme envoyé', async () => {
    const d = await db();
    await queueReport(d, 'm1', 'wrong');
    await queueReport(d, 'm2', 'outdated', 'périmé');
    sendMock.mockResolvedValue(undefined);
    await flushReports(d);
    expect(sendMock.mock.calls.map((c) => c[0].messageId)).toEqual(['m1', 'm2']);
    expect(await listPendingReports(d)).toEqual([]);
  });

  it('route absente (404) : le signalement reste en attente, sans perte', async () => {
    const d = await db();
    await queueReport(d, 'm1', 'wrong');
    sendMock.mockRejectedValue(new ApiError('notFound', 404));
    await flushReports(d);
    expect(await statusOf(d, 'm1')).toBe('pending');
  });

  it('réseau coupé : on s\'arrête, les suivants ne sont pas tentés', async () => {
    const d = await db();
    await queueReport(d, 'm1', 'wrong');
    await queueReport(d, 'm2', 'wrong');
    sendMock.mockRejectedValue(new ApiError('network'));
    await flushReports(d);
    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(await listPendingReports(d)).toHaveLength(2);
  });

  it('refus définitif (400) : marqué refusé, le suivant part quand même', async () => {
    const d = await db();
    await queueReport(d, 'm1', 'wrong');
    await queueReport(d, 'm2', 'wrong');
    sendMock.mockRejectedValueOnce(new ApiError('validation', 400)).mockResolvedValueOnce(undefined);
    await flushReports(d);
    expect(await statusOf(d, 'm1')).toBe('rejected');
    expect(await statusOf(d, 'm2')).toBe('sent');
    expect(await listReportedMessageIds(d)).toHaveLength(2);
  });

  it('session expirée : l\'erreur remonte et le signalement reste en attente', async () => {
    const d = await db();
    await queueReport(d, 'm1', 'wrong');
    sendMock.mockRejectedValue(new ApiError('unauthorized', 401));
    await expect(flushReports(d)).rejects.toBeInstanceOf(ApiError);
    expect(await statusOf(d, 'm1')).toBe('pending');
  });
});
