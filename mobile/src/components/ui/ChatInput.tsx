import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useT } from '../../i18n';
import { palette, radius, TOUCH_MIN } from '../../theme/campus';
import { Ionicons } from './icon';

export const QUESTION_MIN = 3;
export const QUESTION_MAX = 500;

interface Props {
  onSend: (question: string) => void;
  disabled?: boolean;
}

/** Zone de saisie : la question doit faire entre 3 et 500 caractères (règle du backend). */
export function ChatInput({ onSend, disabled }: Props) {
  const t = useT();
  const [text, setText] = useState('');
  const trimmed = text.trim();
  const canSend = !disabled && trimmed.length >= QUESTION_MIN && trimmed.length <= QUESTION_MAX;

  const submit = () => {
    if (!canSend) return;
    onSend(trimmed);
    setText('');
  };

  return (
    <View style={styles.box}>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={t.chatInputPlaceholder}
        placeholderTextColor={palette.textMuted}
        accessibilityLabel={t.chatInputPlaceholder}
        accessibilityHint={t.chatQuestionHint}
        maxLength={QUESTION_MAX}
        multiline
        style={styles.input}
        testID="chat-input"
      />
      <Pressable
        onPress={submit}
        disabled={!canSend}
        accessibilityRole="button"
        accessibilityLabel={t.chatSend}
        accessibilityState={{ disabled: !canSend }}
        style={[styles.send, !canSend && styles.sendDisabled]}
        testID="chat-send"
      >
        <Ionicons name="send" size={18} color={palette.onNavy} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    margin: 12,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 4,
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: palette.accent,
  },
  input: { flex: 1, minHeight: TOUCH_MIN - 4, maxHeight: 120, fontSize: 14, color: palette.text, paddingVertical: 10 },
  send: {
    width: TOUCH_MIN,
    height: TOUCH_MIN,
    borderRadius: radius.sm,
    backgroundColor: palette.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.45 },
});
