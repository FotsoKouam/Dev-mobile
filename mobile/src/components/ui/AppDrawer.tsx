import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Modal, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useT, type Strings } from '../../i18n';
import { fonts, radius, TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import { Avatar } from './Avatar';
import { DrawerWaves } from './DrawerWaves';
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

const OPEN_MS = 260;
const CLOSE_MS = 200;
const SWIPE_CLOSE_DISTANCE = 60;

/**
 * Tiroir de navigation : glisse depuis la gauche, se ferme d'un appui à côté ou en le faisant glisser
 * vers la gauche. Thème clair : fond blanc, texte bleu, élément choisi en doré (comme la barre d'onglets) ;
 * thème sombre : panneau bleu marine.
 */
export function AppDrawer({ visible, userName, userRole, online, active, onClose, onNavigate }: Props) {
  const { colors, scheme } = useTheme();
  const styles = useStyles();
  const t = useT();
  const light = scheme === 'light';
  const { width: screenWidth } = useWindowDimensions();
  const panelWidth = Math.min(screenWidth * 0.78, 320);

  // Le Modal reste affiché le temps de l'animation de fermeture.
  const [shown, setShown] = useState(visible);
  const slide = useRef(new Animated.Value(visible ? 0 : -panelWidth)).current;
  const dragging = useRef(false);

  useEffect(() => {
    if (visible) {
      setShown(true);
      slide.setValue(-panelWidth);
      Animated.timing(slide, { toValue: 0, duration: OPEN_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    } else if (shown) {
      Animated.timing(slide, { toValue: -panelWidth, duration: CLOSE_MS, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(
        ({ finished }) => {
          if (finished) setShown(false);
        },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, panelWidth]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => g.dx < -8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderGrant: () => {
          dragging.current = true;
        },
        onPanResponderMove: (_e, g) => slide.setValue(Math.min(0, g.dx)),
        onPanResponderRelease: (_e, g) => {
          dragging.current = false;
          if (g.dx < -SWIPE_CLOSE_DISTANCE || g.vx < -0.5) onClose();
          else Animated.spring(slide, { toValue: 0, useNativeDriver: true }).start();
        },
        onPanResponderTerminate: () => {
          dragging.current = false;
          Animated.spring(slide, { toValue: 0, useNativeDriver: true }).start();
        },
      }),
    [onClose, slide],
  );

  const fade = slide.interpolate({ inputRange: [-panelWidth, 0], outputRange: [0, 1], extrapolate: 'clamp' });
  const iconColor = light ? colors.brand : colors.onNavy;

  return (
    <Modal visible={shown} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.root}>
        <Animated.View style={[styles.scrimLayer, { opacity: fade }]} pointerEvents="none" />
        <Pressable
          style={styles.scrim}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t.drawerClose}
          testID="drawer-scrim"
        />
        <Animated.View
          style={[styles.panelWrap, { width: panelWidth, transform: [{ translateX: slide }] }]}
          {...pan.panHandlers}
        >
          <SafeAreaView style={[styles.panel, light && styles.panelLight]} edges={['top', 'bottom', 'left']}>
            <DrawerWaves tone={light ? 'light' : 'dark'} width={panelWidth} />
            <Pressable
              onPress={() => onNavigate('settings')}
              testID="drawer-user"
              accessibilityRole="button"
              accessibilityLabel={[userName, userRole].filter(Boolean).join(', ')}
              style={styles.user}
            >
              <Avatar name={userName} size={36} />
              <View style={styles.userTexts}>
                <Text style={[styles.userName, light && styles.textLight]} numberOfLines={1}>
                  {userName}
                </Text>
                {userRole ? <Text style={[styles.userRole, light && styles.mutedLight]}>{userRole}</Text> : null}
              </View>
              <Ionicons name="chevron-forward" size={18} color={light ? colors.textMuted : colors.onNavyMuted} />
            </Pressable>

            <View style={styles.menu}>
              {ITEMS.map((item) => {
                const selected = item.key === active;
                const label = t[item.label] as string;
                const tint = light && selected ? colors.accentText : iconColor;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => onNavigate(item.key)}
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    accessibilityState={{ selected }}
                    style={[styles.item, selected && (light ? styles.itemActiveLight : styles.itemActive)]}
                  >
                    <Ionicons name={item.icon} size={18} color={tint} />
                    <Text style={[styles.itemText, light && styles.textLight, { color: tint }]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.footer}>
              <ConnectionStatus online={online} tone={light ? 'light' : 'dark'} />
            </View>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1 },
  scrimLayer: { ...StyleSheet.absoluteFill, backgroundColor: c.scrim },
  scrim: { ...StyleSheet.absoluteFill },
  panelWrap: { position: 'absolute', top: 0, bottom: 0, left: 0 },
  panel: { flex: 1, backgroundColor: c.panel, paddingHorizontal: 12, overflow: 'hidden' },
  // Thème clair : fond blanc, filet à droite.
  panelLight: { backgroundColor: c.surface, borderRightWidth: 1, borderRightColor: c.border },
  textLight: { color: c.brand },
  mutedLight: { color: c.textMuted },
  itemActiveLight: { backgroundColor: c.accentSoft },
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
  itemText: { fontSize: 14, fontWeight: '600' },
  footer: { marginTop: 'auto', paddingVertical: 16 },
}));
