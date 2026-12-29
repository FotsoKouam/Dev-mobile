import type { AnswerReport } from '../offline/answers';
import { apiRequest } from './http';

/**
 * POST /api/answer-reports { messageId, reason, comment? } → 201.
 * Route à fournir côté serveur (partie « signalements » : stockage + liste web) ;
 * tant qu'elle n'existe pas, les signalements restent en attente sur le téléphone.
 */
export async function sendAnswerReport(report: AnswerReport): Promise<void> {
  await apiRequest<unknown>('/api/answer-reports', {
    method: 'POST',
    body: {
      messageId: report.messageId,
      reason: report.reason,
      ...(report.comment ? { comment: report.comment } : {}),
    },
  });
}
