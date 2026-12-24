import { useEffect } from 'react';
import { useIsOnline } from '../hooks/use-network-status';
import { useSessionExpired } from '../hooks/use-session-expired';
import { registerSessionExpiredHandler, syncNow } from './sync';

/**
 * Monté une fois dans l'espace connecté : synchronise au démarrage et à chaque retour du réseau
 * (liste, historiques récemment ouverts, puis file d'attente). Hors ligne : rien n'est appelé.
 */
export function useOfflineSync(): void {
  const online = useIsOnline();
  const onSessionExpired = useSessionExpired();

  useEffect(() => registerSessionExpiredHandler(onSessionExpired), [onSessionExpired]);

  useEffect(() => {
    if (online) void syncNow();
  }, [online]);
}
