import type { DocumentPageText } from '../types/document-pages';
import { apiRequest } from './http';

export async function fetchAllDocumentPages(documentId: string): Promise<DocumentPageText[]> {
  const dto = await apiRequest<{ pages: DocumentPageText[] }>(`/api/me/documents/${encodeURIComponent(documentId)}/pages`);
  return dto.pages;
}
