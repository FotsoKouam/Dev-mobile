import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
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
import { useT } from '../../i18n';
import { palette } from '../../theme/campus';
import type { ChatMessage, Reference } from '../../types/chat';

/** Android (edge-to-edge depuis le SDK 54) ne redimensionne plus la fenêtre : « padding » sur les deux plateformes. */
export const CHAT_KEYBOARD_BEHAVIOR = 'padding' as const;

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
  onMenuPress,
  onAvatarPress,
}: ChatViewProps) {
  const t = useT();
  const [openRefs, setOpenRefs] = useState<Reference[] | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  // Le bandeau réapparaît à chaque nouvelle perte de connexion.
  useEffect(() => {
    if (online) setBannerDismissed(false);
  }, [online]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages.length, sending]);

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
      {!online && !bannerDismissed ? <OfflineBanner onDismiss={() => setBannerDismissed(true)} /> : null}

      <KeyboardAvoidingView style={styles.flex} behavior={CHAT_KEYBOARD_BEHAVIOR} testID="chat-keyboard-area">
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={palette.navy} />
          </View>
        ) : messages.length === 0 ? (
          <EmptyState icon="chatbox-ellipses-outline" title={t.chatEmptyTitle} body={t.chatEmptyBody} />
        ) : (
          <ScrollView ref={scrollRef} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
            {messages.map((m) => (
              <MessageBubble
                key={m.id}
                message={m}
                onOpenReferences={(msg) => setOpenRefs(msg.references)}
                onRetry={onRetry ? (msg) => onRetry(msg.id) : undefined}
              />
            ))}
            {sending ? (
              <View style={styles.typing} accessibilityLiveRegion="polite">
                <ActivityIndicator size="small" color={palette.navy} />
                <Text style={styles.typingText}>{t.chatSending}</Text>
              </View>
            ) : null}
          </ScrollView>
        )}

        {errorMessage ? (
          <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
            {errorMessage}
          </Text>
        ) : null}
        <ChatInput onSend={onSend} disabled={sending} />
      </KeyboardAvoidingView>

      <ReferencesSheet visible={openRefs !== null} references={openRefs ?? []} onClose={() => setOpenRefs(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 14, gap: 14 },
  typing: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typingText: { fontSize: 13, color: palette.textMuted },
  error: { marginHorizontal: 14, marginTop: 6, fontSize: 13, color: palette.danger, textAlign: 'center' },
});
