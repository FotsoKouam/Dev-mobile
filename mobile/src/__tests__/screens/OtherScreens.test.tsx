import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { LoadingScreen } from '../../features/loading/LoadingScreen';
import { HelpScreen } from '../../features/profile/HelpScreen';
import { SettingsScreen } from '../../features/profile/SettingsScreen';
import { fr } from '../../i18n/fr';
import { en } from '../../i18n/en';

describe('Paramètres', () => {
  it('affiche les rubriques (sans « Compte », « Notifications » ni « Stockage ») et déconnecte', async () => {
    await SecureStore.setItemAsync('accessToken', 'x');
    await render(<SettingsScreen />);
    for (const label of [fr.settingsAppearance, fr.settingsLanguage, fr.settingsHelp]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    for (const removed of ['Compte', 'Notifications', 'Stockage']) {
      expect(screen.queryByText(removed)).toBeNull();
    }
    await fireEvent.press(screen.getByTestId('logout'));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(await SecureStore.getItemAsync('accessToken')).toBeNull();
  });

  it('affiche le nom et l’email sans lien vers une page profil', async () => {
    await SecureStore.setItemAsync('userName', 'Camille Martin');
    await SecureStore.setItemAsync('userEmail', 'camille@example.test');
    await render(<SettingsScreen />);
    await fireEvent.press(await screen.findByText('Camille Martin'));
    expect(screen.getByText('camille@example.test')).toBeTruthy();
    expect(router.navigate).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('ouvre l’aide ; aucun lien vers les notifications', async () => {
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByLabelText(fr.settingsHelp));
    expect(router.push).toHaveBeenCalledWith('/profile/help');
    expect(router.push).toHaveBeenCalledTimes(1);
  });

  it('passe l’application en anglais puis revient en français, et mémorise le choix', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render(<SettingsScreen />);
    expect(screen.getByText(fr.languageNames.fr)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('settings-language'));
    const buttons = alert.mock.calls[0][2] ?? [];
    expect(buttons.map((b) => b.text)).toEqual(['Français', 'English', fr.cancel]);
    await act(async () => buttons[1].onPress?.());

    expect(await screen.findByText(en.settingsTitle)).toBeTruthy();
    expect(screen.getByText(en.logout)).toBeTruthy();
    expect(screen.getByText('English')).toBeTruthy();
    expect(await SecureStore.getItemAsync('language')).toBe('en');

    await fireEvent.press(screen.getByTestId('settings-language'));
    const again = alert.mock.calls[1][2] ?? [];
    await act(async () => again[0].onPress?.());
    expect(await screen.findByText(fr.settingsTitle)).toBeTruthy();
    expect(await SecureStore.getItemAsync('language')).toBe('fr');
  });
});

describe('Aide', () => {
  it('liste les rubriques d’aide', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render(<HelpScreen />);
    for (const label of [fr.helpGuide, fr.helpFaq, fr.helpContact, fr.helpTerms, fr.helpLegal]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    await fireEvent.press(screen.getByLabelText(fr.helpFaq));
    expect(alert).toHaveBeenCalledWith(fr.comingSoonTitle, fr.comingSoonBody);
  });
});

describe('Chargement', () => {
  it('affiche les textes puis ouvre le chat si une session existe', async () => {
    await SecureStore.setItemAsync('accessToken', 'x');
    await render(<LoadingScreen />);
    expect(screen.getByText(fr.loadingTitle)).toBeTruthy();
    expect(screen.getByText(fr.loadingBody)).toBeTruthy();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/chat'));
  });

  it('renvoie vers la connexion sans session', async () => {
    await render(<LoadingScreen />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
  });
});
