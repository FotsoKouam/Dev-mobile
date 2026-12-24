import { fr } from '../i18n/fr';
import { ApiError } from './http';

/** Message utilisateur pour une erreur d'API (jamais de détail technique). */
export function messageForError(error: unknown): string {
  if (!(error instanceof ApiError)) return fr.errorServer;
  switch (error.kind) {
    case 'unauthorized':
      return fr.sessionExpired;
    case 'forbidden':
      return fr.chatForbidden;
    case 'unavailable':
      return fr.chatUnavailable;
    case 'notFound':
      return fr.conversationNotFound;
    case 'validation':
      return fr.chatQuestionHint;
    case 'network':
      return fr.errorNetwork;
    case 'config':
      return fr.errorConfig;
    default:
      return fr.errorServer;
  }
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.kind === 'unauthorized';
}
