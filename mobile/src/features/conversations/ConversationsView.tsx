import React, { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/ui/Buttons';
import { ConversationRow } from '../../components/ui/ConversationRow';
import { FolderCard } from '../../components/ui/FolderCard';
import { OfflineBanner } from '../../components/ui/OfflineBanner';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { SearchField } from '../../components/ui/SearchField';
import { useT } from '../../i18n';
import { palette } from '../../theme/campus';
import type { ConversationSummary, Folder } from '../../types/chat';
import { groupConversations } from './group';

export interface ConversationsViewProps {
  conversations: ConversationSummary[];
  folders: Folder[];
  online: boolean;
  loading?: boolean;
  errorMessage?: string | null;
  onBack?: () => void;
  onOpenConversation: (id: string) => void;
  onNewConversation: () => void;
  onCreateFolder: () => void;
}

export function ConversationsView({
  conversations,
  folders,
  online,
  loading,
  errorMessage,
  onBack,
  onOpenConversation,
  onNewConversation,
  onCreateFolder,
}: ConversationsViewProps) {
  const t = useT();
  const [query, setQuery] = useState('');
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
          />
        ))}
      </View>
    );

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
                <FolderCard key={f.id} folder={f} />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {loading ? <ActivityIndicator color={palette.navy} style={styles.loader} /> : null}
        {errorMessage ? (
          <Text style={styles.error} accessibilityRole="alert">
            {errorMessage}
          </Text>
        ) : null}

        {section(t.recentSection, groups.recent)}
        {section(t.lastWeekSection, groups.lastWeek)}
        {section(t.olderSection, groups.older)}

        {!loading && !errorMessage && filtered.length === 0 ? (
          <Text style={styles.empty}>{query.trim() ? t.conversationsNoResult : t.conversationsEmpty}</Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  content: { padding: 14, gap: 10, paddingBottom: 32 },
  section: { gap: 8, marginTop: 6 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: palette.textMuted },
  folders: { gap: 8 },
  loader: { marginTop: 12 },
  error: { fontSize: 13, color: palette.danger, textAlign: 'center', marginTop: 8 },
  empty: { fontSize: 13, color: palette.textMuted, textAlign: 'center', marginTop: 16 },
});
