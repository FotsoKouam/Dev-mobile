import React, { useCallback, useMemo, useRef } from 'react';
import { ScrollView, Text, View, type LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../components/ui/icon';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useT } from '../../i18n';
import { radius } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';

export const HIGHLIGHT_BACKGROUND = '#FBE3AE';
export const HIGHLIGHT_TEXT = '#13263F';

export interface ReferenceViewerViewProps {
  documentName: string;
  location?: string;
  page?: number;
  excerpt?: string;
  text?: string | null;
  onBack: () => void;
}

interface DocPage {
  page: number | null;
  paragraphs: string[];
}

const PAGE_MARKER = /^--- Page (\d+) ---$/;

const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();

export function parseDocument(text: string): DocPage[] {
  const pages: DocPage[] = [{ page: null, paragraphs: [] }];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) pages[pages.length - 1].paragraphs.push(paragraph.join(' '));
    paragraph = [];
  };
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    const marker = PAGE_MARKER.exec(line);
    if (marker) {
      flush();
      pages.push({ page: Number(marker[1]), paragraphs: [] });
    } else if (line === '') flush();
    else paragraph.push(line);
  }
  flush();
  return pages.filter((p) => p.paragraphs.length > 0);
}

export function splitAroundExcerpt(paragraph: string, excerpt: string): [string, string, string] | null {
  const i = paragraph.indexOf(excerpt);
  if (i >= 0) return [paragraph.slice(0, i), excerpt, paragraph.slice(i + excerpt.length)];
  const source = normalize(paragraph);
  const passage = normalize(excerpt);
  const j = passage ? source.indexOf(passage) : -1;
  return j >= 0 ? [source.slice(0, j), passage, source.slice(j + passage.length)] : null;
}

export function ReferenceViewerView({
  documentName,
  location,
  page,
  excerpt,
  text,
  onBack,
}: ReferenceViewerViewProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const meta = [location, page != null ? t.referencePage(page) : undefined].filter(Boolean).join(' · ');
  const pages = useMemo(() => (text ? parseDocument(text) : []), [text]);

  const targetPageIndex = useMemo(() => {
    if (page != null) {
      const exactIdx = pages.findIndex((p) => p.page === page);
      if (exactIdx >= 0) return exactIdx;
    }
    if (excerpt) {
      const excerptIdx = pages.findIndex((p) => p.paragraphs.some((para) => splitAroundExcerpt(para, excerpt)));
      if (excerptIdx >= 0) return excerptIdx;
    }
    return -1;
  }, [pages, page, excerpt]);

  const scrollRef = useRef<{ scrollTo: (o: { y: number; animated?: boolean }) => void } | null>(null);
  const pageY = useRef<number | null>(null);
  const paragraphY = useRef<number | null>(null);
  const hasScrolledToHighlight = useRef(false);

  const scrollToTarget = useCallback(() => {
    if (pageY.current === null) return;
    if (paragraphY.current !== null) {
      hasScrolledToHighlight.current = true;
      scrollRef.current?.scrollTo({ y: Math.max(0, pageY.current + paragraphY.current - 24), animated: true });
    } else if (!hasScrolledToHighlight.current) {
      scrollRef.current?.scrollTo({ y: Math.max(0, pageY.current - 16), animated: true });
    }
  }, []);

  const onTargetPageLayout = useCallback(
    (e: LayoutChangeEvent) => {
      pageY.current = e.nativeEvent.layout.y;
      scrollToTarget();
    },
    [scrollToTarget],
  );

  const onHighlightLayout = useCallback(
    (e: LayoutChangeEvent) => {
      paragraphY.current = e.nativeEvent.layout.y;
      scrollToTarget();
    },
    [scrollToTarget],
  );

  let highlightPlaced = false;
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={documentName} onBack={onBack} />
      <ScrollView
        ref={(r) => {
          scrollRef.current = r;
        }}
        contentContainerStyle={styles.content}>
        <View style={styles.meta}>
          <Ionicons name="document-text-outline" size={18} color={colors.accentText} />
          <Text style={styles.metaText}>{meta || t.referenceCitedPassage}</Text>
        </View>

        {pages.length > 0 ? (
          pages.map((p, pi) => {
            const isTargetPage = pi === targetPageIndex;
            const allowHighlightHere =
              Boolean(excerpt) && !highlightPlaced && (targetPageIndex === -1 || isTargetPage);

            return (
              <View
                key={pi}
                style={styles.page}
                onLayout={isTargetPage ? onTargetPageLayout : undefined}
                testID={isTargetPage ? 'reference-target-page' : undefined}>
                {p.page !== null ? (
                  <Text style={styles.pageTitle}>{t.referencePage(p.page)}</Text>
                ) : null}
                {p.paragraphs.map((para, i) => {
                  const parts = allowHighlightHere && !highlightPlaced ? splitAroundExcerpt(para, excerpt!) : null;
                  if (!parts) {
                    return (
                      <Text key={i} style={p.page === null ? styles.docTitle : styles.paragraph}>
                        {para}
                      </Text>
                    );
                  }
                  highlightPlaced = true;
                  return (
                    <View key={i} onLayout={onHighlightLayout} testID="reference-highlight-block">
                      <Text style={styles.paragraph}>
                        {parts[0]}
                        <Text style={styles.highlight} testID="reference-highlight">
                          {parts[1]}
                        </Text>
                        {parts[2]}
                      </Text>
                    </View>
                  );
                })}
              </View>
            );
          })
        ) : excerpt ? (
          <Text
            style={[styles.paragraph, styles.highlight, styles.block]}
            testID="reference-highlight"
            accessibilityLabel={t.referenceCitedPassage}>
            {excerpt}
          </Text>
        ) : (
          <Text style={styles.empty}>{t.referenceNoExcerpt}</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  content: { padding: 16, gap: 14, paddingBottom: 80 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaText: { fontSize: 13, color: c.textMuted, flexShrink: 1 },
  page: { gap: 10 },
  pageTitle: { fontSize: 12, fontWeight: '700', color: c.accentText, marginTop: 8 },
  docTitle: { fontSize: 18, fontWeight: '700', color: c.brand },
  paragraph: { fontSize: 16, lineHeight: 24, color: c.text },
  highlight: { backgroundColor: HIGHLIGHT_BACKGROUND, color: HIGHLIGHT_TEXT },
  block: { padding: 12, borderRadius: radius.sm, overflow: 'hidden' },
  empty: { fontSize: 14, color: c.textMuted },
}));
