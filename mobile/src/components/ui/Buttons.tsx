import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { palette, radius, TOUCH_MIN } from '../../theme/campus';
import { Ionicons, type IconName } from './icon';

interface Props {
  label: string;
  onPress: () => void;
  icon?: IconName;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  testID?: string;
}

export function Button({ label, onPress, icon, disabled, variant = 'primary', testID }: Props) {
  const primary = variant === 'primary';
  const color = primary ? palette.onNavy : palette.navy;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        primary ? styles.primary : styles.secondary,
        (pressed || disabled) && styles.dim,
      ]}
    >
      {icon ? <Ionicons name={icon} size={18} color={color} /> : null}
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: TOUCH_MIN,
    borderRadius: radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  primary: { backgroundColor: palette.navy },
  secondary: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border },
  dim: { opacity: 0.6 },
  label: { fontSize: 14, fontWeight: '700' },
});
