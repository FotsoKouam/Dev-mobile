import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '../../i18n';
import { fonts, palette, TOUCH_MIN } from '../../theme/campus';
import { Ionicons } from './icon';

interface Props {
  title: string;
  onBack?: () => void;
}

/** En-tête des écrans secondaires : flèche retour + titre serif. */
export function ScreenHeader({ title, onBack }: Props) {
  const t = useT();
  return (
    <View style={styles.bar}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={t.back}
          style={styles.back}
        >
          <Ionicons name="arrow-back" size={22} color={palette.navy} />
        </Pressable>
      ) : (
        <View style={styles.spacer} />
      )}
      <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: palette.surface,
    borderBottomWidth: 1,
    borderBottomColor: palette.accentSoft,
  },
  back: { width: TOUCH_MIN, height: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
  spacer: { width: 12, height: TOUCH_MIN },
  title: { flex: 1, fontFamily: fonts.serif, fontSize: 19, fontWeight: '700', color: palette.navy },
});
