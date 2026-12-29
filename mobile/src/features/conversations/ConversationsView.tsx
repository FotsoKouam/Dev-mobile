import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/ui/Buttons';
import { ConversationRow } from '../../components/ui/ConversationRow';
import { FolderCard } from '../../components/ui/FolderCard';
import { OfflineBanner } from '../../components/ui/OfflineBanner';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { SearchField } from '../../components/ui/SearchField';
import { useT } from '../../i18n';
import { makeStyles, useTheme } from '../../theme/theme';
import type { ConversationSummary, Folder } from '../../types/chat';
import { groupConversations } from './group';
import { MoveConversationSheet } from './MoveConversationSheet';

export interface ConversationsViewProps {
  conversations: ConversationSummary[];
  folders: Folder[];
  online: boolean;
  loading?: boolean;
  errorMessage?: string | null;
  /** Erreur d'une action (déplacement…), affichée au-dessus de la liste. */
  actionError?: string | null;
  onBack?: () => void;
  onOpenConversation: (id: string) => void;
  onNewConversation: () => void;
  onCreateFolder: () => void;
  onOpenFolder?: (id: string) => void;
  onMoveConversation?: (conversationId: string, folderId: string | null) => void;
  onDeleteConversation?: (conversationId: string) => void;
}

type Row =
  | { kind: 'title'; key: string; title: string }
  | { kind: 'conversation'; key: string; conversation: ConversationSummary };

export function ConversationsView({
  conversations,
  folders,
  online,
  loading,
  errorMessage,
  actionError,
  onBack,
  onOpenConversation,
  onNewConversation,
  onCreateFolder,
  onOpenFolder,
  onMoveConversation,
  onDeleteConversation,
}: ConversationsViewProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const [query, setQuery] = useState('');
  const [menuFor, setMenuFor] = useState<ConversationSummary | null>(null);
  const folderById = useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders]);
  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('fr');
    return q ? conversations.filter((c) => c.title.toLocaleLowerCase('fr').includes(q)) : conversations;
  }, [conversations, query]);
  const groups = groupConversations(filtered);

  // Liste à plat (titres de sections + conversations) : FlatList ne crée que les lignes visibles.
  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    const add = (title: string, items: ConversationSummary[]) => {
      if (items.length === 0) return;
      out.push({ kind: 'title', key: `title-${title}`, title });
      for (const c of items) out.push({ kind: 'conversation', key: c.id, conversation: c });
    };
    add(t.recentSection, groups.recent);
    add(t.lastWeekSection, groups.lastWeek);
    add(t.olderSection, groups.older);
    return out;
  }, [groups.recent, groups.lastWeek, groups.older, t]);

  const error = actionError ?? errorMessage;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.conversationsTitle} onBack={onBack} />
      {!online ? <OfflineBanner /> : null}
      <FlatList
        data={rows}
        keyExtractor={(r) => r.key}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={12}
        windowSize={7}
        renderItem={({ item }) =>
          item.kind === 'title' ? (
            <Text style={styles.sectionTitle} accessibilityRole="header">
              {item.title}
            </Text>
          ) : (
            <ConversationRow
              conversation={item.conversation}
              folder={item.conversation.folderId ? folderById.get(item.conversation.folderId) : undefined}
              onPress={() => onOpenConversation(item.conversation.id)}
              onMenuPress={onMoveConversation ? () => setMenuFor(item.conversation) : undefined}
            />
          )
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <SearchField value={query} onChangeText={setQuery} placeholder={t.conversationsSearch} />
            <Button label={t.newConversation} icon="chatbox-ellipses-outline" onPress={onNewConversation} />
            <Button label={t.createFolder} icon="folder-open-outline" variant="secondary" onPress={onCreateFolder} />
            {folders.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle} accessibilityRole="header">
                  {t.foldersSection}
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.folders}>
                  {folders.map((f) => (
                    <FolderCard key={f.id} folder={f} onPress={onOpenFolder ? () => onOpenFolder(f.id) : undefined} />
                  ))}
                </ScrollView>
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
          !loading && !errorMessage ? (
            <Text style={styles.empty}>{query.trim() ? t.conversationsNoResult : t.conversationsEmpty}</Text>
          ) : undefined
        }
      />
      {onMoveConversation ? (
        <MoveConversationSheet
          conversation={menuFor}
          folders={folders}
          onMove={onMoveConversation}
          onDelete={onDeleteConversation}
          onClose={() => setMenuFor(null)}
        />
      ) : null}
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  content: { padding: 14, gap: 8, paddingBottom: 32 },
  header: { gap: 10 },
  section: { gap: 8, marginTop: 6 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: c.textMuted },
  folders: { gap: 8 },
  loader: { marginTop: 12 },
  error: { fontSize: 13, color: c.dangerText, textAlign: 'center', marginTop: 8 },
  empty: { fontSize: 13, color: c.textMuted, textAlign: 'center', marginTop: 16 },
}));
