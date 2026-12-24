import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { router, useLocalSearchParams } from 'expo-router';
import StartScreen from '../../app/index';
import OnboardingStep from '../../app/onboarding/[step]';
import { logout } from '../../features/profile/logout';
import { fr } from '../../i18n/fr';
import { clearSession } from '../../services/session';

describe('démarrage de l’application', () => {
  it('session présente : ouvre le chat via /loading, sans splash ni onboarding', async () => {
    await SecureStore.setItemAsync('accessToken', 'token');
    await render(<StartScreen />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/loading'));
    expect(screen.queryByText(`${fr.splashButton} →`)).toBeNull();
  });

  it('pas de session, première ouverture : affiche le splash', async () => {
    await render(<StartScreen />);
    expect(await screen.findByText(`${fr.splashButton} →`)).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('pas de session, onboarding déjà vu : ouvre la connexion', async () => {
    await SecureStore.setItemAsync('onboardingSeen', '1');
    await render(<StartScreen />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(screen.queryByText(`${fr.splashButton} →`)).toBeNull();
  });

  it('la dernière étape de l’onboarding le marque comme vu puis ouvre la connexion', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ step: '4' });
    await render(<OnboardingStep />);
    await fireEvent.press(screen.getByLabelText(fr.splashButton));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(await SecureStore.getItemAsync('onboardingSeen')).toBe('1');
  });

  it('après une déconnexion volontaire : connexion, et l’ouverture suivante ne repasse pas par le splash', async () => {
    await SecureStore.setItemAsync('onboardingSeen', '1');
    await SecureStore.setItemAsync('accessToken', 'token');
    await SecureStore.setItemAsync('userId', 'u1');
    await logout();
    expect(router.replace).toHaveBeenLastCalledWith('/login');

    jest.mocked(router.replace).mockClear();
    await render(<StartScreen />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
  });

  it('une session expirée (401) ne réinitialise pas l’onboarding', async () => {
    await SecureStore.setItemAsync('onboardingSeen', '1');
    await SecureStore.setItemAsync('accessToken', 'token');
    await clearSession();
    expect(await SecureStore.getItemAsync('onboardingSeen')).toBe('1');
  });
});
