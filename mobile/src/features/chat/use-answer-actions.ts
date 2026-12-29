import { useCallback, useEffect, useState } from 'react';
import { useIsOnline } from '../../hooks/use-network-status';
import { cancelReport, listReportedMessageIds, listSavedAnswerIds, queueReport, toggleSavedAnswer, type ReportReason } from '../../offline/answers';
import { currentDb } from '../../offline/db';
import { flushReports } from '../../offline/reports-sync';
import { cancelAnswerReport } from '../../services/reports';

export interface UseAnswerActionsResult {
  savedIds: ReadonlySet<string>;
  reportedIds: ReadonlySet<string>;
  toggleSave: (messageId: string) => Promise<void>;
  report: (messageId: string, reason: ReportReason) => Promise<void>;
  /** Annule le signalement (en touchant de nouveau le drapeau). */
  unreport: (messageId: string) => Promise<void>;
}

/**
 * Actions sur une réponse : l'enregistrer (marque locale, disponible hors ligne) ou la signaler
 * comme incorrecte (mise en file sur le téléphone, envoyée au serveur dès que le réseau le permet).
 */
export function useAnswerActions(): UseAnswerActionsResult {
  const online = useIsOnline();
  const [savedIds, setSavedIds] = useState<ReadonlySet<string>>(new Set());
  const [reportedIds, setReportedIds] = useState<ReadonlySet<string>>(new Set());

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
          // Session expirée ou réseau : le signalement reste en attente.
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
        // Route absente ou réseau coupé : l'annulation reste valable sur le téléphone.
      }
    }
  }, []);

  return { savedIds, reportedIds, toggleSave, report, unreport };
}
