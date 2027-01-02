import { DocumentStatus } from './document.model';
import { PageMeta } from './school.model';

export interface DailyQuestions {
  date: string;
  questions: number;
}

export interface ActivitySummary {
  days: number;
  questions: number;
  answers: number;
  unanswered: number;
  activeUsers: number;
  processing: number;
  errors: number;
  daily: DailyQuestions[];
}

export interface ConversationActivity {
  id: string;
  user: { id: string; name: string; email: string };
  questions: number;
  unanswered: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProcessingDocument {
  id: string;
  name: string;
  status: DocumentStatus;
  errorMessage: string | null;
  spaceName: string;
  updatedAt: string;
}

export interface ActivityPage<T> {
  data: T[];
  meta: PageMeta;
}
