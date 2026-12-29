import React from 'react';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { Ionicons, type IconName } from '../../components/ui/icon';
import { useT } from '../../i18n';
import { useOfflineSync } from '../../offline/use-offline-sync';
import { useTheme } from '../../theme/theme';

const icon =
  (name: IconName) =>
  ({ color, size }: { color: ColorValue; size: number }) => (
    <Ionicons name={name} color={color as string} size={size} />
  );

/** Onglets : Chat (barre masquée, navigation par le tiroir), Conversations, Documents, Profil (paramètres). */
export default function AppTabsLayout() {
  const t = useT();
  const { colors } = useTheme();
  // Synchronisation hors ligne : au démarrage et au retour du réseau.
  useOfflineSync();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accentText,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { borderTopColor: colors.accentSoft, backgroundColor: colors.surface },
        sceneStyle: { backgroundColor: colors.background },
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
      <Tabs.Screen
        name="documents"
        options={{ title: t.tabDocuments, tabBarIcon: icon('document-text-outline') }}
      />
      <Tabs.Screen name="search" options={{ title: t.tabSearch, tabBarIcon: icon('search-outline') }} />
      {/* Réponses enregistrées : accessibles depuis le tiroir, sans onglet. */}
      <Tabs.Screen name="saved" options={{ href: null }} />
      <Tabs.Screen name="profile" options={{ title: t.tabProfile, tabBarIcon: icon('person-outline') }} />
    </Tabs>
  );
}
