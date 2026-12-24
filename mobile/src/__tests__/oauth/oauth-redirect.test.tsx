import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { isOAuthRedirect, redirectSystemPath } from '../../app/+native-intent';

jest.mock('../../config/env', () => ({
  API_URL: 'https://api.example.test',
  ANDROID_CLIENT_ID: 'android-client-id',
}));

jest.mock('expo-web-browser', () => ({ maybeCompleteAuthSession: jest.fn() }));

const mockAuthState: { response: unknown } = { response: null };
jest.mock('expo-auth-session/providers/google', () => ({
  useIdTokenAuthRequest: jest.fn(() => [{}, mockAuthState.response, jest.fn()]),
}));

const CODE = 'fake-auth-code';
const RETURNS = [
  `com.campusia.app:/oauthredirect?state=abc&code=${CODE}&scope=email`,
  `mobile:///oauthredirect?state=abc&code=${CODE}`,
  `/oauthredirect?code=${CODE}`,
  'oauthredirect',
];

describe('+native-intent : retour OAuth', () => {
  it.each(RETURNS)('reconnaît %s comme un retour OAuth', (path) => {
    expect(isOAuthRedirect(path)).toBe(true);
  });

  it.each(['/login', '/chat/42', 'com.campusia.app://conversations', '/oauthredirect-like'])(
    'ne touche pas aux autres liens (%s)',
    (path) => {
      expect(isOAuthRedirect(path)).toBe(false);
      expect(redirectSystemPath({ path, initial: false })).toBe(path);
    },
  );

  it.each(RETURNS)('app ouverte : le routeur ignore %s (reste sur l’écran courant)', (path) => {
    expect(redirectSystemPath({ path, initial: false })).toBeNull();
  });

  it('démarrage à froid sur un retour OAuth : renvoie vers /login', () => {
    expect(redirectSystemPath({ path: RETURNS[0], initial: true })).toBe('/login');
  });

  it('ne journalise jamais l’URL de retour', () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
      jest.spyOn(console, m).mockImplementation(() => {}),
    );
    RETURNS.forEach((path) => {
      redirectSystemPath({ path, initial: false });
      redirectSystemPath({ path, initial: true });
    });
    spies.forEach((s) => {
      expect(s).not.toHaveBeenCalled();
      s.mockRestore();
    });
  });
});

describe('LoginScreen : flux complet après le retour Google', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    (globalThis as { fetch: unknown }).fetch = fetchMock;
  });

  it('envoie l’id_token à POST /api/auth/google, enregistre la session puis va sur /loading', async () => {
    mockAuthState.response = { type: 'success', params: { id_token: 'google-id-token' } };
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        accessToken: 'access-1',
        refreshToken: 'refresh-1',
        user: { id: 'u1', email: 'camille@example.test', firstName: 'Camille', lastName: 'Martin' },
        permissions: [],
      }),
    });
    const { default: LoginScreen } = require('../../app/login');
    const { router } = require('expo-router');

    await render(<LoginScreen />);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/loading'));
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.example.test/api/auth/google');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ idToken: 'google-id-token' });
    expect(await SecureStore.getItemAsync('accessToken')).toBe('access-1');
    expect(await SecureStore.getItemAsync('refreshToken')).toBe('refresh-1');
  });
});
