import React, { useState } from 'react';
import { Linking, Platform, Pressable, Text, TextInput, View } from 'react-native';
import Constants from 'expo-constants';
import { Button } from '../../components/ui/Buttons';
import { SUPPORT_EMAIL } from '../../config/env';
import { useT } from '../../i18n';
import { radius, TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import { HelpPage } from './HelpPage';

const SUBJECTS = ['question', 'bug', 'account', 'other'] as const;
type Subject = (typeof SUBJECTS)[number];
const MIN_LENGTH = 10;
const MAX_LENGTH = 1000;

/** Lien « mailto: » : la version et le système aident le support, rien d'autre n'est ajouté. */
export function supportMailUrl(email: string, subject: string, message: string): string {
  const version = Constants.expoConfig?.version ?? '';
  const body = `${message.trim()}\n\n---\nCampusIA ${version} (${Platform.OS})`;
  return `mailto:${email}?subject=${encodeURIComponent(`[CampusIA] ${subject}`)}&body=${encodeURIComponent(body)}`;
}

/** Contacter le support : prépare un e-mail dans l'application de messagerie, l'utilisateur l'envoie lui-même. */
export function HelpContactScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const [subject, setSubject] = useState<Subject>('question');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    if (message.trim().length < MIN_LENGTH) {
      setError(t.help.contactMessageRequired);
      return;
    }
    setError(null);
    try {
      await Linking.openURL(supportMailUrl(SUPPORT_EMAIL, t.help.contactSubjects[subject], message));
    } catch {
      setError(t.help.contactFailed);
    }
  };

  return (
    <HelpPage title={t.helpContact}>
      <Text style={styles.intro}>{t.help.contactIntro}</Text>
      <Text style={styles.label}>{t.help.contactSubject}</Text>
      <View style={styles.subjects} accessibilityRole="radiogroup">
        {SUBJECTS.map((key) => {
          const selected = key === subject;
          return (
            <Pressable
              key={key}
              onPress={() => setSubject(key)}
              accessibilityRole="radio"
              accessibilityState={{ selected, checked: selected }}
              accessibilityLabel={t.help.contactSubjects[key]}
              style={[styles.subject, selected && styles.subjectSelected]}
              testID={`contact-subject-${key}`}
            >
              <Text style={[styles.subjectText, selected && styles.subjectTextSelected]}>{t.help.contactSubjects[key]}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.label}>{t.help.contactMessage}</Text>
      <TextInput
        value={message}
        onChangeText={setMessage}
        placeholder={t.help.contactPlaceholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={t.help.contactMessage}
        multiline
        maxLength={MAX_LENGTH}
        style={styles.input}
        testID="contact-message"
      />
      {SUPPORT_EMAIL ? null : <Text style={styles.note}>{t.help.contactNoAddress}</Text>}
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <Button label={t.help.contactSend} icon="mail-outline" onPress={() => void send()} testID="contact-send" />
    </HelpPage>
  );
}

const useStyles = makeStyles((c) => ({
  intro: { fontSize: 14, lineHeight: 21, color: c.textBody },
  label: { fontSize: 13, fontWeight: '700', color: c.brand },
  subjects: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  subject: {
    minHeight: TOUCH_MIN,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  subjectSelected: { backgroundColor: c.accentSoft, borderColor: c.accent },
  subjectText: { fontSize: 13, color: c.textBody },
  subjectTextSelected: { fontWeight: '700', color: c.accentText },
  input: {
    minHeight: 130,
    padding: 12,
    textAlignVertical: 'top',
    fontSize: 14,
    color: c.text,
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
  },
  note: { fontSize: 12, lineHeight: 18, color: c.textMuted },
  error: { fontSize: 13, color: c.dangerText },
}));
