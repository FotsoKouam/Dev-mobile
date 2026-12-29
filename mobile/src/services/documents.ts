import { API_URL } from '../config/env';
import type { ManifestItem, UserDocument } from '../types/documents';
import { isDemoToken } from './demo-backend';
import { ApiError, apiRequest } from './http';
import { getAccessToken } from './session';

interface PageDto {
  data: UserDocument[];
  meta: { page: number; limit: number; total: number };
}

export interface DocumentsPage {
  items: UserDocument[];
  total: number;
}

/** GET /api/me/documents?page=&limit=&search=&spaceId= → 200 (documents autorisés, disponibles) */
export async function listUserDocuments(
  page = 1,
  limit = 20,
  filters: { search?: string; spaceId?: string } = {},
): Promise<DocumentsPage> {
  const dto = await apiRequest<PageDto>('/api/me/documents', {
    query: { page, limit, search: filters.search || undefined, spaceId: filters.spaceId },
  });
  return { items: dto.data, total: dto.meta.total };
}

/** GET /api/me/documents/manifest → 200 (id, version et empreinte de chaque document autorisé) */
export async function fetchDocumentsManifest(): Promise<ManifestItem[]> {
  const dto = await apiRequest<{ items: ManifestItem[] }>('/api/me/documents/manifest');
  return dto.items;
}

/** Adresse et en-têtes pour télécharger un document (GET /api/me/documents/:id/download). */
export async function documentDownloadRequest(
  documentId: string,
): Promise<{ url: string; headers: Record<string, string> }> {
  const token = await getAccessToken();
  if (isDemoToken(token)) return { url: 'demo://download', headers: {} };
  if (!API_URL) throw new ApiError('config');
  return {
    url: `${API_URL.replace(/\/+$/, '')}/api/me/documents/${encodeURIComponent(documentId)}/download`,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  };
}
