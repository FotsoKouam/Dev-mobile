import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '../../i18n';
import { fonts, palette, TOUCH_MIN } from '../../theme/campus';
import { Avatar } from './Avatar';
import { ConnectionStatus } from './ConnectionStatus';
import { Ionicons } from './icon';

interface Props {
  title: string;
  online: boolean;
  userName: string;
  onMenuPress: () => void;
  onAvatarPress: () => void;
}

/** Bannière du chat : menu à gauche, titre + connexion au centre, avatar à droite. */
export function AppHeader({ title, online, userName, onMenuPress, onAvatarPress }: Props) {
  const t = useT();
  return (
    <View style={styles.bar}>
      <Pressable
        onPress={onMenuPress}
        accessibilityRole="button"
        accessibilityLabel={t.openMenu}
        style={styles.side}
        hitSlop={4}
      >
        <Ionicons name="menu" size={24} color={palette.navy} />
      </Pressable>
      <View style={styles.center}>
        <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
        <ConnectionStatus online={online} />
      </View>
      <View style={styles.side}>
        <Avatar name={userName} size={30} onPress={onAvatarPress} accessibilityLabel={t.openProfile} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: palette.surface,
    borderBottomWidth: 1,
    borderBottomColor: palette.accentSoft,
  },
  side: { width: TOUCH_MIN + 4, minHeight: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', gap: 2 },
  title: { fontFamily: fonts.serif, fontSize: 16, fontWeight: '700', color: palette.navy },
});
