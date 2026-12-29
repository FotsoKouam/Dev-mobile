import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useT } from '../../i18n';
import { TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import type { Reference } from '../../types/chat';
import { Ionicons } from './icon';
import { ReferenceItem } from './ReferenceItem';

interface Props {
  references: Reference[];
  onOpen: () => void;
  /** Ouvre directement le document cité (raccourci de la flèche). */
  onOpenReference?: (reference: Reference) => void;
}

/** Pastille « Références (n) » sous une réponse, avec l'aperçu des documents cités. */
export function ReferencesSummary({ references, onOpen, onOpenReference }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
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
        <Ionicons name="layers-outline" size={16} color={colors.brand} />
        <Text style={styles.pillText}>{title}</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.brand} />
      </Pressable>
      {references.map((ref) => (
        <Pressable
          key={ref.id}
          disabled={!onOpenReference}
          onPress={() => onOpenReference?.(ref)}
          accessibilityRole="button"
          accessibilityLabel={t.documentOpenLabel(ref.documentName)}
          testID={`reference-row-${ref.id}`}
        >
          <ReferenceItem reference={ref} chevron />
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  box: { marginTop: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: TOUCH_MIN },
  pillText: { flex: 1, fontSize: 13, fontWeight: '700', color: c.brand },
}));
