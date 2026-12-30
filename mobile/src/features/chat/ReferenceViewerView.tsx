import React, { useCallback, useMemo, useRef } from 'react';
import { ScrollView, Text, View, type LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../components/ui/icon';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useT } from '../../i18n';
import { radius } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';

/** Surlignage du passage cité : doré clair de la charte, texte bleu foncé dessus (thèmes clair et sombre). */
export const HIGHLIGHT_BACKGROUND = '#FBE3AE';
export const HIGHLIGHT_TEXT = '#13263F';

export interface ReferenceViewerViewProps {
  documentName: string;
  location?: string;
  page?: number;
  /** Texte du passage cité : surligné dans le document. */
  excerpt?: string;
  /** Texte complet du document, quand l'application peut le lire. */
  text?: string | null;
  onBack: () => void;
}

interface DocPage {
  page: number | null;
  paragraphs: string[];
}

/** Ligne qui sépare les pages dans un document texte : « --- Page 3 --- ». */
const PAGE_MARKER = /^--- Page (\d+) ---$/;

const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Découpe le texte en pages (repères « --- Page N --- ») puis en paragraphes. */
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

/** Coupe un paragraphe autour du passage cité, ou renvoie null s'il ne le contient pas. */
export function splitAroundExcerpt(paragraph: string, excerpt: string): [string, string, string] | null {
  const i = paragraph.indexOf(excerpt);
  if (i >= 0) return [paragraph.slice(0, i), excerpt, paragraph.slice(i + excerpt.length)];
  return normalize(paragraph).includes(normalize(excerpt)) ? ['', paragraph, ''] : null;
}

/** Document d'origine d'une réponse : on arrive sur le passage cité, surligné en jaune. */
export function ReferenceViewerView({ documentName, location, page, excerpt, text, onBack }: ReferenceViewerViewProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const meta = [location, page != null ? t.referencePage(page) : undefined].filter(Boolean).join(' · ');
  const pages = useMemo(() => (text ? parseDocument(text) : []), [text]);

  // Défilement jusqu'au passage : il faut connaître la position de la page puis celle du paragraphe.
  const scrollRef = useRef<{ scrollTo: (o: { y: number; animated?: boolean }) => void } | null>(null);
  const pageY = useRef<number | null>(null);
  const paragraphY = useRef<number | null>(null);
  const scrollToHighlight = useCallback(() => {
    if (pageY.current === null || paragraphY.current === null) return;
    scrollRef.current?.scrollTo({ y: Math.max(0, pageY.current + paragraphY.current - 24), animated: true });
  }, []);
  const onHighlightPageLayout = useCallback(
    (e: LayoutChangeEvent) => {
      pageY.current = e.nativeEvent.layout.y;
      scrollToHighlight();
    },
    [scrollToHighlight],
  );
  const onHighlightLayout = useCallback(
    (e: LayoutChangeEvent) => {
      paragraphY.current = e.nativeEvent.layout.y;
      scrollToHighlight();
    },
    [scrollToHighlight],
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
            const hasHighlight = !!excerpt && p.paragraphs.some((para) => splitAroundExcerpt(para, excerpt));
            return (
              <View key={pi} style={styles.page} onLayout={hasHighlight && !highlightPlaced ? onHighlightPageLayout : undefined}>
                {p.page !== null ? <Text style={styles.pageTitle}>{t.referencePage(p.page)}</Text> : null}
                {p.paragraphs.map((para, i) => {
                  const parts = excerpt && !highlightPlaced ? splitAroundExcerpt(para, excerpt) : null;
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
          <Text style={[styles.paragraph, styles.highlight, styles.block]} testID="reference-highlight" accessibilityLabel={t.referenceCitedPassage}>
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
