import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Card } from '../../components/ui/Card';
import type { IconName } from '../../components/ui/icon';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useT } from '../../i18n';
import { palette } from '../../theme/campus';
import { showComingSoon } from '../../utils/coming-soon';

const ITEMS: { label: 'helpGuide' | 'helpFaq' | 'helpContact' | 'helpTerms' | 'helpLegal'; icon: IconName }[] = [
  { label: 'helpGuide', icon: 'book-outline' },
  { label: 'helpFaq', icon: 'help-circle-outline' },
  { label: 'helpContact', icon: 'mail-outline' },
  { label: 'helpTerms', icon: 'document-text-outline' },
  { label: 'helpLegal', icon: 'shield-checkmark-outline' },
];

export function HelpScreen() {
  const t = useT();
  const router = useRouter();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.helpTitle} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          {ITEMS.map((item, i) => (
            <ListRow key={item.label} icon={item.icon} label={t[item.label]} onPress={showComingSoon} divider={i > 0} />
          ))}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  content: { padding: 14 },
});
