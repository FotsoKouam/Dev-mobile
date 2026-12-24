import NetInfo, { useNetInfo } from '@react-native-community/netinfo';

// Pas de requêtes de joignabilité vers des services tiers : on se fie à l'état de connexion de l'appareil.
NetInfo.configure({ reachabilityShouldRun: () => false });

/** true tant que l'appareil n'est pas explicitement hors ligne (état inconnu = en ligne). */
export function useIsOnline(): boolean {
  const { isConnected } = useNetInfo();
  return isConnected !== false;
}
