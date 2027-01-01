import type { SearchPassage } from '../types/documents';
import { apiRequest } from './http';

export const SEARCH_MIN_LENGTH = 3;
export const SEARCH_MAX_LENGTH = 500;

interface PassageDto {
  chunkId: string;
  documentId: string;
  documentName: string;
  spaceId: string;
  spaceName: string;
  pageNumber: number | null;
  content: string;
}

export async function searchPassages(query: string, limit = 10): Promise<SearchPassage[]> {
  const dto = await apiRequest<PassageDto[]>('/api/search/passages', {
    method: 'POST',
    body: { question: query.trim().slice(0, SEARCH_MAX_LENGTH), limit },
  });
  return dto.map((p) => ({
    chunkId: p.chunkId,
    documentId: p.documentId,
    documentName: p.documentName,
    spaceId: p.spaceId,
    spaceName: p.spaceName,
    page: p.pageNumber ?? null,
    content: p.content,
  }));
}
