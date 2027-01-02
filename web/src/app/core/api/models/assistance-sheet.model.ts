import type { PageMeta } from './school.model';

export type AssistanceSheetStatus = 'active' | 'inactive';

export interface AssistanceStep {
  title: string;
  instruction: string;
  warning: string | null;
  documentId: string | null;
  documentName?: string | null;
  pageNumber: number | null;
  excerpt: string | null;
}

export interface AssistanceSheet {
  id: string;
  code: string;
  qrContent: string;
  name: string;
  location: string | null;
  description: string | null;
  space: { id: string; name: string };
  school: { id: string; name: string } | null;
  steps: AssistanceStep[];
  status: AssistanceSheetStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SaveAssistanceSheetDto {
  code?: string;
  name: string;
  location: string | null;
  description: string | null;
  spaceId: string;
  steps: Omit<AssistanceStep, 'documentName'>[];
}

export interface QueryAssistanceSheetsParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: AssistanceSheetStatus;
}

export interface AssistanceSheetPage {
  data: AssistanceSheet[];
  meta: PageMeta;
}
