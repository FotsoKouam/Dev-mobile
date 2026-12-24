import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useT, type Strings } from '../../i18n';
import { palette, radius } from '../../theme/campus';
import type { Reference } from '../../types/chat';
import { Ionicons } from './icon';

/** « Chapitre 4 · p. 12 » */
export function referenceMeta(ref: Reference, t: Strings): string {
  return [ref.location, ref.page != null ? t.referencePage(ref.page) : undefined]
    .filter(Boolean)
    .join(' · ');
}

/** Passage cité : document, chapitre/page et, si demandé, extrait. */
export function ReferenceItem({ reference, showExcerpt }: { reference: Reference; showExcerpt?: boolean }) {
  const t = useT();
  const meta = referenceMeta(reference, t);
  return (
    <View style={styles.row}>
      <View style={styles.thumb}>
        <Ionicons name="document-text-outline" size={20} color={palette.accentText} />
      </View>
      <View style={styles.texts}>
        <Text style={styles.name} numberOfLines={1}>
          {reference.documentName}
        </Text>
        {meta ? <Text style={styles.meta}>{meta}</Text> : null}
        {showExcerpt && reference.excerpt ? (
          <View style={styles.excerpt}>
            <Text style={styles.excerptText} numberOfLines={4}>
              {reference.excerpt}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, paddingVertical: 8 },
  thumb: {
    width: 34,
    height: 40,
    borderRadius: 6,
    backgroundColor: palette.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 14, fontWeight: '700', color: palette.text },
  meta: { fontSize: 12, color: palette.textMuted },
  excerpt: {
    marginTop: 6,
    backgroundColor: palette.accentSoft,
    borderRadius: radius.sm,
    padding: 8,
  },
  excerptText: { fontSize: 12, color: palette.warningText, lineHeight: 17 },
});
