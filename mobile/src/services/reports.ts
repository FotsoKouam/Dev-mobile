import type { AnswerReport } from '../offline/answers';
import { apiRequest } from './http';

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

export async function cancelAnswerReport(messageId: string): Promise<void> {
  await apiRequest<unknown>(`/api/answer-reports/${encodeURIComponent(messageId)}`, { method: 'DELETE' });
}
