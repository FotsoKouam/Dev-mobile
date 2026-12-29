import { useCallback, useEffect, useState } from 'react';
import { listSavedAnswers, toggleSavedAnswer, type SavedAnswer } from '../../offline/answers';
import { currentDb } from '../../offline/db';

export interface UseSavedAnswersResult {
  answers: SavedAnswer[];
  loading: boolean;
  remove: (messageId: string) => Promise<void>;
}

/** Réponses enregistrées sur ce téléphone (lecture locale : fonctionne hors ligne). */
export function useSavedAnswers(): UseSavedAnswersResult {
  const [answers, setAnswers] = useState<SavedAnswer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      const ctx = await currentDb();
      const list = ctx ? await listSavedAnswers(ctx.db) : [];
      if (!active) return;
      setAnswers(list);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const remove = useCallback(async (messageId: string) => {
    const ctx = await currentDb();
    if (!ctx) return;
    // La bascule retire la réponse puisqu'elle est enregistrée.
    await toggleSavedAnswer(ctx.db, messageId);
    setAnswers((prev) => prev.filter((a) => a.messageId !== messageId));
  }, []);

  return { answers, loading, remove };
}
