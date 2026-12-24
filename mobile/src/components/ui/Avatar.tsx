import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { palette, TOUCH_MIN } from '../../theme/campus';
import { initialsOf } from '../../utils/format';

interface Props {
  name: string;
  size?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
}

export function Avatar({ name, size = 32, onPress, accessibilityLabel }: Props) {
  const circle = (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.text, { fontSize: Math.max(11, size * 0.36) }]}>{initialsOf(name)}</Text>
    </View>
  );
  if (!onPress) return circle;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={styles.hit}
    >
      {circle}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: { minWidth: TOUCH_MIN, minHeight: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
  circle: { backgroundColor: palette.navy, alignItems: 'center', justifyContent: 'center' },
  text: { color: palette.onNavy, fontWeight: '700' },
});
