import React from 'react';
import { Text, View } from 'react-native';
import { useT } from '../../i18n';
import { makeStyles, useTheme } from '../../theme/theme';

interface Props {
  online: boolean;
  tone?: 'light' | 'dark';
}

/** Pastille + libellé « En ligne » / « Hors ligne » (le libellé porte l'information, pas la couleur seule). */
export function ConnectionStatus({ online, tone = 'light' }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const label = online ? t.online : t.offline;
  return (
    <View style={styles.row} accessible accessibilityLabel={label}>
      <View style={[styles.dot, { backgroundColor: online ? colors.online : colors.offline }]} />
      <Text style={[styles.label, tone === 'dark' && styles.labelDark]}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  label: { fontSize: 12, color: c.textMuted },
  labelDark: { color: c.onNavyMuted },
}));
