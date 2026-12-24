import { Alert } from 'react-native';
import { getStrings } from '../i18n';

/** Fonctionnalité affichée dans la maquette mais pas encore disponible. */
export function showComingSoon() {
  const t = getStrings();
  Alert.alert(t.comingSoonTitle, t.comingSoonBody);
}
