import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Text, TextInput, View } from 'react-native';
import { Button } from '../../components/ui/Buttons';
import { useT } from '../../i18n';
import { fonts, radius, TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import { normalizeCode } from './qr';

export function CodeDialog({ onSubmit, onClose }: { onSubmit: (code: string) => void; onClose: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const [value, setValue] = useState('');
  const [invalid, setInvalid] = useState(false);
  const submit = () => {
    const code = normalizeCode(value);
    if (code) onSubmit(code);
    else setInvalid(true);
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <Text style={styles.title} accessibilityRole="header">
            {t.assist.enterCodeTitle}
          </Text>
          <Text style={styles.hint}>{t.assist.enterCodeHint}</Text>
          <TextInput
            value={value}
            onChangeText={(v) => {
              setValue(v);
              setInvalid(false);
            }}
            onSubmitEditing={submit}
            placeholder={t.assist.enterCodePlaceholder}
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={t.assist.enterCodeTitle}
            autoCapitalize="characters"
            autoCorrect={false}
            autoFocus
            maxLength={40}
            style={styles.input}
            testID="code-input"
          />
          {invalid ? (
            <Text style={styles.error} accessibilityRole="alert">
              {t.assist.enterCodeInvalid}
            </Text>
          ) : null}
          <View style={styles.actions}>
            <View style={styles.flex}>
              <Button label={t.cancel} variant="secondary" onPress={onClose} />
            </View>
            <View style={styles.flex}>
              <Button label={t.assist.open} onPress={submit} testID="code-open" />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  backdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: c.scrim },
  dialog: { gap: 10, padding: 18, borderRadius: radius.lg, backgroundColor: c.surface },
  title: { fontFamily: fonts.serif, fontSize: 17, fontWeight: '700', color: c.brand },
  hint: { fontSize: 13, color: c.textMuted },
  input: {
    minHeight: TOUCH_MIN,
    paddingHorizontal: 12,
    fontSize: 16,
    color: c.text,
    backgroundColor: c.background,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: c.border,
  },
  error: { fontSize: 13, color: c.dangerText },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  flex: { flex: 1 },
}));
