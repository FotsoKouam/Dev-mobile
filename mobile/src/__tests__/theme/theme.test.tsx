import React from 'react';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import Storage from 'expo-sqlite/kv-store';
import { ConversationsView } from '../../features/conversations/ConversationsView';
import { SettingsScreen } from '../../features/profile/SettingsScreen';
import { useColorScheme } from '../../hooks/use-color-scheme';
import { fr } from '../../i18n/fr';
import { darkPalette, lightPalette, type Palette } from '../../theme/campus';
import {
  __resetThemeForTests,
  getThemePreference,
  loadThemePreference,
  setThemePreference,
} from '../../theme/theme';

jest.mock('../../hooks/use-color-scheme', () => ({ useColorScheme: jest.fn(() => 'light') }));
const systemScheme = jest.mocked(useColorScheme);

// ── Contraste WCAG 2.x ───────────────────────────────────────────────────────
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Couples texte / fond réellement utilisés par les écrans. */
const TEXT_PAIRS: [keyof Palette, keyof Palette][] = [
  ['text', 'background'],
  ['text', 'surface'],
  ['text', 'cream'],
  ['textMuted', 'background'],
  ['textMuted', 'surface'],
  ['textMuted', 'cream'],
  ['textMuted', 'splashBg'],
  ['textBody', 'background'],
  ['textBody', 'splashBg'],
  ['brand', 'background'],
  ['brand', 'surface'],
  ['brand', 'tagBg'],
  ['brand', 'splashBg'],
  ['onNavy', 'navy'],
  ['onNavy', 'navyMid'],
  ['onNavyMuted', 'navy'],
  ['onNavyMuted', 'navyMid'],
  ['onNavy', 'panel'],
  ['onNavyMuted', 'panel'],
  ['onNavy', 'panelActive'],
  ['accentText', 'surface'],
  ['accentText', 'background'],
  ['dangerText', 'surface'],
  ['dangerText', 'background'],
  ['warningText', 'warningBg'],
  ['warningText', 'accentSoft'],
];

describe('Palettes', () => {
  it('ont exactement les mêmes clés', () => {
    expect(Object.keys(darkPalette).sort()).toEqual(Object.keys(lightPalette).sort());
  });

  it.each([
    ['sombre', darkPalette],
    ['claire', lightPalette],
  ])('palette %s : tout texte atteint 4,5:1 (WCAG AA)', (_name, palette) => {
    const failures = TEXT_PAIRS.map(([fg, bg]) => [fg, bg, contrast(palette[fg], palette[bg])] as const).filter(
      ([, , ratio]) => ratio < 4.5,
    );
    expect(failures).toEqual([]);
  });
});

describe('Apparence', () => {
  it('Paramètres : choix Clair / Sombre / Système, Système par défaut', async () => {
    await render(<SettingsScreen />);
    expect(screen.getByText(fr.appearanceNames.system)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('settings-appearance'));
    expect(screen.getByText(fr.settingsAppearanceChoose)).toBeTruthy();
    for (const key of ['light', 'dark', 'system'] as const) {
      expect(screen.getByTestId(`appearance-sheet-${key}`)).toBeTruthy();
    }
    expect(screen.getByTestId('appearance-sheet-system').props.accessibilityState).toMatchObject({ checked: true });
  });

  it('choix persistant : enregistré dans le stockage non sensible et relu au lancement', async () => {
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByTestId('settings-appearance'));
    await fireEvent.press(screen.getByTestId('appearance-sheet-dark'));

    expect(await screen.findByText(fr.appearanceNames.dark)).toBeTruthy();
    expect(await Storage.getItem('appearance')).toBe('dark');

    // Redémarrage : l'état mémoire repart de « Système », la préférence est relue.
    __resetThemeForTests();
    expect(getThemePreference()).toBe('system');
    await loadThemePreference();
    expect(getThemePreference()).toBe('dark');
  });

  it('thème sombre appliqué immédiatement aux écrans', async () => {
    await render(
      <ConversationsView
        conversations={[]}
        folders={[]}
        online
        onOpenConversation={jest.fn()}
        onNewConversation={jest.fn()}
        onCreateFolder={jest.fn()}
      />,
    );
    const titleColor = () => StyleSheet.flatten(screen.getByRole('header', { name: fr.conversationsTitle }).props.style).color;
    const emptyColor = () => StyleSheet.flatten(screen.getByText(fr.conversationsEmpty).props.style).color;
    expect(titleColor()).toBe(lightPalette.brand);

    await act(async () => setThemePreference('dark'));
    expect(titleColor()).toBe(darkPalette.brand);
    expect(emptyColor()).toBe(darkPalette.textMuted);

    await act(async () => setThemePreference('light'));
    expect(titleColor()).toBe(lightPalette.brand);
  });

  it('« Système » suit le réglage du téléphone ; Clair l’emporte sur un téléphone en sombre', async () => {
    systemScheme.mockReturnValue('dark');
    const view = () => (
      <ConversationsView
        conversations={[]}
        folders={[]}
        online
        onOpenConversation={jest.fn()}
        onNewConversation={jest.fn()}
        onCreateFolder={jest.fn()}
      />
    );
    const { rerender } = await render(view());
    const titleColor = () => StyleSheet.flatten(screen.getByRole('header', { name: fr.conversationsTitle }).props.style).color;
    expect(getThemePreference()).toBe('system');
    expect(titleColor()).toBe(darkPalette.brand);

    systemScheme.mockReturnValue('light');
    await rerender(view());
    expect(titleColor()).toBe(lightPalette.brand);

    systemScheme.mockReturnValue('dark');
    await act(async () => setThemePreference('light'));
    expect(titleColor()).toBe(lightPalette.brand);
  });
});
