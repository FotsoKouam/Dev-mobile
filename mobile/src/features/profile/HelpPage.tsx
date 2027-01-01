import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Card } from '../../components/ui/Card';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { makeStyles } from '../../theme/theme';

/** Cadre commun des pages de l'aide : en-tête avec retour vers « Aide », contenu défilant. */
export function HelpPage({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useStyles();
  const router = useRouter();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={title} onBack={() => router.back()} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Page de texte en sections titrées (conditions d'utilisation, mentions légales). */
export function HelpTextPage({ title, sections }: { title: string; sections: { title: string; body: string }[] }) {
  const styles = useStyles();
  return (
    <HelpPage title={title}>
      <Card>
        {sections.map((s, i) => (
          <View key={s.title} style={[styles.section, i > 0 && styles.divider]}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              {s.title}
            </Text>
            <Text style={styles.body}>{s.body}</Text>
          </View>
        ))}
      </Card>
    </HelpPage>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  content: { padding: 14, gap: 12, paddingBottom: 32 },
  section: { padding: 14, gap: 4 },
  divider: { borderTopWidth: 1, borderTopColor: c.border },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: c.brand },
  body: { fontSize: 14, lineHeight: 21, color: c.textBody },
}));
