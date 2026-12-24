import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '../../i18n';
import { palette, radius } from '../../theme/campus';
import type { Folder } from '../../types/chat';
import { Ionicons } from './icon';

export function FolderCard({ folder, onPress }: { folder: Folder; onPress?: () => void }) {
  const t = useT();
  const count = t.folderCount(folder.conversationCount);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${folder.name}, ${count}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Ionicons name="folder" size={22} color={folder.color} />
      <Text style={styles.name} numberOfLines={1}>
        {folder.name}
      </Text>
      <Text style={styles.count}>{count}</Text>
    </Pressable>
  );
}

/** Étiquette de dossier affichée sur une conversation. */
export function FolderTag({ folder }: { folder: Folder }) {
  return (
    <View style={styles.tag}>
      <Text style={styles.tagText}>{folder.name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 128,
    minHeight: 76,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.border,
  },
  pressed: { backgroundColor: palette.background },
  name: { fontSize: 13, fontWeight: '700', color: palette.text },
  count: { fontSize: 11, color: palette.textMuted },
  tag: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: palette.folderLight,
  },
  tagText: { fontSize: 11, fontWeight: '700', color: palette.navy },
});
