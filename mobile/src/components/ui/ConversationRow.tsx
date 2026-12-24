import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useT } from '../../i18n';
import { radius, TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import type { ConversationSummary, Folder } from '../../types/chat';
import { formatShortDate } from '../../utils/format';
import { FolderTag } from './FolderCard';
import { Ionicons } from './icon';

interface Props {
  conversation: ConversationSummary;
  folder?: Folder;
  onPress: () => void;
  /** Ouvre le menu de la conversation (déplacer vers un dossier). */
  onMenuPress?: () => void;
}

export function ConversationRow({ conversation, folder, onPress, onMenuPress }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const meta = [formatShortDate(conversation.updatedAt), conversation.subtitle].filter(Boolean).join(' · ');
  return (
    <View style={styles.row}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={[conversation.title, meta, folder?.name].filter(Boolean).join(', ')}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        <View style={styles.icon}>
          <Ionicons name="chatbox-outline" size={18} color={colors.brand} />
        </View>
        <View style={styles.texts}>
          <Text style={styles.title} numberOfLines={2}>
            {conversation.title}
          </Text>
          {meta ? <Text style={styles.meta}>{meta}</Text> : null}
          {folder ? <FolderTag folder={folder} /> : null}
        </View>
        {onMenuPress ? null : <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />}
      </Pressable>
      {onMenuPress ? (
        <Pressable
          onPress={onMenuPress}
          accessibilityRole="button"
          accessibilityLabel={t.conversationMenu(conversation.title)}
          style={({ pressed }) => [styles.menu, pressed && styles.pressed]}
          testID={`conversation-menu-${conversation.id}`}
        >
          <Ionicons name="ellipsis-vertical" size={18} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 56,
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    overflow: 'hidden',
  },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  pressed: { backgroundColor: c.background },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: c.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1 },
  title: { fontSize: 14, fontWeight: '700', color: c.text },
  meta: { fontSize: 12, color: c.textMuted, marginTop: 2 },
  menu: { width: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
}));
