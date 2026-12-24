import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useT } from '../../i18n';
import { fonts, palette, radius, TOUCH_MIN } from '../../theme/campus';
import type { Reference } from '../../types/chat';
import { Ionicons } from './icon';
import { ReferenceItem } from './ReferenceItem';

interface Props {
  visible: boolean;
  references: Reference[];
  onClose: () => void;
}

/** Panneau des références : liste des passages cités (document, chapitre, page, extrait). */
export function ReferencesSheet({ visible, references, onClose }: Props) {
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
              <Ionicons name="close" size={22} color={palette.navy} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.list}>
            {references.map((ref) => (
              <View key={ref.id} style={styles.card}>
                <ReferenceItem reference={ref} showExcerpt />
              </View>
            ))}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,31,63,0.35)', justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '88%',
    backgroundColor: palette.background,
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
    borderBottomColor: palette.accentSoft,
  },
  title: { flex: 1, fontFamily: fonts.serif, fontSize: 17, fontWeight: '700', color: palette.navy },
  close: { width: TOUCH_MIN, height: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 12, gap: 10 },
  card: {
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: 10,
  },
});
