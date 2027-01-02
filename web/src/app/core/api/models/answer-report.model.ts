import { PageMeta } from './school.model';

export type AnswerReportReason = 'wrong' | 'outdated' | 'unsupported' | 'other';
export type AnswerReportStatus = 'open' | 'resolved';

export interface AnswerReportCitation {
  documentId: string;
  documentName: string;
  spaceName: string;
  pageNumber: number;
}

export interface AnswerReport {
  id: string;
  messageId: string;
  reason: AnswerReportReason;
  comment: string | null;
  status: AnswerReportStatus;
  user: { id: string; name: string; email: string };
  question: string | null;
  answer: string | null;
  citations: AnswerReportCitation[];
  createdAt: string;
}

export interface AnswerReportPage {
  data: AnswerReport[];
  meta: PageMeta;
}

export interface QueryAnswerReportsParams {
  page?: number;
  limit?: number;
  search?: string;
  reason?: AnswerReportReason;
  status?: AnswerReportStatus;
}
