import React from 'react';
import { Text, View } from 'react-native';
import { fonts } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import { Ionicons, type IconName } from './icon';

export function EmptyState({ icon, title, body }: { icon: IconName; title: string; body?: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.box}>
      <View style={styles.badge}>
        <Ionicons name={icon} size={26} color={colors.brand} />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {body ? <Text style={styles.body}>{body}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  box: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 10 },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: c.tagBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  title: { fontFamily: fonts.serif, fontSize: 20, fontWeight: '700', color: c.brand, textAlign: 'center' },
  body: { fontSize: 13, color: c.textMuted, textAlign: 'center', lineHeight: 19 },
}));
