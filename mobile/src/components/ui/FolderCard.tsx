import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useT } from '../../i18n';
import { onFolderColor, radius } from '../../theme/campus';
import { makeStyles } from '../../theme/theme';
import type { Folder } from '../../types/chat';
import { Ionicons } from './icon';

/** Pastille d'icône posée sur la couleur du dossier (lisible en clair comme en sombre). */
export function FolderBadge({ color, size = 28 }: { color: string; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 4,
        backgroundColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name="folder-outline" size={size * 0.55} color={onFolderColor(color)} />
    </View>
  );
}

export function FolderCard({ folder, onPress }: { folder: Folder; onPress?: () => void }) {
  const styles = useStyles();
  const t = useT();
  const count = t.folderCount(folder.conversationCount);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${folder.name}, ${count}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      testID={`folder-card-${folder.id}`}
    >
      <FolderBadge color={folder.color} />
      <Text style={styles.name} numberOfLines={1}>
        {folder.name}
      </Text>
      <Text style={styles.count}>{count}</Text>
    </Pressable>
  );
}

/** Étiquette de dossier affichée sur une conversation. */
export function FolderTag({ folder }: { folder: Folder }) {
  const styles = useStyles();
  return (
    <View style={styles.tag}>
      <View style={[styles.tagDot, { backgroundColor: folder.color }]} />
      <Text style={styles.tagText} numberOfLines={1}>
        {folder.name}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  card: {
    width: 128,
    minHeight: 84,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
  },
  pressed: { backgroundColor: c.background },
  name: { fontSize: 13, fontWeight: '700', color: c.text },
  count: { fontSize: 11, color: c.textMuted },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: c.tagBg,
  },
  tagDot: { width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: c.border },
  tagText: { fontSize: 11, fontWeight: '700', color: c.brand, flexShrink: 1 },
}));
