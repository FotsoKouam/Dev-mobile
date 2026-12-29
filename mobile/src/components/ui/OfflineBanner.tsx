import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useT } from '../../i18n';
import { TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import { Ionicons } from './icon';

/** Bandeau hors ligne : doré, avec une croix pour le masquer jusqu'à la prochaine coupure. */
export function OfflineBanner() {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <View style={styles.banner} accessibilityRole="alert" accessibilityLiveRegion="polite" testID="offline-banner">
      <Ionicons name="flash-outline" size={16} color={colors.brand} />
      <Text style={styles.text}>{t.chatOfflineBanner}</Text>
      <Pressable
        onPress={() => setHidden(true)}
        accessibilityRole="button"
        accessibilityLabel={t.close}
        style={styles.close}
        testID="offline-banner-close"
      >
        <Ionicons name="close" size={18} color={colors.brand} />
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 12,
    backgroundColor: c.accentSoft,
    minHeight: TOUCH_MIN,
  },
  text: { flex: 1, fontSize: 12, color: c.brand },
  close: { width: TOUCH_MIN, height: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
}));
