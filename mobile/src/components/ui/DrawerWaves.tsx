import React from 'react';
import { StyleSheet, View } from 'react-native';

type Tone = 'dark' | 'light';

/** Couleurs des vagues : nuances de bleu en mode sombre, dorés doux en mode clair. */
const WAVES: Record<Tone, { glow: string; layers: string[] }> = {
  dark: {
    glow: 'rgba(120, 170, 220, 0.10)',
    layers: ['rgba(120, 170, 220, 0.10)', 'rgba(8, 24, 44, 0.35)', 'rgba(0, 8, 20, 0.45)'],
  },
  light: {
    glow: 'rgba(251, 227, 174, 0.35)',
    layers: ['rgba(251, 227, 174, 0.55)', 'rgba(245, 166, 35, 0.18)', 'rgba(19, 38, 63, 0.08)'],
  },
};

/**
 * Décor du bas du tiroir : une lueur en haut et trois vagues superposées, de plus en plus foncées
 * (mode sombre) ou de plus en plus dorées (mode clair). Ce sont de simples formes : aucune image à charger.
 */
export function DrawerWaves({ tone, width }: { tone: Tone; width: number }) {
  const { glow, layers } = WAVES[tone];
  const wide = width * 1.7;
  return (
    <View style={styles.fill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.glow, { backgroundColor: glow, width: wide, height: wide, borderRadius: wide / 2, left: -width * 0.35 }]} />
      <View
        style={[styles.wave, { backgroundColor: layers[0], width: wide, height: 200, bottom: 90, left: -width * 0.45, transform: [{ rotate: '-6deg' }] }]}
      />
      <View
        style={[styles.wave, { backgroundColor: layers[1], width: wide, height: 200, bottom: 30, left: -width * 0.15, transform: [{ rotate: '5deg' }] }]}
      />
      <View
        style={[styles.wave, { backgroundColor: layers[2], width: wide, height: 200, bottom: -60, left: -width * 0.5, transform: [{ rotate: '-3deg' }] }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  glow: { position: 'absolute', top: -260 },
  wave: { position: 'absolute', borderRadius: 100 },
});
