import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { loadNotificationPreferences } from '../features/profile/notification-preferences';
import { routes } from '../navigation/routes';
import { ensureNotificationPermission, loadNotificationsModule, setupNotifications } from './notifier';

type TapData = Record<string, unknown> | undefined;

/** Où mène un clic sur une notification : la conversation concernée, ou la liste des documents. */
export function destinationFor(data: TapData) {
  if (data?.kind === 'answer' && typeof data.conversationId === 'string') return routes.chatConversation(data.conversationId);
  if (data?.kind === 'documents') return routes.documents;
  return null;
}

/**
 * Monté une fois dans l'espace connecté : prépare les notifications, demande l'autorisation si un réglage
 * est actif, et ouvre la bonne page au clic (appli ouverte, en arrière-plan ou fermée).
 */
export function useNotifications(): void {
  const router = useRouter();

  useEffect(() => {
    void (async () => {
      await setupNotifications();
      const prefs = await loadNotificationPreferences();
      if (prefs.answers || prefs.documents) await ensureNotificationPermission();
    })();
  }, []);

  useEffect(() => {
    const mod = loadNotificationsModule();
    if (!mod) return;
    const open = (data: TapData) => {
      const destination = destinationFor(data);
      if (destination) router.push(destination);
    };
    let active = true;
    void mod
      .getLastNotificationResponseAsync()
      .then((response) => {
        if (active && response) open(response.notification.request.content.data);
      })
      .catch(() => undefined);
    const subscription = mod.addNotificationResponseReceivedListener((response) => open(response.notification.request.content.data));
    return () => {
      active = false;
      subscription.remove();
    };
  }, [router]);
}
