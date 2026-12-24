import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '../../i18n';
import { palette, TOUCH_MIN } from '../../theme/campus';
import type { Reference } from '../../types/chat';
import { Ionicons } from './icon';
import { ReferenceItem } from './ReferenceItem';

interface Props {
  references: Reference[];
  onOpen: () => void;
}

/** Pastille « Références (n) » sous une réponse, avec l'aperçu des documents cités. */
export function ReferencesSummary({ references, onOpen }: Props) {
  const t = useT();
  if (references.length === 0) return null;
  const title = t.referencesTitle(references.length);
  return (
    <View style={styles.box}>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${t.referencesOpen}`}
        style={styles.pill}
        testID="references-pill"
      >
        <Ionicons name="layers-outline" size={16} color={palette.navy} />
        <Text style={styles.pillText}>{title}</Text>
        <Ionicons name="chevron-forward" size={16} color={palette.navy} />
      </Pressable>
      {references.map((ref) => (
        <ReferenceItem key={ref.id} reference={ref} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: TOUCH_MIN },
  pillText: { flex: 1, fontSize: 13, fontWeight: '700', color: palette.navy },
});
