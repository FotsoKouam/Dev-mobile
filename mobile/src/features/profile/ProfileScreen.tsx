import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Avatar } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { ListRow } from '../../components/ui/ListRow';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useProfile } from '../../hooks/use-profile';
import { useT } from '../../i18n';
import { routes } from '../../navigation/routes';
import { fonts } from '../../theme/campus';
import { makeStyles } from '../../theme/theme';
import { useLogoutConfirmation } from './LogoutConfirmation';

/** « Mon Profil » (onglet Profil) : identité, accès rapides, déconnexion. */
export function ProfileScreen() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const profile = useProfile();
  const t = useT();
  const styles = useStyles();
  const { askLogout, logoutDialog } = useLogoutConfirmation();
  const line = [profile.role ?? t.profileRoleStudent, profile.className].filter(Boolean).join(' · ');
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.profileTitle} onBack={() => (from === 'settings' ? router.back() : router.navigate(routes.chat))} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <View style={styles.user} accessible accessibilityLabel={[profile.name, line].filter(Boolean).join(', ')}>
            <Avatar name={profile.name} size={56} />
            <View style={styles.flex}>
              <Text style={styles.name}>{profile.name}</Text>
              <Text style={styles.line}>{line}</Text>
            </View>
          </View>
        </Card>
        <Card>
          <ListRow icon="people-outline" label={t.profileSpaces} onPress={() => router.navigate(routes.conversations)} testID="profile-spaces" />
          <ListRow icon="download-outline" label={t.profileDownloads} onPress={() => router.navigate(routes.documents)} divider testID="profile-downloads" />
          <ListRow icon="sunny-outline" label={t.profilePreferences} onPress={() => router.push(routes.settingsFromProfile)} divider testID="profile-preferences" />
          <ListRow icon="help-circle-outline" label={t.profileHelp} onPress={() => router.push(routes.help)} divider testID="profile-help" />
        </Card>
        <Card>
          <ListRow icon="close-circle-outline" label={t.logout} onPress={askLogout} destructive testID="logout" />
        </Card>
      </ScrollView>
      {logoutDialog}
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  content: { padding: 14, gap: 12 },
  flex: { flex: 1 },
  user: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, backgroundColor: c.surface },
  name: { fontFamily: fonts.serif, fontSize: 16, fontWeight: '700', color: c.brand },
  line: { fontSize: 12, color: c.textMuted, marginTop: 2 },
}));
