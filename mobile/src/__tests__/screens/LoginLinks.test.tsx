import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import LoginScreen from '../../app/login';
import LegalRoute from '../../app/legal';
import TermsRoute from '../../app/terms';
import { fr } from '../../i18n/fr';

jest.mock('../../config/env', () => ({ API_URL: 'https://api.example.test', ANDROID_CLIENT_ID: 'id' }));
jest.mock('expo-web-browser', () => ({ maybeCompleteAuthSession: jest.fn() }));
jest.mock('expo-auth-session/providers/google', () => ({ useIdTokenAuthRequest: () => [{}, null, jest.fn()] }));

describe('liens de la page de connexion', () => {
  it('ouvre les conditions et les mentions légales sans être connecté', async () => {
    await render(<LoginScreen />);
    await fireEvent.press(screen.getByTestId('login-terms'));
    expect(router.push).toHaveBeenLastCalledWith('/terms');
    await fireEvent.press(screen.getByTestId('login-legal'));
    expect(router.push).toHaveBeenLastCalledWith('/legal');
  });

  it('affiche les deux textes', async () => {
    await render(<TermsRoute />);
    expect(screen.getByText(fr.help.terms[0].title)).toBeTruthy();
    await render(<LegalRoute />);
    expect(screen.getByText(fr.help.legal[0].title)).toBeTruthy();
  });
});
