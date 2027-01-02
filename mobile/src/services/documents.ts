import { API_URL } from '../config/env';
import type { ManifestItem, UserDocument } from '../types/documents';
import { ApiError, apiRequest } from './http';
import { getAccessToken } from './session';

interface PageDto {
  data: UserDocument[];
  meta: { page: number; limit: number; total: number };
}

export interface DocumentPage {
  pageNumber: number;
  text: string;
}

export interface DocumentsPage {
  items: UserDocument[];
  total: number;
}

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

export async function fetchDocumentsManifest(): Promise<ManifestItem[]> {
  const dto = await apiRequest<{ items: ManifestItem[] }>('/api/me/documents/manifest');
  return dto.items;
}

export async function fetchDocumentPages(documentId: string, page: number): Promise<DocumentPage[]> {
  const dto = await apiRequest<{ pages: DocumentPage[] }>(`/api/me/documents/${encodeURIComponent(documentId)}/pages`, {
    query: { page },
  });
  return dto.pages;
}

export async function documentDownloadRequest(
  documentId: string,
): Promise<{ url: string; headers: Record<string, string> }> {
  const token = await getAccessToken();
  if (!API_URL) throw new ApiError('config');
  return {
    url: `${API_URL.replace(/\/+$/, '')}/api/me/documents/${encodeURIComponent(documentId)}/download`,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  };
}
