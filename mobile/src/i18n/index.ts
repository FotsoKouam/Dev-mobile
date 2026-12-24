import { useSyncExternalStore } from 'react';
import * as SecureStore from 'expo-secure-store';
import { en } from './en';
import { fr } from './fr';

export type Strings = typeof fr;
export type Language = 'fr' | 'en';
export const LANGUAGES: Language[] = ['fr', 'en'];

const DICTIONARIES: Record<Language, Strings> = { fr, en };
const STORAGE_KEY = 'language';

let current: Language = 'fr';
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function isLanguage(value: unknown): value is Language {
  return value === 'fr' || value === 'en';
}

export function getLanguage(): Language {
  return current;
}

/** Textes de la langue courante, pour le code hors composant (gestionnaires, services). */
export function getStrings(): Strings {
  return DICTIONARIES[current];
}

/** Change la langue, la mémorise et re-rend tous les composants qui utilisent useT(). */
export async function setLanguage(language: Language): Promise<void> {
  if (language !== current) {
    current = language;
    listeners.forEach((l) => l());
  }
  try {
    await SecureStore.setItemAsync(STORAGE_KEY, language);
  } catch {
    // Préférence non persistée : la langue reste appliquée pour la session.
  }
}

/** Relit la langue mémorisée au démarrage (français par défaut). */
export async function loadLanguage(): Promise<void> {
  try {
    const stored = await SecureStore.getItemAsync(STORAGE_KEY);
    if (isLanguage(stored) && stored !== current) {
      current = stored;
      listeners.forEach((l) => l());
    }
  } catch {
    // Lecture impossible : on garde le français.
  }
}

/** Langue courante (réactive). */
export function useLanguage(): Language {
  return useSyncExternalStore(subscribe, getLanguage, getLanguage);
}

/** Textes de la langue courante (réactif) : `const t = useT();` puis `t.cle`. */
export function useT(): Strings {
  return DICTIONARIES[useLanguage()];
}

/** Réservé aux tests : revient au français sans toucher au stockage. */
export function __resetLanguageForTests() {
  current = 'fr';
  listeners.forEach((l) => l());
}
