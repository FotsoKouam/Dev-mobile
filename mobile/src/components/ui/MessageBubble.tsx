import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fr } from '../../i18n/fr';
import { palette, radius } from '../../theme/campus';
import type { ChatMessage } from '../../types/chat';
import { formatTime } from '../../utils/format';
import { Ionicons } from './icon';
import { ReferencesSummary } from './ReferencesSummary';

interface Props {
  message: ChatMessage;
  onOpenReferences: (message: ChatMessage) => void;
}

const STATUS_LABEL: Partial<Record<ChatMessage['status'], string>> = {
  pending: fr.chatPending,
  failed: fr.chatFailed,
};

export function MessageBubble({ message, onOpenReferences }: Props) {
  if (message.role === 'user') {
    const statusLabel = STATUS_LABEL[message.status];
    const waiting = message.status === 'pending' || message.status === 'failed';
    return (
      <View style={styles.userWrap}>
        <View style={[styles.userBubble, waiting && styles.userBubbleWaiting]}>
          <Text style={styles.userText}>{message.content}</Text>
          {statusLabel ? <Text style={styles.userStatus}>{statusLabel}</Text> : null}
        </View>
        {message.status === 'sent' ? <Text style={styles.time}>{formatTime(message.createdAt)}</Text> : null}
      </View>
    );
  }
  return (
    <View style={styles.assistantCard}>
      <View style={styles.assistantRow}>
        <Ionicons name="sparkles-outline" size={16} color={palette.navy} />
        <Text style={styles.assistantText}>{message.content}</Text>
      </View>
      <ReferencesSummary references={message.references} onOpen={() => onOpenReferences(message)} />
    </View>
  );
}

const styles = StyleSheet.create({
  userWrap: { alignItems: 'flex-end', gap: 4 },
  userBubble: {
    maxWidth: '82%',
    backgroundColor: palette.navy,
    borderRadius: radius.md,
    borderBottomRightRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userBubbleWaiting: { backgroundColor: palette.navyMid },
  userText: { color: palette.onNavy, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  userStatus: { color: palette.onNavyMuted, fontSize: 11, marginTop: 4 },
  time: { alignSelf: 'flex-start', fontSize: 11, color: palette.textMuted },
  assistantCard: {
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 12,
  },
  assistantRow: { flexDirection: 'row', gap: 8 },
  assistantText: { flex: 1, fontSize: 14, color: palette.text, lineHeight: 21 },
});
