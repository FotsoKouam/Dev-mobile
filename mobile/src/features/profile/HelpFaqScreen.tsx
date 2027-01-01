import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '../../components/ui/Buttons';
import { Card } from '../../components/ui/Card';
import { Ionicons } from '../../components/ui/icon';
import { useT } from '../../i18n';
import { routes } from '../../navigation/routes';
import { TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import { HelpPage } from './HelpPage';

/** FAQ : toucher une question affiche ou masque sa réponse (une seule ouverte à la fois). */
export function HelpFaqScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <HelpPage title={t.helpFaq}>
      <Card>
        {t.help.faq.map((item, i) => {
          const expanded = open === i;
          return (
            <View key={item.question} style={i > 0 && styles.divider}>
              <Pressable
                onPress={() => setOpen(expanded ? null : i)}
                accessibilityRole="button"
                accessibilityLabel={item.question}
                accessibilityState={{ expanded }}
                style={({ pressed }) => [styles.question, pressed && styles.pressed]}
                testID={`faq-${i}`}
              >
                <Text style={styles.questionText}>{item.question}</Text>
                <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
              </Pressable>
              {expanded ? <Text style={styles.answer}>{item.answer}</Text> : null}
            </View>
          );
        })}
      </Card>
      <Text style={styles.more}>{t.help.faqContact}</Text>
      <Button label={t.helpContact} icon="mail-outline" variant="secondary" onPress={() => router.push(routes.helpContact)} testID="faq-contact" />
    </HelpPage>
  );
}

const useStyles = makeStyles((c) => ({
  divider: { borderTopWidth: 1, borderTopColor: c.border },
  question: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: TOUCH_MIN, paddingHorizontal: 14, paddingVertical: 12 },
  pressed: { backgroundColor: c.background },
  questionText: { flex: 1, fontSize: 14, fontWeight: '700', color: c.brand },
  answer: { fontSize: 14, lineHeight: 21, color: c.textBody, paddingHorizontal: 14, paddingBottom: 14 },
  more: { fontSize: 13, color: c.textMuted, textAlign: 'center', marginTop: 4 },
}));
