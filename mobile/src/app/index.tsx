import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  Image,
  SafeAreaView,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useT } from '../i18n';
import { fonts } from '../theme/campus';
import { makeStyles } from '../theme/theme';
import { resolveStartRoute } from '../services/onboarding';

/**
 * Point d'entrée « / » : relit la session au lancement.
 * Session présente → chat (via /loading) ; onboarding déjà vu → connexion ;
 * sinon (première ouverture) → splash puis onboarding.
 */
export default function StartScreen() {
  const styles = useStyles();
  const router = useRouter();
  const [showSplash, setShowSplash] = useState(false);

  useEffect(() => {
    let active = true;
    resolveStartRoute()
      .then((route) => {
        if (!active) return;
        if (route) router.replace(route);
        else setShowSplash(true);
      })
      .catch(() => {
        if (active) setShowSplash(true);
      });
    return () => {
      active = false;
    };
  }, [router]);

  // Pendant la lecture (quelques millisecondes) : même fond que l'écran de démarrage natif.
  if (!showSplash) return <View style={styles.boot} testID="start-pending" />;
  return <SplashScreen />;
}

function SplashScreen() {
  const styles = useStyles();
  const t = useT();
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      {/* Vagues décoratives en arrière-plan */}
      <View style={styles.topWaveOuter} pointerEvents="none" />
      <View style={styles.topWaveInner} pointerEvents="none" />
      <View style={styles.bottomWaveOuter} pointerEvents="none" />
      <View style={styles.bottomWaveInner} pointerEvents="none" />

      <View style={styles.container}>
        {/* Top decorative corners handled by background; logo centred */}
        <View style={styles.logoRow}>
          {/* TODO: replace with actual graduation-cap logo asset */}
          <Image
            source={require('../../assets/logo.png')}
            style={styles.logo}
            accessibilityIgnoresInvertColors
          />
        </View>

        <Text style={styles.appName}>
          Campus<Text style={styles.appNameAccent}>IA</Text>
        </Text>
        <Text style={styles.tagline}>{t.splashAppTagline}</Text>

        <Text style={styles.heading}>{t.splashHeading}</Text>
        <Text style={styles.body}>{t.splashBody}</Text>
      </View>

      {/* Button pinned to bottom like the design */}
      <View style={styles.footer}>
        <Pressable
          style={styles.button}
          onPress={() => router.replace('/onboarding/1' as Href)}
          accessibilityRole="button"
          accessibilityLabel={t.splashButton}
        >
          <Text style={styles.buttonText}>{t.splashButton} →</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  boot: { flex: 1, backgroundColor: c.navyDeep },
  safe: {
    flex: 1,
    backgroundColor: c.splashBg,
    overflow: 'hidden',
  },
  topWaveOuter: {
    position: 'absolute',
    top: -140,
    left: -120,
    width: 340,
    height: 300,
    borderRadius: 160,
    backgroundColor: c.navyMid,
    transform: [{ rotate: '-15deg' }],
  },
  topWaveInner: {
    position: 'absolute',
    top: -170,
    left: -140,
    width: 300,
    height: 270,
    borderRadius: 150,
    backgroundColor: c.navyDeep,
    transform: [{ rotate: '-10deg' }],
  },
  bottomWaveOuter: {
    position: 'absolute',
    bottom: -180,
    left: -80,
    right: -80,
    height: 320,
    borderTopLeftRadius: 240,
    borderTopRightRadius: 180,
    backgroundColor: c.decorSoft,
    transform: [{ rotate: '-4deg' }],
  },
  bottomWaveInner: {
    position: 'absolute',
    bottom: -210,
    left: -40,
    right: -120,
    height: 290,
    borderTopLeftRadius: 220,
    borderTopRightRadius: 260,
    backgroundColor: c.decorSofter,
    transform: [{ rotate: '5deg' }],
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  logoRow: {
    marginBottom: 12,
  },
  logo: {
    width: 72,
    height: 72,
    resizeMode: 'contain',
  },
  appName: {
    fontFamily: fonts.serif,
    fontSize: 26,
    fontWeight: '700',
    color: c.brand,
    letterSpacing: 0.3,
  },
  appNameAccent: {
    color: c.accent,
  },
  tagline: {
    fontSize: 14,
    color: c.textMuted,
    marginBottom: 40,
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
    color: c.accent,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 30,
  },
  body: {
    fontSize: 15,
    color: c.textBody,
    textAlign: 'center',
    lineHeight: 22,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  button: {
    backgroundColor: c.navy,
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: c.onNavy,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
}));
