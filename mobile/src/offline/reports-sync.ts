import { ApiError } from '../services/http';
import { isUnauthorized } from '../services/error-messages';
import { sendAnswerReport } from '../services/reports';
import { listPendingReports, markReportRejected, markReportSent } from './answers';
import type { Db } from './db';

/**
 * Envoie les signalements en attente, un par un, dans l'ordre.
 * - succès : marqué envoyé ;
 * - refus définitif (400/422) : marqué refusé, jamais renvoyé ;
 * - route absente (404/405), réseau ou serveur indisponible : reste en attente pour plus tard ;
 * - session expirée : l'erreur remonte pour que l'appelant gère la reconnexion.
 */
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
