import React from 'react';
import { Text, View } from 'react-native';
import { useT, type Strings } from '../../i18n';
import { radius } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import type { Reference } from '../../types/chat';
import { Ionicons } from './icon';

/** « Chapitre 4 · p. 12 » */
export function referenceMeta(ref: Reference, t: Strings): string {
  return [ref.location, ref.page != null ? t.referencePage(ref.page) : undefined]
    .filter(Boolean)
    .join(' · ');
}

/** Passage cité : document, chapitre/page et, si demandé, extrait. */
export function ReferenceItem({
  reference,
  showExcerpt,
  chevron,
}: {
  reference: Reference;
  showExcerpt?: boolean;
  /** Flèche à droite : la ligne mène au passage. */
  chevron?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const meta = referenceMeta(reference, t);
  return (
    <View style={styles.row}>
      <View style={styles.thumb}>
        <Ionicons name="document-text-outline" size={20} color={colors.accentText} />
      </View>
      <View style={styles.texts}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {reference.documentName}
          </Text>
          {chevron ? <Ionicons name="chevron-forward" size={16} color={colors.textMuted} /> : null}
        </View>
        {meta ? <Text style={styles.meta}>{meta}</Text> : null}
        {showExcerpt && reference.excerpt ? (
          <View style={styles.excerpt}>
            <Text style={styles.excerptText} numberOfLines={4}>
              {reference.excerpt.startsWith('«') ? reference.excerpt : `« ${reference.excerpt} »`}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: { flexDirection: 'row', gap: 10, paddingVertical: 8 },
  thumb: {
    width: 34,
    height: 40,
    borderRadius: 6,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flex: 1, fontSize: 14, fontWeight: '700', color: c.brand },
  meta: { fontSize: 12, color: c.textMuted },
  excerpt: {
    marginTop: 6,
    backgroundColor: c.accentSoft,
    borderRadius: radius.sm,
    padding: 8,
  },
  excerptText: { fontSize: 12, color: c.brand, lineHeight: 17 },
}));
