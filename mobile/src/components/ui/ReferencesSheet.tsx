import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useT } from '../../i18n';
import { fonts, radius, TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import type { Reference } from '../../types/chat';
import { Ionicons } from './icon';
import { ReferenceItem } from './ReferenceItem';

interface Props {
  visible: boolean;
  references: Reference[];
  onClose: () => void;
  /** Ouvre le passage cité dans son document. */
  onOpen?: (reference: Reference) => void;
}

/** Panneau des références : liste des passages cités (document, chapitre, page, extrait). */
export function ReferencesSheet({ visible, references, onClose, onOpen }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} transparent>
      <View style={styles.backdrop}>
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">
              {t.referencesTitle(references.length)}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t.close}
              style={styles.close}
              testID="references-close"
            >
              <Ionicons name="close" size={22} color={colors.brand} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.list}>
            {references.map((ref) => (
              <Pressable
                key={ref.id}
                style={styles.card}
                disabled={!onOpen}
                onPress={() => onOpen?.(ref)}
                accessibilityRole="button"
                accessibilityLabel={`${ref.documentName}. ${t.referenceOpenPassage}`}
                testID={`reference-open-${ref.id}`}
              >
                <ReferenceItem reference={ref} showExcerpt chevron={!!onOpen} />
              </Pressable>
            ))}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  backdrop: { flex: 1, backgroundColor: c.scrim, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '88%',
    backgroundColor: c.background,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 4,
    paddingTop: 6,
    borderBottomWidth: 1,
    borderBottomColor: c.accentSoft,
  },
  title: { flex: 1, fontFamily: fonts.serif, fontSize: 17, fontWeight: '700', color: c.brand },
  close: { width: TOUCH_MIN, height: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 12, gap: 10 },
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 10,
  },
}));
