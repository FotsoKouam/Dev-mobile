import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useT } from '../../i18n';
import { radius } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import type { ChatMessage } from '../../types/chat';
import { formatTime } from '../../utils/format';
import { Ionicons } from './icon';
import { ReferencesSummary } from './ReferencesSummary';

interface Props {
  message: ChatMessage;
  onOpenReferences: (message: ChatMessage) => void;
  /** Renvoi d'une question « Non envoyé ». */
  onRetry?: (message: ChatMessage) => void;
}

export function MessageBubble({ message, onOpenReferences, onRetry }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const t = useT();
  if (message.role === 'user') {
    const failed = message.status === 'failed';
    const waiting = message.status === 'pending' || failed;
    const statusLabel =
      message.status === 'pending' ? t.chatPending : failed ? `${t.chatFailed} · ${t.chatRetry}` : null;
    const bubble = (
      <View style={[styles.userBubble, waiting && styles.userBubbleWaiting]}>
        <Text style={styles.userText}>{message.content}</Text>
        {statusLabel ? <Text style={styles.userStatus}>{statusLabel}</Text> : null}
      </View>
    );
    return (
      <View style={styles.userWrap}>
        {failed && onRetry ? (
          <Pressable
            onPress={() => onRetry(message)}
            accessibilityRole="button"
            accessibilityLabel={`${t.chatFailed}. ${t.chatRetry}`}
            style={styles.retry}
            testID="message-retry"
          >
            {bubble}
          </Pressable>
        ) : (
          bubble
        )}
        {message.status === 'sent' ? <Text style={styles.time}>{formatTime(message.createdAt)}</Text> : null}
      </View>
    );
  }
  return (
    <View style={styles.assistantCard}>
      <View style={styles.assistantRow}>
        <Ionicons name="sparkles-outline" size={16} color={colors.brand} />
        <Text style={styles.assistantText}>{message.content}</Text>
      </View>
      <ReferencesSummary references={message.references} onOpen={() => onOpenReferences(message)} />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  userWrap: { alignItems: 'flex-end', gap: 4 },
  retry: { width: '100%', alignItems: 'flex-end', minHeight: 44 },
  userBubble: {
    maxWidth: '82%',
    backgroundColor: c.navy,
    borderRadius: radius.md,
    borderBottomRightRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userBubbleWaiting: { backgroundColor: c.navyMid },
  userText: { color: c.onNavy, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  userStatus: { color: c.onNavyMuted, fontSize: 11, marginTop: 4 },
  time: { alignSelf: 'flex-start', fontSize: 11, color: c.textMuted },
  assistantCard: {
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    padding: 12,
  },
  assistantRow: { flexDirection: 'row', gap: 8 },
  assistantText: { flex: 1, fontSize: 14, color: c.text, lineHeight: 21 },
}));
