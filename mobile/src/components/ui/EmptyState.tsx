import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fonts, palette } from '../../theme/campus';
import { Ionicons, type IconName } from './icon';

export function EmptyState({ icon, title, body }: { icon: IconName; title: string; body?: string }) {
  return (
    <View style={styles.box}>
      <View style={styles.badge}>
        <Ionicons name={icon} size={26} color={palette.navy} />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {body ? <Text style={styles.body}>{body}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 10 },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: palette.folderLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  title: { fontFamily: fonts.serif, fontSize: 20, fontWeight: '700', color: palette.navy, textAlign: 'center' },
  body: { fontSize: 13, color: palette.textMuted, textAlign: 'center', lineHeight: 19 },
});
