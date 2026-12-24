import * as SecureStore from 'expo-secure-store';
import { routes } from '../navigation/routes';
import { getAccessToken } from './session';
import type { Href } from 'expo-router';

// Indicateur non sensible, hors des clés de session : il survit à la déconnexion et au 401.
const ONBOARDING_SEEN_KEY = 'onboardingSeen';

export async function hasSeenOnboarding(): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(ONBOARDING_SEEN_KEY)) === '1';
  } catch {
    return false;
  }
}

export async function markOnboardingSeen(): Promise<void> {
  try {
    await SecureStore.setItemAsync(ONBOARDING_SEEN_KEY, '1');
  } catch {
    // Non mémorisé : l'onboarding sera simplement proposé à nouveau.
  }
}

/**
 * Écran de départ au lancement :
 * - session présente (jeton) → /loading, qui ouvre le chat ;
 * - pas de session, onboarding déjà vu → /login ;
 * - première ouverture → null (afficher le splash puis l'onboarding).
 */
export async function resolveStartRoute(): Promise<Href | null> {
  if (await getAccessToken()) return routes.loading;
  if (await hasSeenOnboarding()) return routes.login;
  return null;
}
