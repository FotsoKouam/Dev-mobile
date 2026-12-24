import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Card } from '../../components/ui/Card';
import type { IconName } from '../../components/ui/icon';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { fr } from '../../i18n/fr';
import { mockNotificationPrefs, type NotificationKey } from '../../mocks/profile';
import { palette } from '../../theme/campus';

const ITEMS: { key: NotificationKey; label: string; icon: IconName }[] = [
  { key: 'newAnswers', label: fr.notifNewAnswers, icon: 'chatbubble-ellipses-outline' },
  { key: 'newDocuments', label: fr.notifNewDocuments, icon: 'notifications-outline' },
  { key: 'reminders', label: fr.notifReminders, icon: 'time-outline' },
  { key: 'studentLife', label: fr.notifStudentLife, icon: 'people-outline' },
  { key: 'admin', label: fr.notifAdmin, icon: 'information-circle-outline' },
];

/** Préférences de notification — locales à l'écran (aucune API de préférences pour l'instant). */
export function NotificationsScreen() {
  const router = useRouter();
  const [prefs, setPrefs] = useState(mockNotificationPrefs);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={fr.notificationsTitle} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          {ITEMS.map((item, i) => (
            <ListRow
              key={item.key}
              icon={item.icon}
              label={item.label}
              divider={i > 0}
              right={
                <Switch
                  value={prefs[item.key]}
                  onValueChange={(v) => setPrefs((p) => ({ ...p, [item.key]: v }))}
                  accessibilityLabel={item.label}
                  trackColor={{ false: '#9CA3AF', true: palette.accent }}
                  thumbColor={palette.surface}
                  testID={`switch-${item.key}`}
                />
              }
            />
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
