import React from 'react';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { Ionicons, type IconName } from '../../components/ui/icon';
import { useT } from '../../i18n';
import { useOfflineSync } from '../../offline/use-offline-sync';
import { palette } from '../../theme/campus';

const icon =
  (name: IconName) =>
  ({ color, size }: { color: ColorValue; size: number }) => (
    <Ionicons name={name} color={color as string} size={size} />
  );

/** Onglets : Chat (barre masquée, navigation par le tiroir), Conversations, Profil (paramètres). */
export default function AppTabsLayout() {
  const t = useT();
  // Synchronisation hors ligne : au démarrage et au retour du réseau.
  useOfflineSync();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.accentText,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarStyle: { borderTopColor: palette.accentSoft, backgroundColor: palette.surface },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="chat"
        options={{ title: t.tabChat, tabBarIcon: icon('chatbox-outline'), tabBarStyle: { display: 'none' } }}
      />
      <Tabs.Screen
        name="conversations"
        options={{ title: t.tabConversations, tabBarIcon: icon('chatbubbles-outline') }}
      />
      <Tabs.Screen name="profile" options={{ title: t.tabProfile, tabBarIcon: icon('person-outline') }} />
    </Tabs>
  );
}
