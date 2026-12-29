import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Avatar } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { Ionicons } from '../../components/ui/icon';
import { ListRow } from '../../components/ui/ListRow';
import { OptionsSheet } from '../../components/ui/OptionsSheet';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useProfile } from '../../hooks/use-profile';
import { LANGUAGES, setLanguage, useLanguage, useT } from '../../i18n';
import { routes } from '../../navigation/routes';
import { formatSize } from '../../utils/format-size';
import { useStorageUsed } from './use-storage-used';
import { makeStyles, setThemePreference, useTheme, THEME_PREFERENCES, useThemePreference, type ThemePreference } from '../../theme/theme';
import { useLogoutConfirmation } from './LogoutConfirmation';

/** Paramètres (onglet « Profil ») : identité en lecture seule, préférences, déconnexion. */
export function SettingsScreen() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const profile = useProfile();
  const t = useT();
  const { askLogout, logoutDialog } = useLogoutConfirmation();
  const language = useLanguage();
  const appearance = useThemePreference();
  const styles = useStyles();
  const { colors } = useTheme();
  const storage = formatSize(useStorageUsed(), { bytes: t.sizeBytes, kilobytes: t.sizeKilobytes, megabytes: t.sizeMegabytes });
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);

  const chooseAppearance = (key: string) => {
    setAppearanceOpen(false);
    void setThemePreference(key as ThemePreference);
  };

  const chooseLanguage = (key: string) => {
    setLanguageOpen(false);
    void setLanguage(key as (typeof LANGUAGES)[number]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.settingsTitle} onBack={() => (from === 'profile' ? router.back() : router.navigate(routes.chat))} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <Pressable
            onPress={() => router.push(routes.profileFromSettings)}
            accessibilityRole="button"
            accessibilityLabel={[profile.name, profile.email].filter(Boolean).join(', ')}
            style={styles.user}
            testID="settings-profile"
          >
            <Avatar name={profile.name} size={40} />
            <View style={styles.flex}>
              <Text style={styles.userName}>{profile.name}</Text>
              {profile.email ? <Text style={styles.userEmail}>{profile.email}</Text> : null}
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        </Card>
        <Card>
          <ListRow icon="person-outline" label={t.settingsAccount} onPress={() => router.push(routes.profileFromSettings)} testID="settings-account" />
          <ListRow
            icon="notifications-outline"
            label={t.settingsNotifications}
            onPress={() => router.push(routes.notifications)}
            divider
            testID="settings-notifications"
          />
          <ListRow
            icon="eye-outline"
            label={t.settingsAppearance}
            value={t.appearanceNames[appearance]}
            onPress={() => setAppearanceOpen(true)}
            showChevron
            divider
            testID="settings-appearance"
          />
          <ListRow
            icon="globe-outline"
            label={t.settingsLanguage}
            value={t.languageNames[language]}
            onPress={() => setLanguageOpen(true)}
            showChevron
            divider
            testID="settings-language"
          />
          <ListRow
            icon="file-tray-full-outline"
            label={t.settingsStorage}
            value={`${storage} / ${t.storageQuota}`}
            onPress={() => router.navigate(routes.documents)}
            showChevron
            divider
            testID="settings-storage"
          />
          <ListRow
            icon="help-circle-outline"
            label={t.settingsHelp}
            onPress={() => router.push(routes.help)}
            divider
          />
        </Card>
        <Card>
          <ListRow icon="close-circle-outline" label={t.logout} onPress={askLogout} destructive testID="logout" />
        </Card>
      </ScrollView>
      {logoutDialog}
      <OptionsSheet
        visible={languageOpen}
        title={t.settingsLanguageChoose}
        options={LANGUAGES.map((lang) => ({ key: lang, label: t.languageNames[lang], selected: lang === language }))}
        onSelect={chooseLanguage}
        onClose={() => setLanguageOpen(false)}
        testID="language-sheet"
      />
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
  user: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, minHeight: 64, backgroundColor: c.surface },
  userName: { fontSize: 14, fontWeight: '700', color: c.brand },
  userEmail: { fontSize: 12, color: c.textMuted },
}));
