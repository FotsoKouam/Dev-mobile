import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fr } from '../../i18n/fr';
import { fonts, palette, radius, TOUCH_MIN } from '../../theme/campus';
import { Avatar } from './Avatar';
import { ConnectionStatus } from './ConnectionStatus';
import { Ionicons, type IconName } from './icon';

export type DrawerDestination = 'profile' | 'conversations' | 'documents' | 'settings' | 'help';

interface Props {
  visible: boolean;
  userName: string;
  userRole?: string;
  online: boolean;
  active?: DrawerDestination;
  onClose: () => void;
  onNavigate: (destination: DrawerDestination) => void;
}

const ITEMS: { key: DrawerDestination; label: string; icon: IconName }[] = [
  { key: 'conversations', label: fr.drawerMyConversations, icon: 'chatbox-outline' },
  { key: 'documents', label: fr.drawerDocuments, icon: 'document-outline' },
  { key: 'settings', label: fr.drawerSettings, icon: 'settings-outline' },
  { key: 'help', label: fr.drawerHelp, icon: 'help-circle-outline' },
];

/** Tiroir de navigation (panneau bleu marine), ouvert depuis la bannière du chat. */
export function AppDrawer({ visible, userName, userRole, online, active, onClose, onNavigate }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.root}>
        <SafeAreaView style={styles.panel} edges={['top', 'bottom', 'left']}>
          <Pressable
            onPress={() => onNavigate('profile')}
            accessibilityRole="button"
            accessibilityLabel={[userName, userRole].filter(Boolean).join(', ')}
            style={styles.user}
          >
            <Avatar name={userName} size={36} />
            <View style={styles.userTexts}>
              <Text style={styles.userName} numberOfLines={1}>
                {userName}
              </Text>
              {userRole ? <Text style={styles.userRole}>{userRole}</Text> : null}
            </View>
            <Ionicons name="chevron-forward" size={18} color={palette.onNavyMuted} />
          </Pressable>

          <View style={styles.menu}>
            {ITEMS.map((item) => {
              const selected = item.key === active;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => onNavigate(item.key)}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  accessibilityState={{ selected }}
                  style={[styles.item, selected && styles.itemActive]}
                >
                  <Ionicons name={item.icon} size={18} color={palette.onNavy} />
                  <Text style={styles.itemText}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.footer}>
            <ConnectionStatus online={online} tone="dark" />
          </View>
        </SafeAreaView>
        <Pressable
          style={styles.scrim}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={fr.drawerClose}
          testID="drawer-scrim"
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row' },
  panel: { width: '78%', maxWidth: 320, backgroundColor: palette.navy, paddingHorizontal: 12 },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  user: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64, paddingVertical: 12 },
  userTexts: { flex: 1 },
  userName: { fontFamily: fonts.serif, fontSize: 16, fontWeight: '700', color: palette.onNavy },
  userRole: { fontSize: 12, color: palette.onNavyMuted },
  menu: { marginTop: 16, gap: 4 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: TOUCH_MIN,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
  },
  itemActive: { backgroundColor: palette.navyMid },
  itemText: { fontSize: 14, color: palette.onNavy, fontWeight: '600' },
  footer: { marginTop: 'auto', paddingVertical: 16 },
});
