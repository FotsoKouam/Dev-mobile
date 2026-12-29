import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { makeStyles, useTheme } from '../../theme/theme';
import { Ionicons, type IconName } from './icon';

interface Props {
  label: string;
  icon?: IconName;
  value?: string;
  subtitle?: string;
  onPress?: () => void;
  destructive?: boolean;
  right?: React.ReactNode;
  showChevron?: boolean;
  divider?: boolean;
  testID?: string;
}

/** Ligne de liste générique (paramètres, profil, aide…). Hauteur ≥ 48 px. */
export function ListRow({
  label,
  icon,
  value,
  subtitle,
  onPress,
  destructive,
  right,
  showChevron = !!onPress && !right && !destructive,
  divider = false,
  testID,
}: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const color = destructive ? colors.dangerText : colors.text;
  const content = (
    <>
      {icon ? (
        <Ionicons name={icon} size={20} color={destructive ? colors.danger : colors.accentText} />
      ) : null}
      <View style={styles.texts}>
        <Text style={[styles.label, { color }]}>{label}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {value ? <Text style={styles.valueText}>{value}</Text> : null}
      {right}
      {showChevron ? <Ionicons name="chevron-forward" size={18} color={colors.textMuted} /> : null}
    </>
  );
  const rowStyle = [styles.row, divider && styles.divider];
  if (!onPress) {
    return (
      <View style={rowStyle} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      style={({ pressed }) => [rowStyle, pressed && styles.pressed]}
      testID={testID}
    >
      {content}
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: c.surface,
  },
  divider: { borderTopWidth: 1, borderTopColor: c.border },
  pressed: { backgroundColor: c.background },
  texts: { flex: 1 },
  label: { fontSize: 15, fontWeight: '600' },
  subtitle: { fontSize: 12, color: c.textMuted, marginTop: 2 },
  valueText: { fontSize: 13, color: c.textMuted },
}));
