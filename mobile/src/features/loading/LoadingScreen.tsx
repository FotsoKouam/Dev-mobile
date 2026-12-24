import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useT } from '../../i18n';
import { routes } from '../../navigation/routes';
import { getAccessToken } from '../../services/session';
import { fonts, palette } from '../../theme/campus';

/** Chargement : vérifie la présence d'une session puis ouvre le chat (ou la connexion). */
export function LoadingScreen() {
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
      <ActivityIndicator size="large" color={palette.accent} />
      <Text style={styles.title}>{t.loadingTitle}</Text>
      <Text style={styles.body}>{t.loadingBody}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: palette.background },
  title: { fontFamily: fonts.serif, fontSize: 16, fontWeight: '700', color: palette.navy, marginTop: 8 },
  body: { fontSize: 13, color: palette.textMuted },
});
