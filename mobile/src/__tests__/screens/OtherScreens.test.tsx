import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { CreateFolderScreen } from '../../features/conversations/CreateFolderScreen';
import { DocumentsScreen } from '../../features/documents/DocumentsScreen';
import { LoadingScreen } from '../../features/loading/LoadingScreen';
import { HelpScreen } from '../../features/profile/HelpScreen';
import { NotificationsScreen } from '../../features/profile/NotificationsScreen';
import { ProfileScreen } from '../../features/profile/ProfileScreen';
import { SettingsScreen } from '../../features/profile/SettingsScreen';
import { fr } from '../../i18n/fr';
import { resetFolders, useFolders } from '../../mocks/folders-store';
import { mockProfile } from '../../mocks/profile';
import { renderHook } from '@testing-library/react-native';

describe('Créer un dossier', () => {
  afterEach(() => resetFolders());

  it('refuse un nom vide', async () => {
    await render(<CreateFolderScreen />);
    await fireEvent.press(screen.getByTestId('folder-create'));
    expect(screen.getByText(fr.folderNameRequired)).toBeTruthy();
    expect(router.back).not.toHaveBeenCalled();
  });

  it('crée le dossier (mock) avec la couleur choisie puis revient', async () => {
    await render(<CreateFolderScreen />);
    await fireEvent.changeText(screen.getByTestId('folder-name'), 'Révisions Bac S 2025');
    await fireEvent.press(screen.getByLabelText(fr.folderColorA11y(fr.folderColorNames.green)));
    await fireEvent.press(screen.getByTestId('folder-create'));
    expect(router.back).toHaveBeenCalled();
    const { result } = await renderHook(() => useFolders());
    expect(result.current.map((f) => f.name)).toContain('Révisions Bac S 2025');
  });
});

describe('Documents', () => {
  it('liste et filtre les documents', async () => {
    await render(<DocumentsScreen />);
    expect(screen.getByText('Cours_Maths_TS.pdf')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText(fr.documentsSearch), 'physique');
    expect(screen.getByText('Physique_Chimie.pdf')).toBeTruthy();
    expect(screen.queryByText('Cours_Maths_TS.pdf')).toBeNull();
    await fireEvent.changeText(screen.getByLabelText(fr.documentsSearch), 'zzz');
    expect(screen.getByText(fr.documentsEmpty)).toBeTruthy();
  });
});

describe('Paramètres', () => {
  it('affiche les rubriques et déconnecte', async () => {
    await SecureStore.setItemAsync('accessToken', 'x');
    await render(<SettingsScreen />);
    for (const label of [fr.settingsAccount, fr.settingsNotifications, fr.settingsAppearance, fr.settingsLanguage, fr.settingsStorage, fr.settingsHelp]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    await fireEvent.press(screen.getByTestId('logout'));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(await SecureStore.getItemAsync('accessToken')).toBeNull();
  });

  it('ouvre les notifications', async () => {
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByLabelText(fr.settingsNotifications));
    expect(router.push).toHaveBeenCalledWith('/profile/notifications');
  });
});

describe('Mon profil', () => {
  it('affiche le nom de la session et les rubriques', async () => {
    await SecureStore.setItemAsync('userName', mockProfile.name);
    await render(<ProfileScreen />);
    expect(await screen.findByText(mockProfile.name)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText(fr.profilePreferences));
    expect(router.push).toHaveBeenCalledWith('/profile/settings');
  });
});

describe('Notifications', () => {
  it('bascule un interrupteur', async () => {
    await render(<NotificationsScreen />);
    const sw = screen.getByTestId('switch-reminders');
    expect(sw.props.value).toBe(false);
    await fireEvent(sw, 'valueChange', true);
    expect(screen.getByTestId('switch-reminders').props.value).toBe(true);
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
