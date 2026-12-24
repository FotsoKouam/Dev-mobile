import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { palette, radius } from '../../theme/campus';
import type { ConversationSummary, Folder } from '../../types/chat';
import { formatShortDate } from '../../utils/format';
import { FolderTag } from './FolderCard';
import { Ionicons } from './icon';

interface Props {
  conversation: ConversationSummary;
  folder?: Folder;
  onPress: () => void;
}

export function ConversationRow({ conversation, folder, onPress }: Props) {
  const meta = [formatShortDate(conversation.updatedAt), conversation.subtitle].filter(Boolean).join(' · ');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[conversation.title, meta, folder?.name].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.icon}>
        <Ionicons name="chatbox-outline" size={18} color={palette.navy} />
      </View>
      <View style={styles.texts}>
        <Text style={styles.title} numberOfLines={2}>
          {conversation.title}
        </Text>
        {meta ? <Text style={styles.meta}>{meta}</Text> : null}
        {folder ? <FolderTag folder={folder} /> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    padding: 12,
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.border,
  },
  pressed: { backgroundColor: palette.background },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: palette.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1 },
  title: { fontSize: 14, fontWeight: '700', color: palette.text },
  meta: { fontSize: 12, color: palette.textMuted, marginTop: 2 },
});
