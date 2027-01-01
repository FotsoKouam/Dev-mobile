import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { LoadingScreen } from '../../features/loading/LoadingScreen';
import { HelpScreen } from '../../features/profile/HelpScreen';
import { NotificationsScreen } from '../../features/profile/NotificationsScreen';
import { ProfileScreen } from '../../features/profile/ProfileScreen';
import { SettingsScreen } from '../../features/profile/SettingsScreen';
import { fr } from '../../i18n/fr';
import { en } from '../../i18n/en';

describe('Paramètres', () => {
  it('affiche les rubriques (Compte, Notifications, Apparence, Langue, Stockage, Aide) et déconnecte', async () => {
    await SecureStore.setItemAsync('accessToken', 'x');
    await render(<SettingsScreen />);
    for (const label of [fr.settingsAccount, fr.settingsNotifications, fr.settingsStorage, fr.settingsAppearance, fr.settingsLanguage, fr.settingsHelp]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    await fireEvent.press(screen.getByTestId('logout'));
    await fireEvent.press(await screen.findByText(fr.logoutConfirm));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(await SecureStore.getItemAsync('accessToken')).toBeNull();
  });

  it('affiche le nom et l’email ; le bloc ouvre « Mon Profil »', async () => {
    await SecureStore.setItemAsync('userName', 'Camille Martin');
    await SecureStore.setItemAsync('userEmail', 'camille@example.test');
    await render(<SettingsScreen />);
    await fireEvent.press(await screen.findByText('Camille Martin'));
    expect(screen.getByText('camille@example.test')).toBeTruthy();
    expect(router.push).toHaveBeenCalledWith('/profile?from=settings');
  });

  it('ouvre l’aide', async () => {
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByLabelText(fr.settingsHelp));
    expect(router.push).toHaveBeenCalledWith('/profile/help');
  });

  it('passe l’application en anglais puis revient en français, et mémorise le choix', async () => {
    await render(<SettingsScreen />);
    expect(screen.getByText(fr.languageNames.fr)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('settings-language'));
    await fireEvent.press(screen.getByTestId('language-sheet-en'));

    expect(await screen.findByText(en.settingsTitle)).toBeTruthy();
    expect(screen.getByText(en.logout)).toBeTruthy();
    expect(screen.getByText('English')).toBeTruthy();
    expect(await SecureStore.getItemAsync('language')).toBe('en');

    await fireEvent.press(screen.getByTestId('settings-language'));
    await fireEvent.press(screen.getByTestId('language-sheet-fr'));
    expect(await screen.findByText(fr.settingsTitle)).toBeTruthy();
    expect(await SecureStore.getItemAsync('language')).toBe('fr');
  });
});

describe('Aide', () => {
  it('liste les rubriques d’aide', async () => {
    await render(<HelpScreen />);
    for (const label of [fr.helpGuide, fr.helpFaq, fr.helpContact, fr.helpTerms, fr.helpLegal]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    for (const [label, path] of [
      [fr.helpGuide, '/profile/help-guide'],
      [fr.helpFaq, '/profile/help-faq'],
      [fr.helpContact, '/profile/help-contact'],
      [fr.helpTerms, '/profile/help-terms'],
      [fr.helpLegal, '/profile/help-legal'],
    ]) {
      await fireEvent.press(screen.getByLabelText(label));
      expect(router.push).toHaveBeenLastCalledWith(path);
    }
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

describe('Notifications', () => {
  it('affiche un interrupteur par type et le bascule', async () => {
    await render(<NotificationsScreen />);
    expect(screen.getByText(fr.notificationsAnswers)).toBeTruthy();
    expect(screen.getByText(fr.notificationsDocuments)).toBeTruthy();
    expect(screen.getByText(fr.notificationsReminders)).toBeTruthy();
    expect(screen.getByTestId('notification-reminders').props.value).toBe(false);
    await fireEvent(screen.getByTestId('notification-reminders'), 'valueChange', true);
    await waitFor(() => expect(screen.getByTestId('notification-reminders').props.value).toBe(true));
  });

  it('ouvre la page depuis les paramètres', async () => {
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByTestId('settings-notifications'));
    expect(router.push).toHaveBeenCalledWith('/profile/notifications');
  });
});

describe('Mon Profil', () => {
  it('affiche les accès rapides et ouvre préférences et aide', async () => {
    await render(<ProfileScreen />);
    for (const label of [fr.profileSpaces, fr.profileDownloads, fr.profilePreferences, fr.profileHelp]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    await fireEvent.press(screen.getByTestId('profile-preferences'));
    expect(router.push).toHaveBeenCalledWith('/profile/settings?from=profile');
    await fireEvent.press(screen.getByTestId('profile-help'));
    expect(router.push).toHaveBeenCalledWith('/profile/help');
    await fireEvent.press(screen.getByTestId('profile-downloads'));
    expect(router.navigate).toHaveBeenCalledWith('/documents');
  });
});

describe('Retour depuis Mon Profil / Paramètres', () => {
  const { useLocalSearchParams } = require('expo-router');
  afterEach(() => useLocalSearchParams.mockReturnValue({}));

  it('Mon Profil ouvert depuis Paramètres : le retour revient à Paramètres', async () => {
    useLocalSearchParams.mockReturnValue({ from: 'settings' });
    await render(<ProfileScreen />);
    await fireEvent.press(screen.getByLabelText(fr.back));
    expect(router.back).toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('Mon Profil ouvert depuis l’onglet : le retour va au chat', async () => {
    await render(<ProfileScreen />);
    await fireEvent.press(screen.getByLabelText(fr.back));
    expect(router.navigate).toHaveBeenCalledWith('/chat');
  });

  it('Paramètres ouverts depuis Mon Profil : le retour revient à Mon Profil', async () => {
    useLocalSearchParams.mockReturnValue({ from: 'profile' });
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByLabelText(fr.back));
    expect(router.back).toHaveBeenCalled();
  });
});

describe('confirmation de déconnexion', () => {
  it('ne déconnecte pas tant que l’utilisateur n’a pas confirmé, et annuler garde la session', async () => {
    await SecureStore.setItemAsync('accessToken', 'x');
    jest.clearAllMocks();
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByTestId('logout'));
    expect(await screen.findByText(fr.logoutConfirmTitle)).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
    expect(await SecureStore.getItemAsync('accessToken')).toBe('x');
    await fireEvent.press(screen.getByText(fr.cancel));
    expect(router.replace).not.toHaveBeenCalled();
    expect(await SecureStore.getItemAsync('accessToken')).toBe('x');
  });
});
