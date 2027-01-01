import { useEffect, useState } from 'react';
import { currentDb } from '../../offline/db';
import { downloadedBytes } from '../../offline/documents-cache';

export function useStorageUsed(): number {
  const [bytes, setBytes] = useState(0);
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const ctx = await currentDb();
        if (ctx && active) setBytes(await downloadedBytes(ctx.db));
      } catch {
      }
    })();
    return () => {
      active = false;
    };
  }, []);
  return bytes;
}
