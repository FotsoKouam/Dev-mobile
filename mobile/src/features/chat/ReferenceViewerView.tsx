import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../components/ui/icon';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useT } from '../../i18n';
import { radius } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';

export interface ReferenceViewerViewProps {
  documentName: string;
  location?: string;
  page?: number;
  /** Texte du passage cité : affiché surligné en jaune. */
  excerpt?: string;
  onBack: () => void;
}

/** Document d'origine d'une réponse : le passage où se trouve la réponse est surligné en jaune. */
export function ReferenceViewerView({ documentName, location, page, excerpt, onBack }: ReferenceViewerViewProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const meta = [location, page != null ? t.referencePage(page) : undefined].filter(Boolean).join(' · ');
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={documentName} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.meta}>
          <Ionicons name="document-text-outline" size={18} color={colors.accentText} />
          <Text style={styles.metaText}>{meta || t.referenceCitedPassage}</Text>
        </View>
        {excerpt ? (
          <Text style={styles.highlight} testID="reference-highlight" accessibilityLabel={t.referenceCitedPassage}>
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
  content: { padding: 16, gap: 14 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaText: { fontSize: 13, color: c.textMuted, flexShrink: 1 },
  // Surlignage jaune : texte foncé en thème clair comme en thème sombre.
  highlight: {
    backgroundColor: '#FFF176',
    color: '#1F1F1F',
    fontSize: 16,
    lineHeight: 24,
    padding: 12,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  empty: { fontSize: 14, color: c.textMuted },
}));
