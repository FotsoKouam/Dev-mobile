import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useT } from '../../i18n';
import { fonts, radius, TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import { Ionicons, type IconName } from './icon';

export interface SheetOption {
  key: string;
  label: string;
  icon?: IconName;
  /** Pastille de couleur (ex. couleur d'un dossier). */
  swatch?: string;
  selected?: boolean;
}

interface Props {
  visible: boolean;
  title: string;
  options: SheetOption[];
  onSelect: (key: string) => void;
  onClose: () => void;
  testID?: string;
}

/**
 * Feuille de choix en bas d'écran (une option cochée au plus).
 * Remplace Alert quand il y a plus de trois choix (Android n'affiche que trois boutons).
 */
export function OptionsSheet({ visible, title, options, onSelect, onClose, testID }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.dismiss} onPress={onClose} accessibilityRole="button" accessibilityLabel={t.close} />
        <SafeAreaView style={styles.sheet} edges={['bottom']} testID={testID}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <ScrollView contentContainerStyle={styles.list} accessibilityRole="radiogroup">
            {options.map((o) => (
              <Pressable
                key={o.key}
                onPress={() => onSelect(o.key)}
                accessibilityRole="radio"
                accessibilityLabel={o.label}
                accessibilityState={{ checked: !!o.selected }}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                testID={testID ? `${testID}-${o.key}` : undefined}
              >
                {o.swatch ? <View style={[styles.swatch, { backgroundColor: o.swatch }]} /> : null}
                {!o.swatch && o.icon ? <Ionicons name={o.icon} size={20} color={colors.accentText} /> : null}
                <Text style={styles.label} numberOfLines={1}>
                  {o.label}
                </Text>
                {o.selected ? <Ionicons name="checkmark" size={20} color={colors.brand} /> : null}
              </Pressable>
            ))}
          </ScrollView>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t.cancel}
            style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}
          >
            <Text style={styles.cancelText}>{t.cancel}</Text>
          </Pressable>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  backdrop: { flex: 1, backgroundColor: c.scrim, justifyContent: 'flex-end' },
  dismiss: { flex: 1 },
  sheet: {
    maxHeight: '75%',
    backgroundColor: c.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: 8,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 17,
    fontWeight: '700',
    color: c.brand,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  list: { paddingBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  pressed: { backgroundColor: c.background },
  swatch: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: c.border },
  label: { flex: 1, fontSize: 15, fontWeight: '600', color: c.text },
  cancel: {
    minHeight: TOUCH_MIN + 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  cancelText: { fontSize: 15, fontWeight: '700', color: c.textMuted },
}));
