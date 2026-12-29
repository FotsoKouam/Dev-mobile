import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useT, type Strings } from '../../i18n';
import { fonts, radius, TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import { Avatar } from './Avatar';
import { ConnectionStatus } from './ConnectionStatus';
import { Ionicons, type IconName } from './icon';

export type DrawerDestination = 'conversations' | 'documents' | 'search' | 'saved' | 'settings' | 'help';

interface Props {
  visible: boolean;
  userName: string;
  userRole?: string;
  online: boolean;
  active?: DrawerDestination;
  onClose: () => void;
  onNavigate: (destination: DrawerDestination) => void;
}

const ITEMS: { key: DrawerDestination; label: keyof Strings; icon: IconName }[] = [
  { key: 'conversations', label: 'drawerMyConversations', icon: 'chatbox-outline' },
  { key: 'documents', label: 'drawerDocuments', icon: 'document-text-outline' },
  { key: 'search', label: 'drawerSearch', icon: 'search-outline' },
  { key: 'saved', label: 'drawerSaved', icon: 'bookmark-outline' },
  { key: 'settings', label: 'drawerSettings', icon: 'settings-outline' },
  { key: 'help', label: 'drawerHelp', icon: 'help-circle-outline' },
];

/** Tiroir de navigation (panneau bleu marine), ouvert depuis la bannière du chat. */
export function AppDrawer({ visible, userName, userRole, online, active, onClose, onNavigate }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.root}>
        <SafeAreaView style={styles.panel} edges={['top', 'bottom', 'left']}>
          <Pressable
            onPress={() => onNavigate('settings')}
            testID="drawer-user"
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
            <Ionicons name="chevron-forward" size={18} color={colors.onNavyMuted} />
          </Pressable>

          <View style={styles.menu}>
            {ITEMS.map((item) => {
              const selected = item.key === active;
              const label = t[item.label] as string;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => onNavigate(item.key)}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  accessibilityState={{ selected }}
                  style={[styles.item, selected && styles.itemActive]}
                >
                  <Ionicons name={item.icon} size={18} color={colors.onNavy} />
                  <Text style={styles.itemText}>{label}</Text>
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
          accessibilityLabel={t.drawerClose}
          testID="drawer-scrim"
        />
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, flexDirection: 'row' },
  panel: { width: '78%', maxWidth: 320, backgroundColor: c.panel, paddingHorizontal: 12 },
  scrim: { flex: 1, backgroundColor: c.scrim },
  user: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64, paddingVertical: 12 },
  userTexts: { flex: 1 },
  userName: { fontFamily: fonts.serif, fontSize: 16, fontWeight: '700', color: c.onNavy },
  userRole: { fontSize: 12, color: c.onNavyMuted },
  menu: { marginTop: 16, gap: 4 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: TOUCH_MIN,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
  },
  itemActive: { backgroundColor: c.panelActive },
  itemText: { fontSize: 14, color: c.onNavy, fontWeight: '600' },
  footer: { marginTop: 'auto', paddingVertical: 16 },
}));
