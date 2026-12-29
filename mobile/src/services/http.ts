import { API_URL } from '../config/env';
import { demoRequest, isDemoToken } from './demo-backend';
import { ApiError, kindFromStatus } from './http-error';
import { getAccessToken } from './session';

export { ApiError, kindFromStatus, type ApiErrorKind } from './http-error';

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const base = API_URL.replace(/\/+$/, '');
  const params = Object.entries(query ?? {})
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return `${base}${path}${params ? `?${params}` : ''}`;
}

/** Appel JSON authentifié (Authorization: Bearer <jeton lu dans expo-secure-store>). */
export async function apiRequest<T>(path: string, { method = 'GET', body, query }: RequestOptions = {}): Promise<T> {
  const token = await getAccessToken();
  // Mode démo (développement uniquement) : faux serveur en mémoire.
  if (isDemoToken(token)) return (await demoRequest(path, method, body, query ?? {})) as T;
  if (!API_URL) throw new ApiError('config');

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('network');
  }

  if (!res.ok) throw new ApiError(kindFromStatus(res.status), res.status);
  if (res.status === 204) return undefined as T;
  try {
    return (await res.json()) as T;
  } catch {
    throw new ApiError('server', res.status);
  }
}
