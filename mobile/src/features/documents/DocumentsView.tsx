import React, { useCallback } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DocumentRow } from '../../components/ui/DocumentRow';
import { OfflineBanner } from '../../components/ui/OfflineBanner';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { SearchField } from '../../components/ui/SearchField';
import { useT } from '../../i18n';
import { makeStyles, useTheme } from '../../theme/theme';
import type { CachedDocument } from '../../types/documents';
import { formatSize } from '../../utils/format-size';

export interface DocumentsViewProps {
  documents: CachedDocument[];
  loading: boolean;
  online: boolean;
  message: string | null;
  storageBytes: number;
  progress: Record<string, number>;
  search: string;
  onSearchChange: (text: string) => void;
  onDownload: (doc: CachedDocument) => void;
  onRemove: (doc: CachedDocument) => void;
  onOpen: (doc: CachedDocument) => void;
  onBack?: () => void;
}

const keyExtractor = (doc: CachedDocument) => doc.id;

/** Documents autorisés : liste virtualisée (FlatList) pour rester fluide avec beaucoup de documents. */
export function DocumentsView({
  documents,
  loading,
  online,
  message,
  storageBytes,
  progress,
  search,
  onSearchChange,
  onDownload,
  onRemove,
  onOpen,
  onBack,
}: DocumentsViewProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const storage = formatSize(storageBytes, { bytes: t.sizeBytes, kilobytes: t.sizeKilobytes, megabytes: t.sizeMegabytes });

  const renderItem = useCallback(
    ({ item }: { item: CachedDocument }) => (
      <DocumentRow document={item} progress={progress[item.id]} onDownload={onDownload} onRemove={onRemove} onOpen={onOpen} />
    ),
    [progress, onDownload, onRemove, onOpen],
  );

  const header = (
    <View style={styles.header}>
      <SearchField value={search} onChangeText={onSearchChange} placeholder={t.documentsSearch} />
      <Text style={styles.storage} accessibilityLabel={`${t.documentsStorage} : ${storage}`}>
        {t.documentsStorage} : {storage}
      </Text>
      {message ? (
        <Text style={styles.message} accessibilityRole="alert">
          {message}
        </Text>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.documentsTitle} onBack={onBack} />
      {!online ? <OfflineBanner /> : null}
      <FlatList
        data={documents}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        extraData={progress}
        ListHeaderComponent={header}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.brand} style={styles.loader} />
          ) : (
            <Text style={styles.empty}>{search.trim() ? t.documentsNoResult : t.documentsEmpty}</Text>
          )
        }
        ItemSeparatorComponent={Separator}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={7}
        removeClippedSubviews
      />
    </SafeAreaView>
  );
}

function Separator() {
  return <View style={{ height: 8 }} />;
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  content: { padding: 14, paddingBottom: 32 },
  header: { gap: 10, marginBottom: 12 },
  storage: { fontSize: 12, color: c.textMuted },
  message: { fontSize: 13, color: c.dangerText, textAlign: 'center' },
  loader: { marginTop: 24 },
  empty: { fontSize: 13, color: c.textMuted, textAlign: 'center', marginTop: 24 },
}));
