import React, { useCallback } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../components/ui/icon';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useT } from '../../i18n';
import { radius, TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import type { DocumentPageText } from '../../types/document-pages';
import { toParagraphs } from '../../utils/document-paragraphs';

export interface DocumentReaderViewProps {
  name: string;
  version?: number;
  pages: DocumentPageText[];
  loading: boolean;
  message: string | null;
  onOpenOriginal?: () => void;
  onBack: () => void;
}

const keyExtractor = (page: DocumentPageText) => String(page.pageNumber);

const Page = React.memo(function Page({ page }: { page: DocumentPageText }) {
  const styles = useStyles();
  const t = useT();
  return (
    <View style={styles.page} testID={`document-page-${page.pageNumber}`}>
      <Text style={styles.pageTitle}>{t.referencePage(page.pageNumber)}</Text>
      {toParagraphs(page.text).map((paragraph, i) => (
        <Text key={i} style={styles.paragraph} selectable>
          {paragraph}
        </Text>
      ))}
    </View>
  );
});

export function DocumentReaderView({
  name,
  version,
  pages,
  loading,
  message,
  onOpenOriginal,
  onBack,
}: DocumentReaderViewProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const renderItem = useCallback(({ item }: { item: DocumentPageText }) => <Page page={item} />, []);

  const header = (
    <View style={styles.header}>
      <View style={styles.meta}>
        <Ionicons name="document-text-outline" size={18} color={colors.accentText} />
        <Text style={styles.metaText}>
          {[version ? `${t.documentsVersion} ${version}` : '', pages.length ? t.documentPageCount(pages.length) : '']
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </View>
      {onOpenOriginal ? (
        <Pressable onPress={onOpenOriginal} accessibilityRole="button" style={styles.original} testID="document-open-original">
          <Ionicons name="open-outline" size={18} color={colors.brand} />
          <Text style={styles.originalText}>{t.documentOpenOriginal}</Text>
        </Pressable>
      ) : null}
      {message ? (
        <Text style={styles.message} accessibilityRole="alert">
          {message}
        </Text>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={name} onBack={onBack} />
      <FlatList
        data={pages}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.brand} style={styles.loader} />
          ) : (
            <Text style={styles.empty}>{t.documentNoText}</Text>
          )
        }
        contentContainerStyle={styles.content}
        initialNumToRender={3}
        maxToRenderPerBatch={4}
        windowSize={7}
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  content: { padding: 16, gap: 14, paddingBottom: 80 },
  header: { gap: 12 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaText: { fontSize: 13, color: c.textMuted, flexShrink: 1 },
  original: {
    minHeight: TOUCH_MIN,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.sm,
    backgroundColor: c.surface,
  },
  originalText: { fontSize: 14, fontWeight: '600', color: c.brand },
  message: { fontSize: 13, color: c.dangerText, textAlign: 'center' },
  page: { gap: 10 },
  pageTitle: { fontSize: 12, fontWeight: '700', color: c.accentText, marginTop: 8 },
  paragraph: { fontSize: 16, lineHeight: 24, color: c.text },
  loader: { marginTop: 24 },
  empty: { fontSize: 14, color: c.textMuted },
}));
