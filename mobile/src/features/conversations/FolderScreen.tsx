import React, { useState } from 'react';
import { ActivityIndicator, Pressable, FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ConversationRow } from '../../components/ui/ConversationRow';
import { FolderBadge } from '../../components/ui/FolderCard';
import { Ionicons } from '../../components/ui/icon';
import { OfflineBanner } from '../../components/ui/OfflineBanner';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useT } from '../../i18n';
import { routes } from '../../navigation/routes';
import { radius, TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import type { ConversationSummary } from '../../types/chat';
import { MoveConversationSheet } from './MoveConversationSheet';
import { useFolderConversations } from './use-folder-conversations';
import { useFolders } from './use-folders';
import { useDeleteConversation } from './use-delete-conversation';
import { useMoveConversation } from './use-move-conversation';

/**
 * Écran d'un dossier : son titre, ses conversations et le bouton « + »
 * qui ouvre une nouvelle conversation rangée dans ce dossier.
 */
export function FolderScreen({ folderId }: { folderId: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const router = useRouter();
  const { folder, conversations, loading, errorMessage, online } = useFolderConversations(folderId);
  const { folders } = useFolders();
  const { move, error: moveError } = useMoveConversation();
  const { remove, error: deleteError } = useDeleteConversation();
  const [menuFor, setMenuFor] = useState<ConversationSummary | null>(null);
  const error = moveError ?? deleteError ?? errorMessage;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={folder?.name ?? ''}
        onBack={() => router.back()}
        right={
          folder ? (
            <Pressable
              onPress={() => router.push(routes.newChatInFolder(folderId))}
              accessibilityRole="button"
              accessibilityLabel={t.folderNewConversation}
              style={styles.add}
              testID="folder-new-conversation"
            >
              <Ionicons name="add" size={26} color={colors.brand} />
            </Pressable>
          ) : null
        }
      />
      {!online ? <OfflineBanner /> : null}
      <FlatList
        data={conversations}
        keyExtractor={(c) => c.id}
        contentContainerStyle={styles.content}
        initialNumToRender={12}
        windowSize={7}
        renderItem={({ item: c }) => (
          <ConversationRow
            conversation={c}
            folder={folder ?? undefined}
            onPress={() => router.push(routes.chatConversation(c.id))}
            onMenuPress={() => setMenuFor(c)}
          />
        )}
        ListHeaderComponent={
          <View style={styles.header}>
            {folder ? (
              <View style={styles.summary}>
                <FolderBadge color={folder.color} size={36} />
                <View style={styles.flex}>
                  <Text style={styles.count}>{t.folderCount(folder.conversationCount)}</Text>
                  {folder.description ? <Text style={styles.description}>{folder.description}</Text> : null}
                </View>
              </View>
            ) : null}
            {loading ? <ActivityIndicator color={colors.brand} style={styles.loader} /> : null}
            {error ? (
              <Text style={styles.error} accessibilityRole="alert">
                {error}
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          folder && !loading && !errorMessage ? <Text style={styles.empty}>{t.folderEmpty}</Text> : undefined
        }
      />
      <MoveConversationSheet
        conversation={menuFor}
        folders={folders}
        onMove={(id, target) => void move(id, target)}
        onDelete={(id) => void remove(id)}
        onClose={() => setMenuFor(null)}
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  flex: { flex: 1 },
  add: { width: TOUCH_MIN, height: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 14, gap: 8, paddingBottom: 32 },
  header: { gap: 10 },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
  },
  count: { fontSize: 13, fontWeight: '700', color: c.text },
  description: { fontSize: 12, color: c.textMuted, marginTop: 2 },
  loader: { marginTop: 12 },
  error: { fontSize: 13, color: c.dangerText, textAlign: 'center', marginTop: 8 },
  empty: { fontSize: 13, color: c.textMuted, textAlign: 'center', marginTop: 16 },
}));
