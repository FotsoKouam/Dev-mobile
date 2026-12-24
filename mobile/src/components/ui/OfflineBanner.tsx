import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '../../i18n';
import { palette, TOUCH_MIN } from '../../theme/campus';
import { Ionicons } from './icon';

/** Bandeau hors ligne : reste affiché tant que l'appareil n'a pas de réseau. */
export function OfflineBanner() {
  const t = useT();
  return (
    <View style={styles.banner} accessibilityRole="alert" accessibilityLiveRegion="polite" testID="offline-banner">
      <Ionicons name="flash-outline" size={16} color={palette.warningText} />
      <Text style={styles.text}>{t.chatOfflineBanner}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    backgroundColor: palette.warningBg,
    minHeight: TOUCH_MIN,
  },
  text: { flex: 1, fontSize: 12, color: palette.warningText, fontWeight: '600' },
});
