import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useT } from '../../i18n';
import { radius } from '../../theme/campus';
import { makeStyles, useTheme } from '../../theme/theme';
import type { ChatMessage, Reference } from '../../types/chat';
import { formatTime } from '../../utils/format';
import { DiamondIcon } from './DiamondIcon';
import { Ionicons } from './icon';
import { ReferencesSummary } from './ReferencesSummary';

interface Props {
  message: ChatMessage;
  onOpenReferences: (message: ChatMessage) => void;
  onOpenReference?: (reference: Reference) => void;
  onRetry?: (message: ChatMessage) => void;
  saved?: boolean;
  reported?: boolean;
  copied?: boolean;
  onToggleSave?: (message: ChatMessage) => void;
  onReport?: (message: ChatMessage) => void;
  onCopy?: (message: ChatMessage) => void;
  onShare?: (message: ChatMessage) => void;
}

export function MessageBubble({
  message,
  onOpenReferences,
  onOpenReference,
  onRetry,
  saved,
  reported,
  copied,
  onToggleSave,
  onReport,
  onCopy,
  onShare,
}: Props) {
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

  const hasActions = Boolean(onCopy || onShare || onToggleSave || onReport);

  return (
    <View style={styles.assistantCard}>
      <View style={styles.assistantRow}>
        <DiamondIcon />
        <Text style={styles.assistantText}>{message.content}</Text>
      </View>
      <ReferencesSummary
        references={message.references}
        onOpen={() => onOpenReferences(message)}
        onOpenReference={onOpenReference}
      />
      {message.status === 'sent' && hasActions ? (
        <View style={styles.actions}>
          {onCopy ? (
            <Pressable
              onPress={() => onCopy(message)}
              accessibilityRole="button"
              accessibilityLabel={copied ? t.answerCopied : t.answerCopy}
              accessibilityState={{ selected: !!copied }}
              style={styles.action}
              testID={`answer-copy-${message.id}`}
            >
              <Ionicons
                name={copied ? 'checkmark' : 'copy-outline'}
                size={20}
                color={copied ? colors.brand : colors.textMuted}
              />
            </Pressable>
          ) : null}
          {onShare ? (
            <Pressable
              onPress={() => onShare(message)}
              accessibilityRole="button"
              accessibilityLabel={t.answerShare}
              style={styles.action}
              testID={`answer-share-${message.id}`}
            >
              <Ionicons name="share-outline" size={20} color={colors.textMuted} />
            </Pressable>
          ) : null}
          {onToggleSave ? (
            <Pressable
              onPress={() => onToggleSave(message)}
              accessibilityRole="button"
              accessibilityLabel={saved ? t.answerUnsave : t.answerSave}
              accessibilityState={{ selected: !!saved }}
              style={styles.action}
              testID={`answer-save-${message.id}`}
            >
              <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={20} color={colors.brand} />
            </Pressable>
          ) : null}
          {onReport ? (
            <Pressable
              onPress={() => onReport(message)}
              accessibilityRole="button"
              accessibilityLabel={reported ? t.answerReportCancel : t.answerReport}
              accessibilityState={{ selected: !!reported }}
              style={styles.action}
              testID={`answer-report-${message.id}`}
            >
              <Ionicons name={reported ? 'flag' : 'flag-outline'} size={20} color={reported ? colors.danger : colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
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
  actions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 4 },
  action: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  assistantText: { flex: 1, fontSize: 14, color: c.text, lineHeight: 21 },
}));
