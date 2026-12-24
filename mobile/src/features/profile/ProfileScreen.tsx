import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Avatar } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useProfile } from '../../hooks/use-profile';
import { fr } from '../../i18n/fr';
import { routes } from '../../navigation/routes';
import { fonts, palette } from '../../theme/campus';
import { showComingSoon } from '../../utils/coming-soon';
import { logout } from './logout';

export function ProfileScreen() {
  const router = useRouter();
  const profile = useProfile();
  const details = [profile.role, profile.className].filter(Boolean).join(' · ');

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={fr.profileTitle} onBack={() => router.navigate(routes.chat)} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <View style={styles.user}>
            <Avatar name={profile.name} size={56} />
            <View style={styles.flex}>
              <Text style={styles.userName} accessibilityRole="header">
                {profile.name}
              </Text>
              {details ? <Text style={styles.details}>{details}</Text> : null}
            </View>
          </View>
        </Card>
        <Card>
          <ListRow icon="people-outline" label={fr.profileSpaces} onPress={showComingSoon} />
          <ListRow icon="download-outline" label={fr.profileDownloads} onPress={showComingSoon} divider />
          <ListRow
            icon="options-outline"
            label={fr.profilePreferences}
            onPress={() => router.push(routes.settings)}
            divider
          />
          <ListRow icon="help-circle-outline" label={fr.profileHelp} onPress={() => router.push(routes.help)} divider />
        </Card>
        <Card>
          <ListRow icon="log-out-outline" label={fr.logout} onPress={logout} destructive />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  content: { padding: 14, gap: 12 },
  flex: { flex: 1 },
  user: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  userName: { fontFamily: fonts.serif, fontSize: 18, fontWeight: '700', color: palette.navy },
  details: { fontSize: 13, color: palette.textMuted, marginTop: 2 },
});
