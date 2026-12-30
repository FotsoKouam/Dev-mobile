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
