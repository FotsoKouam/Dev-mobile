import * as Clipboard from 'expo-clipboard';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Share } from 'react-native';
import { useIsOnline } from '../../hooks/use-network-status';
import { cancelReport, listReportedMessageIds, listSavedAnswerIds, queueReport, toggleSavedAnswer, type ReportReason } from '../../offline/answers';
import { currentDb } from '../../offline/db';
import { flushReports } from '../../offline/reports-sync';
import { cancelAnswerReport } from '../../services/reports';
import type { ChatMessage } from '../../types/chat';

export interface UseAnswerActionsResult {
  savedIds: ReadonlySet<string>;
  reportedIds: ReadonlySet<string>;
  copiedId: string | null;
  toggleSave: (messageId: string) => Promise<void>;
  report: (messageId: string, reason: ReportReason) => Promise<void>;
  unreport: (messageId: string) => Promise<void>;
  copyAnswer: (message: ChatMessage) => Promise<void>;
  shareAnswer: (message: ChatMessage) => Promise<void>;
}

export function useAnswerActions(): UseAnswerActionsResult {
  const online = useIsOnline();
  const [savedIds, setSavedIds] = useState<ReadonlySet<string>>(new Set());
  const [reportedIds, setReportedIds] = useState<ReadonlySet<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      const ctx = await currentDb();
      if (!ctx) return;
      const [saved, reported] = await Promise.all([listSavedAnswerIds(ctx.db), listReportedMessageIds(ctx.db)]);
      if (!active) return;
      setSavedIds(new Set(saved));
      setReportedIds(new Set(reported));
    })();
    return () => {
      active = false;
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const toggleSave = useCallback(async (messageId: string) => {
    const ctx = await currentDb();
    if (!ctx) return;
    const saved = await toggleSavedAnswer(ctx.db, messageId);
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (saved) next.add(messageId);
      else next.delete(messageId);
      return next;
    });
  }, []);

  const report = useCallback(
    async (messageId: string, reason: ReportReason) => {
      const ctx = await currentDb();
      if (!ctx) return;
      await queueReport(ctx.db, messageId, reason);
      setReportedIds((prev) => new Set(prev).add(messageId));
      if (online) {
        try {
          await flushReports(ctx.db);
        } catch {
        }
      }
    },
    [online],
  );

  const unreport = useCallback(async (messageId: string) => {
    const ctx = await currentDb();
    if (!ctx) return;
    const previous = await cancelReport(ctx.db, messageId);
    setReportedIds((prev) => {
      const next = new Set(prev);
      next.delete(messageId);
      return next;
    });
    if (previous === 'sent') {
      try {
        await cancelAnswerReport(messageId);
      } catch {
      }
    }
  }, []);

  const copyAnswer = useCallback(async (message: ChatMessage) => {
    const text = message.content.trim();
    if (!text) return;
    await Clipboard.setStringAsync(text);
    setCopiedId(message.id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  }, []);

  const shareAnswer = useCallback(async (message: ChatMessage) => {
    const text = message.content.trim();
    if (!text) return;
    try {
      await Share.share({ message: text });
    } catch {
      return;
    }
  }, []);

  return { savedIds, reportedIds, copiedId, toggleSave, report, unreport, copyAnswer, shareAnswer };
}
