import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useT } from '../../i18n';
import { fonts, radius, TOUCH_MIN } from '../../theme/campus';
import { makeStyles } from '../../theme/theme';

interface Props {
  visible: boolean;
  title: string;
  message?: string;
  /** Libellé du bouton de confirmation (« Supprimer », « OK »…). */
  confirmLabel: string;
  /** Action dangereuse : le bouton de confirmation est en rouge. */
  destructive?: boolean;
  onConfirm: () => void;
  /** Absent : simple message avec un seul bouton. */
  onCancel?: () => void;
  testID?: string;
}

/** Fenêtre de confirmation (ou d'information) au centre de l'écran, comme dans une application courante. */
export function ConfirmDialog({ visible, title, message, confirmLabel, destructive, onConfirm, onCancel, testID }: Props) {
  const styles = useStyles();
  const t = useT();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel ?? onConfirm}>
      <View style={styles.backdrop}>
        <View style={styles.dialog} accessibilityViewIsModal testID={testID}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}
          <View style={styles.actions}>
            {onCancel ? (
              <Pressable
                onPress={onCancel}
                accessibilityRole="button"
                accessibilityLabel={t.cancel}
                style={({ pressed }) => [styles.button, pressed && styles.pressed]}
                testID={testID ? `${testID}-cancel` : undefined}
              >
                <Text style={styles.cancelText}>{t.cancel}</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={onConfirm}
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              style={({ pressed }) => [styles.button, pressed && styles.pressed]}
              testID={testID ? `${testID}-confirm` : undefined}
            >
              <Text style={[styles.confirmText, destructive && styles.destructive]}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  backdrop: { flex: 1, backgroundColor: c.scrim, alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 360, backgroundColor: c.surface, borderRadius: radius.lg, padding: 20, gap: 10 },
  title: { fontFamily: fonts.serif, fontSize: 18, fontWeight: '700', color: c.brand },
  message: { fontSize: 14, lineHeight: 20, color: c.textBody },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 8 },
  button: { minHeight: TOUCH_MIN, minWidth: TOUCH_MIN, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
  pressed: { backgroundColor: c.background },
  cancelText: { fontSize: 15, fontWeight: '600', color: c.textMuted },
  confirmText: { fontSize: 15, fontWeight: '700', color: c.brand },
  destructive: { color: c.dangerText },
}));
