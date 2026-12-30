import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { DashedSpinner } from '../../components/ui/DashedSpinner';
import { useT } from '../../i18n';
import { routes } from '../../navigation/routes';
import { getAccessToken } from '../../services/session';
import { makeStyles } from '../../theme/theme';

/** Chargement : vérifie la présence d'une session puis ouvre le chat (ou la connexion). */
export function LoadingScreen() {
  const styles = useStyles();
  const t = useT();
  const router = useRouter();

  useEffect(() => {
    let active = true;
    getAccessToken().then((token) => {
      if (active) router.replace(token ? routes.chat : routes.login);
    });
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <View style={styles.container} accessibilityLiveRegion="polite">
      <DashedSpinner />
      <Text style={styles.title}>{t.loadingTitle}</Text>
      <Text style={styles.body}>{t.loadingBody}</Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.background },
  title: { fontSize: 14, fontWeight: '700', color: c.brand, marginTop: 14 },
  body: { fontSize: 13, color: c.textMuted },
}));
