import { AppState, Platform } from 'react-native';
import { getStrings } from '../i18n';
import { loadNotificationPreferences, type NotificationKey } from '../features/profile/notification-preferences';

/**
 * Notifications locales (aucun serveur de notifications) : elles sont créées par le téléphone lui-même
 * quand une réponse arrive ou qu'un nouveau document apparaît. Rien n'est envoyé hors de l'appareil
 * et le contenu des réponses n'y figure jamais (écran verrouillé).
 */

/** Ce que l'appli utilise de « expo-notifications » : le module est chargé seulement s'il est installé. */
export interface NotificationsModule {
  setNotificationHandler(handler: { handleNotification: () => Promise<Record<string, boolean>> }): void;
  setNotificationChannelAsync(id: string, channel: { name: string; importance: number }): Promise<unknown>;
  getPermissionsAsync(): Promise<{ granted: boolean }>;
  requestPermissionsAsync(): Promise<{ granted: boolean }>;
  scheduleNotificationAsync(request: {
    content: { title: string; body: string; data?: Record<string, string> };
    trigger: null;
  }): Promise<string>;
  addNotificationResponseReceivedListener(
    listener: (response: { notification: { request: { content: { data?: Record<string, unknown> } } } }) => void,
  ): { remove(): void };
  getLastNotificationResponseAsync(): Promise<{ notification: { request: { content: { data?: Record<string, unknown> } } } } | null>;
  AndroidImportance: { DEFAULT: number };
}

let cached: NotificationsModule | null | undefined;

export function loadNotificationsModule(): NotificationsModule | null {
  if (cached !== undefined) return cached;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cached = require('expo-notifications') as NotificationsModule;
  } catch {
    cached = null;
  }
  return cached;
}

export function resetNotificationsModuleForTests(): void {
  cached = undefined;
}

const CHANNEL_ID = 'default';

/** Réglage au démarrage : bannière visible même appli ouverte, canal Android. À appeler une seule fois. */
export async function setupNotifications(): Promise<void> {
  const mod = loadNotificationsModule();
  if (!mod) return;
  try {
    mod.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
    });
    if (Platform.OS === 'android') {
      await mod.setNotificationChannelAsync(CHANNEL_ID, { name: getStrings().notificationsTitle, importance: mod.AndroidImportance.DEFAULT });
    }
  } catch {
    // Notifications indisponibles (ex. Expo Go sans le module natif) : l'appli fonctionne sans.
  }
}

/** Demande l'autorisation une seule fois, quand au moins un réglage est actif. */
export async function ensureNotificationPermission(): Promise<boolean> {
  const mod = loadNotificationsModule();
  if (!mod) return false;
  try {
    const current = await mod.getPermissionsAsync();
    if (current.granted) return true;
    return (await mod.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

async function enabled(key: NotificationKey): Promise<boolean> {
  return (await loadNotificationPreferences())[key];
}

async function show(title: string, body: string, data: Record<string, string>): Promise<void> {
  const mod = loadNotificationsModule();
  if (!mod) return;
  try {
    if (!(await mod.getPermissionsAsync()).granted) return;
    await mod.scheduleNotificationAsync({ content: { title, body, data }, trigger: null });
  } catch {
    // Une notification manquée ne doit jamais gêner la synchronisation.
  }
}

/** Réponse reçue pendant que l'appli n'est pas à l'écran (réglage « Nouvelles réponses »). */
export async function notifyAnswerReady(conversationId: string): Promise<void> {
  if (AppState.currentState === 'active' || !(await enabled('answers'))) return;
  const t = getStrings();
  await show(t.notificationAnswerTitle, t.notificationAnswerBody, { kind: 'answer', conversationId });
}

/** Nouveaux documents trouvés lors d'une synchronisation (réglage « Documents ajoutés »). */
export async function notifyDocumentsAdded(count: number): Promise<void> {
  if (count <= 0 || !(await enabled('documents'))) return;
  const t = getStrings();
  await show(t.notificationDocumentsTitle, t.notificationDocumentsBody(count), { kind: 'documents' });
}
