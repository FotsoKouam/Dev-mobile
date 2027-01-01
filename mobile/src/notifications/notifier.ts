import { AppState, Platform } from 'react-native';
import { getStrings } from '../i18n';
import { loadNotificationPreferences, type NotificationKey } from '../features/profile/notification-preferences';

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
  }
}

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
  }
}

export async function notifyAnswerReady(conversationId: string): Promise<void> {
  if (AppState.currentState === 'active' || !(await enabled('answers'))) return;
  const t = getStrings();
  await show(t.notificationAnswerTitle, t.notificationAnswerBody, { kind: 'answer', conversationId });
}

export async function notifyDocumentsAdded(count: number): Promise<void> {
  if (count <= 0 || !(await enabled('documents'))) return;
  const t = getStrings();
  await show(t.notificationDocumentsTitle, t.notificationDocumentsBody(count), { kind: 'documents' });
}
