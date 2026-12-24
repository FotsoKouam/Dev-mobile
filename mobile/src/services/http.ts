import { API_URL } from '../config/env';
import { getAccessToken } from './session';

/**
 * Catégorie d'erreur exploitable par l'UI. Le message technique n'est jamais exposé :
 * aucune réponse serveur, question, ni jeton n'est copié dans l'erreur ou dans les logs.
 */
export type ApiErrorKind =
  | 'unauthorized' // 401
  | 'forbidden' // 403
  | 'notFound' // 404
  | 'validation' // 400 / 422
  | 'unavailable' // 503
  | 'server' // autres 5xx / codes inattendus
  | 'network' // pas de réponse
  | 'config'; // EXPO_PUBLIC_API_URL absente au build

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(kind: ApiErrorKind, status?: number) {
    super(kind);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
}

export function kindFromStatus(status: number): ApiErrorKind {
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'notFound';
  if (status === 400 || status === 422) return 'validation';
  if (status === 503) return 'unavailable';
  return 'server';
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH';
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
  if (!API_URL) throw new ApiError('config');

  const token = await getAccessToken();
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
