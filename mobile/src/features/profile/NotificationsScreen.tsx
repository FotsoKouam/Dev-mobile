import React from 'react';
import { ScrollView, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Card } from '../../components/ui/Card';
import type { IconName } from '../../components/ui/icon';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useT } from '../../i18n';
import { makeStyles, useTheme } from '../../theme/theme';
import { NOTIFICATION_KEYS, useNotificationPreferences, type NotificationKey } from './notification-preferences';

const ICONS: Record<NotificationKey, IconName> = {
  answers: 'time-outline',
  documents: 'notifications-outline',
  reminders: 'time-outline',
  studentLife: 'people-outline',
  admin: 'information-circle-outline',
};

/** Page « Notifications » : un interrupteur par type de notification. */
export function NotificationsScreen() {
  const styles = useStyles();
  const t = useT();
  const router = useRouter();
  const { colors } = useTheme();
  const { prefs, toggle } = useNotificationPreferences();
  const labels: Record<NotificationKey, string> = {
    answers: t.notificationsAnswers,
    documents: t.notificationsDocuments,
    reminders: t.notificationsReminders,
    studentLife: t.notificationsStudentLife,
    admin: t.notificationsAdmin,
  };
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.notificationsTitle} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          {NOTIFICATION_KEYS.map((key, i) => (
            <ListRow
              key={key}
              icon={ICONS[key]}
              label={labels[key]}
              divider={i > 0}
              testID={`notification-row-${key}`}
              right={
                <Switch
                  value={prefs[key]}
                  onValueChange={() => toggle(key)}
                  accessibilityLabel={labels[key]}
                  testID={`notification-${key}`}
                  trackColor={{ false: colors.border, true: colors.accent }}
                  thumbColor={colors.surface}
                />
              }
            />
          ))}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  content: { padding: 14, gap: 12 },
}));
