import { useSyncExternalStore } from 'react';
import { StyleSheet } from 'react-native';
import Storage from 'expo-sqlite/kv-store';
import { useColorScheme } from '../hooks/use-color-scheme';
import { darkPalette, lightPalette, type Palette } from './campus';

/**
 * Apparence : Clair, Sombre ou Système (défaut, suit le téléphone).
 * Le choix est une préférence non sensible : il est rangé dans le stockage clé-valeur
 * d'expo-sqlite (pas dans expo-secure-store), relu au lancement et appliqué tout de suite
 * à toute l'application.
 */
export type ThemePreference = 'light' | 'dark' | 'system';
export type ColorScheme = 'light' | 'dark';
export const THEME_PREFERENCES: ThemePreference[] = ['light', 'dark', 'system'];

const STORAGE_KEY = 'appearance';

let preference: ThemePreference = 'system';
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  listeners.forEach((l) => l());
}

function isPreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function getThemePreference(): ThemePreference {
  return preference;
}

/** Change l'apparence, l'applique immédiatement et la mémorise. */
export async function setThemePreference(next: ThemePreference): Promise<void> {
  if (next !== preference) {
    preference = next;
    emit();
  }
  try {
    await Storage.setItem(STORAGE_KEY, next);
  } catch {
    // Préférence non persistée : elle reste appliquée pour la session.
  }
}

/** Relit l'apparence mémorisée au démarrage (Système par défaut). */
export async function loadThemePreference(): Promise<void> {
  try {
    const stored = await Storage.getItem(STORAGE_KEY);
    if (isPreference(stored) && stored !== preference) {
      preference = stored;
      emit();
    }
  } catch {
    // Lecture impossible : on garde « Système ».
  }
}

/** Préférence courante (réactive). */
export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(subscribe, getThemePreference, getThemePreference);
}

export function resolveScheme(pref: ThemePreference, system: string | null | undefined): ColorScheme {
  if (pref === 'system') return system === 'dark' ? 'dark' : 'light';
  return pref;
}

export interface Theme {
  scheme: ColorScheme;
  preference: ThemePreference;
  colors: Palette;
}

/** Thème actif : `const { colors } = useTheme();`. */
export function useTheme(): Theme {
  const pref = useThemePreference();
  const system = useColorScheme();
  const scheme = resolveScheme(pref, system);
  return { scheme, preference: pref, colors: scheme === 'dark' ? darkPalette : lightPalette };
}

/** Forme acceptée par StyleSheet.create. */
type Styles = Parameters<typeof StyleSheet.create>[0];

/**
 * Feuille de styles dépendant du thème, créée une fois par palette :
 * `const useStyles = makeStyles((c) => ({ box: { backgroundColor: c.surface } }));`
 * puis `const styles = useStyles();` dans le composant.
 */
export function makeStyles<S extends Styles>(factory: (colors: Palette) => S & Styles): () => Readonly<S> {
  const cache = new Map<Palette, Readonly<S>>();
  return function useStyles(): Readonly<S> {
    const { colors } = useTheme();
    const cached = cache.get(colors);
    if (cached) return cached;
    const created = StyleSheet.create<S>(factory(colors));
    cache.set(colors, created);
    return created;
  };
}

/** Réservé aux tests : revient à « Système » sans toucher au stockage. */
export function __resetThemeForTests() {
  preference = 'system';
  emit();
}
