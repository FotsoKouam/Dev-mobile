import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useT } from '../../i18n';
import { fonts, TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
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
  const { colors } = useTheme();
  const styles = useStyles();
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
        <Ionicons name="menu" size={24} color={colors.brand} />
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

const useStyles = makeStyles((c) => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.accentSoft,
  },
  side: { width: TOUCH_MIN + 4, minHeight: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', gap: 2 },
  title: { fontFamily: fonts.serif, fontSize: 16, fontWeight: '700', color: c.brand },
}));
