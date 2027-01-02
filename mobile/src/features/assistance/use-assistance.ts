import { useCallback, useRef, useState } from 'react';
import { useT } from '../../i18n';
import { currentDb } from '../../offline/db';
import { storeInterventionPhoto } from '../../offline/intervention-photos';
import {
  addPhoto,
  cacheSheet,
  confirmStep,
  getCachedSheet,
  getIntervention,
  newPhotoId,
  removeCachedSheet,
  startOrResumeIntervention,
} from '../../offline/interventions';
import { fetchAssistanceSheet } from '../../services/assistance';
import { ApiError } from '../../services/http';
import type { AssistanceSheet, InterventionDetail, PhotoMarker } from '../../types/assistance';

export function firstOpenStep(sheet: AssistanceSheet, intervention: InterventionDetail): number {
  const index = sheet.steps.findIndex((_, i) => !intervention.confirmedSteps[i]);
  return index < 0 ? sheet.steps.length - 1 : index;
}

export function useAssistance() {
  const t = useT();
  const [sheet, setSheet] = useState<AssistanceSheet | null>(null);
  const [intervention, setIntervention] = useState<InterventionDetail | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const busy = useRef(false);

  const open = useCallback(
    async (code: string) => {
      if (busy.current) return;
      busy.current = true;
      setLoading(true);
      setMessage(null);
      try {
        const ctx = await currentDb();
        if (!ctx) return;
        let loaded: AssistanceSheet | null = null;
        let offlineCopy = false;
        try {
          loaded = await fetchAssistanceSheet(code);
          await cacheSheet(ctx.db, loaded);
        } catch (e) {
          if (e instanceof ApiError && e.kind === 'notFound') {
            await removeCachedSheet(ctx.db, code);
            setMessage(t.assist.sheetNotFound(code));
            return;
          }
          loaded = await getCachedSheet(ctx.db, code);
          offlineCopy = !!loaded;
        }
        if (!loaded) {
          setMessage(t.assist.sheetNeedsNetwork);
          return;
        }
        if (loaded.steps.length === 0) {
          setMessage(t.assist.sheetEmpty);
          return;
        }
        const started = await startOrResumeIntervention(ctx.db, loaded);
        setSheet(loaded);
        setIntervention(started.intervention);
        setStepIndex(firstOpenStep(loaded, started.intervention));
        if (started.resumed) setMessage(t.assist.resumed);
        else if (offlineCopy) setMessage(t.assist.offlineCopy);
      } catch {
        setMessage(t.assist.failed);
      } finally {
        busy.current = false;
        setLoading(false);
      }
    },
    [t],
  );

  const confirm = useCallback(async (): Promise<boolean> => {
    if (!sheet || !intervention) return false;
    const ctx = await currentDb();
    if (!ctx) return false;
    try {
      const updated = await confirmStep(ctx.db, intervention.id, stepIndex);
      if (!updated) return false;
      setMessage(null);
      setIntervention(updated);
      if (!updated.finishedAt) setStepIndex(firstOpenStep(sheet, updated));
      return true;
    } catch {
      setMessage(t.assist.failed);
      return false;
    }
  }, [sheet, intervention, stepIndex, t]);

  const savePhoto = useCallback(
    async (photo: { uri: string; aspectRatio: number; markers: PhotoMarker[]; note: string }) => {
      if (!intervention) return;
      const ctx = await currentDb();
      if (!ctx) return;
      try {
        const id = newPhotoId();
        const uri = storeInterventionPhoto(ctx.userKey, id, photo.uri);
        await addPhoto(ctx.db, intervention.id, {
          id,
          stepIndex,
          uri,
          aspectRatio: photo.aspectRatio,
          markers: photo.markers,
          note: photo.note.trim() || undefined,
        });
        setIntervention(await getIntervention(ctx.db, intervention.id));
        setMessage(t.assist.photoSaved);
      } catch {
        setMessage(t.assist.failed);
      }
    },
    [intervention, stepIndex, t],
  );

  const close = useCallback(() => {
    setSheet(null);
    setIntervention(null);
    setStepIndex(0);
    setMessage(null);
  }, []);

  return { sheet, intervention, stepIndex, setStepIndex, loading, message, setMessage, open, confirm, savePhoto, close };
}
