import React from 'react';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { Ionicons, type IconName } from '../../components/ui/icon';
import { fr } from '../../i18n/fr';
import { palette } from '../../theme/campus';

const icon =
  (name: IconName) =>
  ({ color, size }: { color: ColorValue; size: number }) => (
    <Ionicons name={name} color={color as string} size={size} />
  );

/** Onglets : Chat (barre masquée, navigation par le tiroir), Conversations, Documents, Profil. */
export default function AppTabsLayout() {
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
        options={{ title: fr.tabChat, tabBarIcon: icon('chatbox-outline'), tabBarStyle: { display: 'none' } }}
      />
      <Tabs.Screen
        name="conversations"
        options={{ title: fr.tabConversations, tabBarIcon: icon('chatbubbles-outline') }}
      />
      <Tabs.Screen name="documents" options={{ title: fr.tabDocuments, tabBarIcon: icon('folder-outline') }} />
      <Tabs.Screen name="profile" options={{ title: fr.tabProfile, tabBarIcon: icon('person-outline') }} />
    </Tabs>
  );
}
