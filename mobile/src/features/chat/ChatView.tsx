import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../../components/ui/AppHeader';
import { ChatInput } from '../../components/ui/ChatInput';
import { EmptyState } from '../../components/ui/EmptyState';
import { MessageBubble } from '../../components/ui/MessageBubble';
import { OfflineBanner } from '../../components/ui/OfflineBanner';
import { ReferencesSheet } from '../../components/ui/ReferencesSheet';
import { ReportReasonSheet } from '../../components/ui/ReportReasonSheet';
import type { ReportReason } from '../../offline/answers';
import { useT } from '../../i18n';
import { makeStyles, useTheme } from '../../theme/theme';
import type { ChatMessage, Reference } from '../../types/chat';

/** Android (edge-to-edge depuis le SDK 54) ne redimensionne plus la fenêtre : « padding » sur les deux plateformes. */
export const CHAT_KEYBOARD_BEHAVIOR = 'padding' as const;

const Separator = () => <View style={{ height: 14 }} />;

export interface ChatViewProps {
  title: string;
  online: boolean;
  userName: string;
  messages: ChatMessage[];
  loading?: boolean;
  sending?: boolean;
  errorMessage?: string | null;
  onSend: (question: string) => void;
  onRetry?: (messageId: string) => void;
  /** Réponses enregistrées / signalées, et leurs actions (boutons masqués si absentes). */
  savedIds?: ReadonlySet<string>;
  reportedIds?: ReadonlySet<string>;
  onToggleSave?: (messageId: string) => void;
  onReport?: (messageId: string, reason: ReportReason) => void;
  /** Annule un signalement déjà fait (second appui sur le drapeau). */
  onCancelReport?: (messageId: string) => void;
  /** Ouvre un passage cité dans son document. */
  onOpenReference?: (reference: Reference) => void;
  /** Raccourci « Ajouter la conversation à un dossier » (absent : non affiché). */
  onAddToFolder?: () => void;
  /** Message d'état venant de l'extérieur (ex. conversation rangée). */
  statusNotice?: string | null;
  onMenuPress: () => void;
  onAvatarPress: () => void;
}

export function ChatView({
  title,
  online,
  userName,
  messages,
  loading,
  sending,
  errorMessage,
  onSend,
  onRetry,
  savedIds,
  reportedIds,
  onToggleSave,
  onOpenReference,
  onAddToFolder,
  statusNotice,
  onReport,
  onCancelReport,
  onMenuPress,
  onAvatarPress,
}: ChatViewProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  const [openRefs, setOpenRefs] = useState<Reference[] | null>(null);
  const [reportFor, setReportFor] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const scrollRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages.length, sending]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Clavier ouvert : la liste se réduit, on garde le dernier message visible au-dessus du champ.
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => scrollRef.current?.scrollToEnd({ animated: true }));
    return () => sub.remove();
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <AppHeader
        title={title}
        online={online}
        userName={userName}
        onMenuPress={onMenuPress}
        onAvatarPress={onAvatarPress}
      />
      {/* Hors ligne : bandeau toujours visible (contenu synchronisé consultable, questions mises en file). */}
      {!online ? <OfflineBanner /> : null}

      <KeyboardAvoidingView style={styles.flex} behavior={CHAT_KEYBOARD_BEHAVIOR} testID="chat-keyboard-area">
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brand} />
          </View>
        ) : messages.length === 0 ? (
          <EmptyState icon="chatbox-ellipses-outline" title={t.chatEmptyTitle} body={t.chatEmptyBody} />
        ) : (
          <FlatList
            ref={scrollRef}
            data={messages}
            keyExtractor={(m) => m.id}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={15}
            windowSize={9}
            renderItem={({ item: m }) => (
              <MessageBubble
                message={m}
                onOpenReferences={(msg) => setOpenRefs(msg.references)}
                onOpenReference={onOpenReference}
                onRetry={onRetry ? (msg) => onRetry(msg.id) : undefined}
                saved={savedIds?.has(m.id)}
                reported={reportedIds?.has(m.id)}
                onToggleSave={onToggleSave ? (msg) => onToggleSave(msg.id) : undefined}
                onReport={
                  onReport
                    ? (msg) => {
                        if (reportedIds?.has(msg.id) && onCancelReport) {
                          onCancelReport(msg.id);
                          setNotice(t.reportCancelled);
                        } else setReportFor(msg.id);
                      }
                    : undefined
                }
              />
            )}
            ItemSeparatorComponent={Separator}
            ListFooterComponent={
              sending ? (
                <View style={styles.typing} accessibilityLiveRegion="polite">
                  <ActivityIndicator size="small" color={colors.brand} />
                  <Text style={styles.typingText}>{t.chatSending}</Text>
                </View>
              ) : undefined
            }
          />
        )}

        {errorMessage ? (
          <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
            {errorMessage}
          </Text>
        ) : null}
        {onAddToFolder ? (
          <Pressable
            onPress={onAddToFolder}
            accessibilityRole="button"
            accessibilityLabel={t.addToFolder}
            style={styles.shortcut}
            testID="add-to-folder"
          >
            <Text style={styles.shortcutText}>{t.addToFolder}</Text>
          </Pressable>
        ) : null}
        <ChatInput onSend={onSend} disabled={sending} />
      </KeyboardAvoidingView>

      {statusNotice ?? notice ? (
        <Text style={styles.notice} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {statusNotice ?? notice}
        </Text>
      ) : null}
      <ReportReasonSheet
        visible={reportFor !== null}
        onSelect={(reason) => {
          if (reportFor && onReport) {
            onReport(reportFor, reason);
            setNotice(t.reportQueued);
          }
          setReportFor(null);
        }}
        onClose={() => setReportFor(null)}
      />
      <ReferencesSheet
        visible={openRefs !== null}
        references={openRefs ?? []}
        onClose={() => setOpenRefs(null)}
        onOpen={
          onOpenReference
            ? (ref) => {
                setOpenRefs(null);
                onOpenReference(ref);
              }
            : undefined
        }
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  shortcut: { paddingHorizontal: 16, minHeight: 36, justifyContent: 'center' },
  shortcutText: { fontSize: 12, color: c.brand },
  notice: { fontSize: 12, color: c.textMuted, textAlign: 'center', paddingVertical: 6 },
  list: { padding: 14 },
  typing: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typingText: { fontSize: 13, color: c.textMuted },
  error: { marginHorizontal: 14, marginTop: 6, fontSize: 13, color: c.dangerText, textAlign: 'center' },
}));
