import { router } from 'expo-router';
import { clearOfflineDataForCurrentUser } from '../../offline/clear';
import { clearSession } from '../../services/session';
import { routes } from '../../navigation/routes';

/** Déconnexion volontaire : cache local effacé (avant la session, dont il faut l'identité), puis session. */
export async function logout() {
  await clearOfflineDataForCurrentUser();
  await clearSession();
  router.replace(routes.login);
}
