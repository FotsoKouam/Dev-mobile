import React, { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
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
}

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

  const section = (title: string, items: ConversationSummary[]) =>
    items.length === 0 ? null : (
      <View style={styles.section} key={title}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {title}
        </Text>
        {items.map((c) => (
          <ConversationRow
            key={c.id}
            conversation={c}
            folder={c.folderId ? folderById.get(c.folderId) : undefined}
            onPress={() => onOpenConversation(c.id)}
            onMenuPress={onMoveConversation ? () => setMenuFor(c) : undefined}
          />
        ))}
      </View>
    );

  const error = actionError ?? errorMessage;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.conversationsTitle} onBack={onBack} />
      {!online ? <OfflineBanner /> : null}
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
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

        {section(t.recentSection, groups.recent)}
        {section(t.lastWeekSection, groups.lastWeek)}
        {section(t.olderSection, groups.older)}

        {!loading && !errorMessage && filtered.length === 0 ? (
          <Text style={styles.empty}>{query.trim() ? t.conversationsNoResult : t.conversationsEmpty}</Text>
        ) : null}
      </ScrollView>
      {onMoveConversation ? (
        <MoveConversationSheet
          conversation={menuFor}
          folders={folders}
          onMove={onMoveConversation}
          onClose={() => setMenuFor(null)}
        />
      ) : null}
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  content: { padding: 14, gap: 10, paddingBottom: 32 },
  section: { gap: 8, marginTop: 6 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: c.textMuted },
  folders: { gap: 8 },
  loader: { marginTop: 12 },
  error: { fontSize: 13, color: c.danger, textAlign: 'center', marginTop: 8 },
  empty: { fontSize: 13, color: c.textMuted, textAlign: 'center', marginTop: 16 },
}));
