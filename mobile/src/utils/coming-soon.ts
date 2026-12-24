import { Alert } from 'react-native';
import { fr } from '../i18n/fr';

/** Fonctionnalité affichée dans la maquette mais pas encore disponible. */
export function showComingSoon() {
  Alert.alert(fr.comingSoonTitle, fr.comingSoonBody);
}
