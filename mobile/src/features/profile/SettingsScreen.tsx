import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Avatar } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Ionicons } from '../../components/ui/icon';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useProfile } from '../../hooks/use-profile';
import { fr } from '../../i18n/fr';
import { mockStorageUsage } from '../../mocks/profile';
import { routes } from '../../navigation/routes';
import { palette } from '../../theme/campus';
import { showComingSoon } from '../../utils/coming-soon';
import { logout } from './logout';

export function SettingsScreen() {
  const router = useRouter();
  const profile = useProfile();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={fr.settingsTitle} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <Pressable
            onPress={() => router.navigate(routes.profile)}
            accessibilityRole="button"
            accessibilityLabel={profile.name}
            style={styles.user}
          >
            <Avatar name={profile.name} size={40} />
            <View style={styles.flex}>
              <Text style={styles.userName}>{profile.name}</Text>
              {profile.email ? <Text style={styles.userEmail}>{profile.email}</Text> : null}
            </View>
            <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
          </Pressable>
        </Card>
        <Card>
          <ListRow icon="person-outline" label={fr.settingsAccount} onPress={() => router.navigate(routes.profile)} />
          <ListRow
            icon="notifications-outline"
            label={fr.settingsNotifications}
            onPress={() => router.push(routes.notifications)}
            divider
          />
          <ListRow
            icon="contrast-outline"
            label={fr.settingsAppearance}
            value={fr.settingsAppearanceValue}
            onPress={showComingSoon}
            showChevron
            divider
          />
          <ListRow
            icon="globe-outline"
            label={fr.settingsLanguage}
            value={fr.settingsLanguageValue}
            onPress={showComingSoon}
            showChevron
            divider
          />
          <ListRow
            icon="server-outline"
            label={fr.settingsStorage}
            value={mockStorageUsage}
            onPress={showComingSoon}
            showChevron
            divider
          />
          <ListRow
            icon="help-circle-outline"
            label={fr.settingsHelp}
            onPress={() => router.push(routes.help)}
            divider
          />
        </Card>
        <Card>
          <ListRow icon="log-out-outline" label={fr.logout} onPress={logout} destructive testID="logout" />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  content: { padding: 14, gap: 12 },
  flex: { flex: 1 },
  user: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, minHeight: 64 },
  userName: { fontSize: 15, fontWeight: '700', color: palette.text },
  userEmail: { fontSize: 12, color: palette.textMuted },
});
