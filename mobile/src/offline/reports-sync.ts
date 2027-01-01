import { ApiError } from '../services/http';
import { isUnauthorized } from '../services/error-messages';
import { sendAnswerReport } from '../services/reports';
import { listPendingReports, markReportRejected, markReportSent } from './answers';
import type { Db } from './db';

export async function flushReports(db: Db): Promise<void> {
  for (const report of await listPendingReports(db)) {
    try {
      await sendAnswerReport(report);
      await markReportSent(db, report.localId);
    } catch (e) {
      if (isUnauthorized(e)) throw e;
      if (e instanceof ApiError && e.kind === 'validation') {
        await markReportRejected(db, report.localId);
        continue;
      }
      return;
    }
  }
}
