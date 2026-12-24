import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Image,
  SafeAreaView,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useT } from '../i18n';
import { resolveStartRoute } from '../services/onboarding';

/**
 * Point d'entrée « / » : relit la session au lancement.
 * Session présente → chat (via /loading) ; onboarding déjà vu → connexion ;
 * sinon (première ouverture) → splash puis onboarding.
 */
export default function StartScreen() {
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

const styles = StyleSheet.create({
  boot: { flex: 1, backgroundColor: '#001F3F' },
  safe: {
    flex: 1,
    backgroundColor: '#EDF2F7', // light blue-grey background from screenshot
    overflow: 'hidden',
  },
  topWaveOuter: {
    position: 'absolute',
    top: -140,
    left: -120,
    width: 340,
    height: 300,
    borderRadius: 160,
    backgroundColor: '#163A5F',
    transform: [{ rotate: '-15deg' }],
  },
  topWaveInner: {
    position: 'absolute',
    top: -170,
    left: -140,
    width: 300,
    height: 270,
    borderRadius: 150,
    backgroundColor: '#0D2744',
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
    backgroundColor: '#D0DCE8',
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
    backgroundColor: '#B8C9DC',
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
    fontSize: 26,
    fontWeight: '700',
    color: '#001F3F',
    letterSpacing: 0.3,
  },
  appNameAccent: {
    color: '#F59E0B',
  },
  tagline: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 40,
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
    color: '#F59E0B',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 30,
  },
  body: {
    fontSize: 15,
    color: '#374151',
    textAlign: 'center',
    lineHeight: 22,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  button: {
    backgroundColor: '#001F3F',
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
