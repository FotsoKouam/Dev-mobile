import React from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '../../components/ui/icon';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { useT } from '../../i18n';
import type { SavedAnswer } from '../../offline/answers';
import { radius, TOUCH_MIN } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';

export interface SavedAnswersViewProps {
  answers: SavedAnswer[];
  loading: boolean;
  onOpen: (answer: SavedAnswer) => void;
  onRemove: (answer: SavedAnswer) => void;
  onBack?: () => void;
}

/** Réponses gardées par l'étudiant, lisibles hors ligne ; un appui ouvre la conversation d'origine. */
export function SavedAnswersView({ answers, loading, onOpen, onRemove, onBack }: SavedAnswersViewProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={t.savedAnswersTitle} onBack={onBack} />
      <FlatList
        data={answers}
        keyExtractor={(a) => a.messageId}
        contentContainerStyle={styles.content}
        initialNumToRender={10}
        windowSize={7}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Pressable
              onPress={() => onOpen(item)}
              accessibilityRole="button"
              accessibilityLabel={t.savedAnswerOpen(item.conversationTitle)}
              style={styles.body}
              testID={`saved-open-${item.messageId}`}
            >
              <Text style={styles.title} numberOfLines={1}>
                {item.conversationTitle}
              </Text>
              <Text style={styles.content_text} numberOfLines={4}>
                {item.content}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => onRemove(item)}
              accessibilityRole="button"
              accessibilityLabel={t.answerUnsave}
              style={styles.remove}
              testID={`saved-remove-${item.messageId}`}
            >
              <Ionicons name="bookmark" size={20} color={colors.brand} />
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.brand} style={styles.loader} />
          ) : (
            <Text style={styles.empty}>{t.savedAnswersEmpty}</Text>
          )
        }
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  content: { padding: 14, gap: 10, paddingBottom: 32 },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
  },
  body: { flex: 1, padding: 14, gap: 6, minHeight: TOUCH_MIN },
  title: { fontSize: 13, fontWeight: '700', color: c.brand },
  content_text: { fontSize: 14, color: c.textBody, lineHeight: 20 },
  remove: { width: TOUCH_MIN, height: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' },
  loader: { marginTop: 24 },
  empty: { fontSize: 14, color: c.textMuted, textAlign: 'center', marginTop: 32, paddingHorizontal: 24 },
}));
