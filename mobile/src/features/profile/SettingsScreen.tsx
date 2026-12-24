import React, { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Avatar } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { ListRow } from '../../components/ui/ListRow';
import { OptionsSheet } from '../../components/ui/OptionsSheet';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useProfile } from '../../hooks/use-profile';
import { LANGUAGES, setLanguage, useLanguage, useT } from '../../i18n';
import { routes } from '../../navigation/routes';
import { makeStyles, setThemePreference, THEME_PREFERENCES, useThemePreference, type ThemePreference } from '../../theme/theme';
import { logout } from './logout';

/** Paramètres (onglet « Profil ») : identité en lecture seule, préférences, déconnexion. */
export function SettingsScreen() {
  const router = useRouter();
  const profile = useProfile();
  const t = useT();
  const language = useLanguage();
  const appearance = useThemePreference();
  const styles = useStyles();
  const [appearanceOpen, setAppearanceOpen] = useState(false);

  const chooseAppearance = (key: string) => {
    setAppearanceOpen(false);
    void setThemePreference(key as ThemePreference);
  };

  const chooseLanguage = () => {
    Alert.alert(t.settingsLanguageChoose, undefined, [
      ...LANGUAGES.map((lang) => ({
        text: t.languageNames[lang],
        onPress: () => void setLanguage(lang),
      })),
      { text: t.cancel, style: 'cancel' as const },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.settingsTitle} onBack={() => router.navigate(routes.chat)} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <View style={styles.user} accessible accessibilityLabel={[profile.name, profile.email].filter(Boolean).join(', ')}>
            <Avatar name={profile.name} size={40} />
            <View style={styles.flex}>
              <Text style={styles.userName}>{profile.name}</Text>
              {profile.email ? <Text style={styles.userEmail}>{profile.email}</Text> : null}
            </View>
          </View>
        </Card>
        <Card>
          <ListRow
            icon="contrast-outline"
            label={t.settingsAppearance}
            value={t.appearanceNames[appearance]}
            onPress={() => setAppearanceOpen(true)}
            showChevron
            testID="settings-appearance"
          />
          <ListRow
            icon="globe-outline"
            label={t.settingsLanguage}
            value={t.languageNames[language]}
            onPress={chooseLanguage}
            showChevron
            divider
            testID="settings-language"
          />
          <ListRow
            icon="help-circle-outline"
            label={t.settingsHelp}
            onPress={() => router.push(routes.help)}
            divider
          />
        </Card>
        <Card>
          <ListRow icon="log-out-outline" label={t.logout} onPress={logout} destructive testID="logout" />
        </Card>
      </ScrollView>
      <OptionsSheet
        visible={appearanceOpen}
        title={t.settingsAppearanceChoose}
        options={THEME_PREFERENCES.map((pref) => ({
          key: pref,
          label: t.appearanceNames[pref],
          icon: APPEARANCE_ICONS[pref],
          selected: pref === appearance,
        }))}
        onSelect={chooseAppearance}
        onClose={() => setAppearanceOpen(false)}
        testID="appearance-sheet"
      />
    </SafeAreaView>
  );
}

const APPEARANCE_ICONS = {
  light: 'sunny-outline',
  dark: 'moon-outline',
  system: 'phone-portrait-outline',
} as const;

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  content: { padding: 14, gap: 12 },
  flex: { flex: 1 },
  user: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, minHeight: 64 },
  userName: { fontSize: 15, fontWeight: '700', color: c.text },
  userEmail: { fontSize: 12, color: c.textMuted },
}));
