import React from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../components/ui/icon';
import { OfflineBanner } from '../../components/ui/OfflineBanner';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { SearchField } from '../../components/ui/SearchField';
import { useT } from '../../i18n';
import { radius } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import type { SearchPassage } from '../../types/documents';

export interface SearchViewProps {
  query: string;
  onQueryChange: (text: string) => void;
  onSubmit: () => void;
  results: SearchPassage[];
  searched: boolean;
  loading: boolean;
  online: boolean;
  errorMessage: string | null;
  onBack?: () => void;
  /** Ouvre le document au passage trouvé. */
  onOpenPassage?: (passage: SearchPassage) => void;
}

const keyExtractor = (p: SearchPassage) => p.chunkId;

/** Recherche directe dans les documents : passages classés, avec document et page. */
export function SearchView({
  query,
  onQueryChange,
  onSubmit,
  results,
  searched,
  loading,
  online,
  errorMessage,
  onBack,
  onOpenPassage,
}: SearchViewProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();

  const header = (
    <View style={styles.header}>
      <SearchField value={query} onChangeText={onQueryChange} placeholder={t.searchPlaceholder} onSubmit={onSubmit} />
      {!searched && !loading && !errorMessage ? <Text style={styles.hint}>{t.searchHint}</Text> : null}
      {!online ? <Text style={styles.hint}>{t.searchOfflineNotice}</Text> : null}
      {errorMessage ? (
        <Text style={styles.error} accessibilityRole="alert">
          {errorMessage}
        </Text>
      ) : null}
      {loading ? <ActivityIndicator color={colors.brand} /> : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.searchTitle} onBack={onBack} />
      {!online ? <OfflineBanner /> : null}
      <FlatList
        data={results}
        keyExtractor={keyExtractor}
        ListHeaderComponent={header}
        ListEmptyComponent={searched && !loading ? <Text style={styles.empty}>{t.searchNoResult}</Text> : undefined}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            disabled={!onOpenPassage}
            onPress={() => onOpenPassage?.(item)}
            accessibilityRole={onOpenPassage ? 'button' : undefined}
            accessibilityLabel={`${item.documentName}, ${t.searchPassageMeta(item.spaceName, item.page)}. ${item.content}`}
            testID={`search-result-${item.chunkId}`}
          >
            <View style={styles.nameRow}>
              <Text style={styles.name} numberOfLines={1}>
                {item.documentName}
              </Text>
              {onOpenPassage ? <Ionicons name="chevron-forward" size={16} color={colors.textMuted} /> : null}
            </View>
            {item.spaceName || item.page != null ? (
              <Text style={styles.meta}>{t.searchPassageMeta(item.spaceName, item.page)}</Text>
            ) : null}
            <Text style={styles.content} numberOfLines={6}>
              {item.content}
            </Text>
          </Pressable>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={10}
        windowSize={7}
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  list: { padding: 14, paddingBottom: 32 },
  header: { gap: 10, marginBottom: 12 },
  hint: { fontSize: 12, color: c.textMuted },
  error: { fontSize: 13, color: c.dangerText, textAlign: 'center' },
  empty: { fontSize: 13, color: c.textMuted, textAlign: 'center', marginTop: 24 },
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    padding: 12,
    gap: 4,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flex: 1, fontSize: 14, fontWeight: '700', color: c.text },
  meta: { fontSize: 12, color: c.textMuted },
  content: { fontSize: 13, color: c.textBody, lineHeight: 19, marginTop: 4 },
}));
