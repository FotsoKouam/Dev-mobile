import React from 'react';
import { Text, View } from 'react-native';
import { useT } from '../../i18n';
import { TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import { Ionicons } from './icon';

/** Bandeau hors ligne : reste affiché tant que l'appareil n'a pas de réseau. */
export function OfflineBanner() {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  return (
    <View style={styles.banner} accessibilityRole="alert" accessibilityLiveRegion="polite" testID="offline-banner">
      <Ionicons name="flash-outline" size={16} color={colors.warningText} />
      <Text style={styles.text}>{t.chatOfflineBanner}</Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    backgroundColor: c.warningBg,
    minHeight: TOUCH_MIN,
  },
  text: { flex: 1, fontSize: 12, color: c.warningText, fontWeight: '600' },
}));
