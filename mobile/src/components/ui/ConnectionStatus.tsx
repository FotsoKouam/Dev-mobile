import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fr } from '../../i18n/fr';
import { palette } from '../../theme/campus';

interface Props {
  online: boolean;
  tone?: 'light' | 'dark';
}

/** Pastille + libellé « En ligne » / « Hors ligne » (le libellé porte l'information, pas la couleur seule). */
export function ConnectionStatus({ online, tone = 'light' }: Props) {
  const label = online ? fr.online : fr.offline;
  return (
    <View style={styles.row} accessible accessibilityLabel={label}>
      <View style={[styles.dot, { backgroundColor: online ? palette.online : palette.offline }]} />
      <Text style={[styles.label, tone === 'dark' && styles.labelDark]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  label: { fontSize: 12, color: palette.textMuted },
  labelDark: { color: palette.onNavyMuted },
});
