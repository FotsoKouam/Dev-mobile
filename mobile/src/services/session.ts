import * as SecureStore from 'expo-secure-store';

// Clés du stockage sécurisé. Les valeurs (jetons notamment) ne sont jamais journalisées.
const KEYS = {
  accessToken: 'accessToken',
  refreshToken: 'refreshToken',
  userName: 'userName',
  userEmail: 'userEmail',
} as const;

export interface SessionUser {
  name: string;
  email: string;
}

export async function getAccessToken(): Promise<string | null> {
  const token = await SecureStore.getItemAsync(KEYS.accessToken);
  return token ? token : null;
}

export async function getSessionUser(): Promise<SessionUser> {
  const [name, email] = await Promise.all([
    SecureStore.getItemAsync(KEYS.userName),
    SecureStore.getItemAsync(KEYS.userEmail),
  ]);
  return { name: name ?? '', email: email ?? '' };
}

interface LoginPayload {
  accessToken?: string;
  refreshToken?: string;
  user?: { firstName?: string | null; lastName?: string | null; email?: string | null };
}

/** Enregistre la session renvoyée par POST /api/auth/google. */
export async function saveSession(data: LoginPayload): Promise<void> {
  const name = [data.user?.firstName, data.user?.lastName].filter(Boolean).join(' ');
  await Promise.all([
    SecureStore.setItemAsync(KEYS.accessToken, data.accessToken ?? ''),
    SecureStore.setItemAsync(KEYS.refreshToken, data.refreshToken ?? ''),
    SecureStore.setItemAsync(KEYS.userName, name),
    SecureStore.setItemAsync(KEYS.userEmail, data.user?.email ?? ''),
  ]);
}

export async function clearSession(): Promise<void> {
  await Promise.all(Object.values(KEYS).map((k) => SecureStore.deleteItemAsync(k)));
}
