import React from 'react';
import { Tabs } from 'expo-router';
import { Text, type ColorValue } from 'react-native';
import { Ionicons, type IconName } from '../../components/ui/icon';
import { useT } from '../../i18n';
import { useNotifications } from '../../notifications/use-notifications';
import { useOfflineSync } from '../../offline/use-offline-sync';
import { useTheme } from '../../theme/theme';

type TabIconProps = { focused: boolean; color: ColorValue; size: number };

/** Onglets : Chat (barre masquée, navigation par le tiroir), Conversations, Documents, Profil (paramètres). */
export default function AppTabsLayout() {
  const t = useT();
  const { colors } = useTheme();
  // Synchronisation hors ligne : au démarrage et au retour du réseau.
  useOfflineSync();
  // Notifications locales : autorisation, réglages et ouverture de la bonne page au clic.
  useNotifications();

  // Maquette : onglet actif = icône dorée et titre bleu gras ; onglets inactifs = icône et titre grisés.
  const icon =
    (name: IconName) =>
    ({ focused, size }: TabIconProps) => <Ionicons name={name} color={focused ? colors.accent : colors.textMuted} size={size} />;
  const label = ({ focused, children }: { focused: boolean; children: string }) => (
    <Text style={{ fontSize: 11, fontWeight: focused ? '700' : '500', color: focused ? colors.brand : colors.textMuted }}>
      {children}
    </Text>
  );
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: 'shift',
        tabBarLabel: label,
        // Filet doré au-dessus de la barre, comme sur la maquette.
        tabBarStyle: { borderTopColor: colors.accent, borderTopWidth: 1, backgroundColor: colors.surface },
        sceneStyle: { backgroundColor: colors.background },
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
      <Tabs.Screen name="profile" options={{ title: t.tabProfile, tabBarIcon: icon('person-outline') }} />
    </Tabs>
  );
}
