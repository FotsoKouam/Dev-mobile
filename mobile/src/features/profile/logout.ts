import { router } from 'expo-router';
import { clearSession } from '../../services/session';
import { routes } from '../../navigation/routes';

export async function logout() {
  await clearSession();
  router.replace(routes.login);
}
