import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { clearSession } from '../services/session';

/** 401 : efface la session et renvoie vers /login avec le motif « session expirée ». */
export function useSessionExpired(): () => Promise<void> {
  const router = useRouter();
  return useCallback(async () => {
    await clearSession();
    router.replace({ pathname: '/login', params: { reason: 'expired' } });
  }, [router]);
}
