import { useCallback, useEffect, useState } from 'react';
import Storage from 'expo-sqlite/kv-store';

/** Préférences de notifications : simples réglages locaux, rangés dans le stockage clé-valeur. */
export type NotificationKey = 'answers' | 'documents' | 'reminders' | 'studentLife' | 'admin';
export const NOTIFICATION_KEYS: NotificationKey[] = ['answers', 'documents', 'reminders', 'studentLife', 'admin'];

export type NotificationPreferences = Record<NotificationKey, boolean>;

const STORAGE_KEY = 'notification-preferences';
const DEFAULTS: NotificationPreferences = { answers: true, documents: true, reminders: false, studentLife: false, admin: false };

export async function loadNotificationPreferences(): Promise<NotificationPreferences> {
  try {
    const raw = await Storage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<NotificationPreferences>;
    return {
      answers: parsed.answers ?? DEFAULTS.answers,
      documents: parsed.documents ?? DEFAULTS.documents,
      reminders: parsed.reminders ?? DEFAULTS.reminders,
      studentLife: parsed.studentLife ?? DEFAULTS.studentLife,
      admin: parsed.admin ?? DEFAULTS.admin,
    };
  } catch {
    return DEFAULTS;
  }
}

export async function saveNotificationPreferences(prefs: NotificationPreferences): Promise<void> {
  try {
    await Storage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Non persisté : le réglage reste appliqué pour la session.
  }
}

export function useNotificationPreferences() {
  const [prefs, setPrefs] = useState<NotificationPreferences>(DEFAULTS);
  useEffect(() => {
    let active = true;
    void loadNotificationPreferences().then((loaded) => {
      if (active) setPrefs(loaded);
    });
    return () => {
      active = false;
    };
  }, []);
  const toggle = useCallback((key: NotificationKey) => {
    setPrefs((current) => {
      const next = { ...current, [key]: !current[key] };
      void saveNotificationPreferences(next);
      return next;
    });
  }, []);
  return { prefs, toggle };
}
