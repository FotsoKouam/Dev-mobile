import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { currentDb } from '../../offline/db';
import { downloadedBytes } from '../../offline/documents-cache';

export function useStorageUsed(): number {
  const [bytes, setBytes] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      const refresh = async () => {
        try {
          const ctx = await currentDb();
          const total = ctx ? await downloadedBytes(ctx.db) : 0;
          if (active) setBytes(total);
        } catch {
        }
      };
      void refresh();
      return () => {
        active = false;
      };
    }, []),
  );
  return bytes;
}
