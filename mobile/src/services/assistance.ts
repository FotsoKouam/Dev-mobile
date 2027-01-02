import type { AssistanceSheet } from '../types/assistance';
import { apiRequest } from './http';

interface SheetDto {
  code: string;
  name: string;
  location: string | null;
  description: string | null;
  spaceName: string | null;
  steps: {
    title: string;
    instruction: string;
    warning?: string | null;
    proof?: { documentId: string; documentName: string; page?: number | null; excerpt?: string | null } | null;
  }[];
  updatedAt: string;
}

export async function fetchAssistanceSheet(code: string): Promise<AssistanceSheet> {
  const dto = await apiRequest<SheetDto>(`/api/me/assistance-sheets/${encodeURIComponent(code)}`);
  return {
    code: dto.code,
    name: dto.name,
    location: dto.location ?? undefined,
    description: dto.description ?? undefined,
    spaceName: dto.spaceName ?? undefined,
    updatedAt: dto.updatedAt,
    steps: dto.steps.map((s) => ({
      title: s.title,
      instruction: s.instruction,
      warning: s.warning ?? undefined,
      proof: s.proof
        ? {
            documentId: s.proof.documentId,
            documentName: s.proof.documentName,
            page: s.proof.page ?? undefined,
            excerpt: s.proof.excerpt ?? undefined,
          }
        : undefined,
    })),
  };
}
