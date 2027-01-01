import React from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '../../components/ui/Buttons';
import { Card } from '../../components/ui/Card';
import { useT } from '../../i18n';
import { routes } from '../../navigation/routes';
import { makeStyles } from '../../theme/theme';
import { HelpPage } from './HelpPage';

/** Guide rapide : étapes numérotées, puis accès direct au chat. */
export function HelpGuideScreen() {
  const styles = useStyles();
  const t = useT();
  const router = useRouter();
  return (
    <HelpPage title={t.helpGuide}>
      <Text style={styles.intro}>{t.help.guideIntro}</Text>
      <Card>
        {t.help.guide.map((step, i) => (
          <View key={step.title} style={[styles.step, i > 0 && styles.divider]}>
            <View style={styles.number}>
              <Text style={styles.numberText}>{i + 1}</Text>
            </View>
            <View style={styles.texts}>
              <Text style={styles.title}>{step.title}</Text>
              <Text style={styles.body}>{step.body}</Text>
            </View>
          </View>
        ))}
      </Card>
      <Button label={t.help.guideStart} icon="chatbox-ellipses-outline" onPress={() => router.navigate(routes.chat)} testID="guide-start" />
    </HelpPage>
  );
}

const useStyles = makeStyles((c) => ({
  intro: { fontSize: 14, color: c.textMuted },
  step: { flexDirection: 'row', gap: 12, padding: 14 },
  divider: { borderTopWidth: 1, borderTopColor: c.border },
  number: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accentSoft },
  numberText: { fontSize: 14, fontWeight: '700', color: c.accentText },
  texts: { flex: 1, gap: 4 },
  title: { fontSize: 14, fontWeight: '700', color: c.brand },
  body: { fontSize: 14, lineHeight: 21, color: c.textBody },
}));
