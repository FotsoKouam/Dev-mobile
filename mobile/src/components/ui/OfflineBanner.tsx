import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fr } from '../../i18n/fr';
import { palette, TOUCH_MIN } from '../../theme/campus';
import { Ionicons } from './icon';

interface Props {
  onDismiss?: () => void;
}

export function OfflineBanner({ onDismiss }: Props) {
  return (
    <View style={styles.banner} accessibilityRole="alert" testID="offline-banner">
      <Ionicons name="flash-outline" size={16} color={palette.warningText} />
      <Text style={styles.text}>{fr.chatOfflineBanner}</Text>
      {onDismiss ? (
        <Pressable
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel={fr.chatDismissBanner}
          style={styles.close}
        >
          <Ionicons name="close" size={18} color={palette.warningText} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 12,
    backgroundColor: palette.warningBg,
    minHeight: TOUCH_MIN,
  },
  text: { flex: 1, fontSize: 12, color: palette.warningText, fontWeight: '600' },
  close: { width: TOUCH_MIN, height: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
});
