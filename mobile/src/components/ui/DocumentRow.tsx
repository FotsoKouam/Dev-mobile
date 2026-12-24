import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { palette, radius } from '../../theme/campus';
import type { DocumentItem } from '../../types/chat';
import { formatShortDate } from '../../utils/format';
import { Ionicons } from './icon';

export function DocumentRow({ document }: { document: DocumentItem }) {
  const meta = `${formatShortDate(document.date)} · ${document.sizeLabel}`;
  return (
    <View style={styles.row} accessible accessibilityLabel={`${document.name}, ${meta}`}>
      <View style={styles.icon}>
        <Ionicons
          name={document.type === 'pdf' ? 'document-text' : 'document-outline'}
          size={18}
          color={palette.danger}
        />
      </View>
      <View style={styles.texts}>
        <Text style={styles.name} numberOfLines={1}>
          {document.name}
        </Text>
        <Text style={styles.meta}>{meta}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    padding: 12,
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.border,
  },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#FDECEC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1 },
  name: { fontSize: 14, fontWeight: '700', color: palette.text },
  meta: { fontSize: 12, color: palette.textMuted, marginTop: 2 },
});
