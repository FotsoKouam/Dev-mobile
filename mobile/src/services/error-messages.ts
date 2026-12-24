import { getStrings } from '../i18n';
import { ApiError } from './http';

/** Message utilisateur pour une erreur d'API (jamais de détail technique). */
export function messageForError(error: unknown): string {
  const t = getStrings();
  if (!(error instanceof ApiError)) return t.errorServer;
  switch (error.kind) {
    case 'unauthorized':
      return t.sessionExpired;
    case 'forbidden':
      return t.chatForbidden;
    case 'unavailable':
      return t.chatUnavailable;
    case 'notFound':
      return t.conversationNotFound;
    case 'validation':
      return t.chatQuestionHint;
    case 'network':
      return t.errorNetwork;
    case 'config':
      return t.errorConfig;
    default:
      return t.errorServer;
  }
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.kind === 'unauthorized';
}
