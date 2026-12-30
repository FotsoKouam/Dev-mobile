import { useEffect, useState } from 'react';
import { currentDb } from '../../offline/db';
import { downloadedBytes } from '../../offline/documents-cache';

/** Octets occupés par les documents téléchargés de l'utilisateur connecté. */
export function useStorageUsed(): number {
  const [bytes, setBytes] = useState(0);
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const ctx = await currentDb();
        if (ctx && active) setBytes(await downloadedBytes(ctx.db));
      } catch {
        // Pas de base locale : on affiche 0.
      }
    })();
    return () => {
      active = false;
    };
  }, []);
  return bytes;
}
