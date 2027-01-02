import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useIsOnline } from '../../hooks/use-network-status';
import { useSessionExpired } from '../../hooks/use-session-expired';
import { currentDb } from '../../offline/db';
import { DocumentDownloadError } from '../../offline/document-files';
import { downloadedBytes, getCachedDocument, listCachedDocuments } from '../../offline/documents-cache';
import { loadDocumentPages } from '../../offline/document-pages';
import { openDocumentFile, type OpenResult } from '../../offline/open-document';
import { downloadDocument, removeDownload, syncDocumentList } from '../../offline/documents-sync';
import { getStrings } from '../../i18n';
import { isUnauthorized, messageForError } from '../../services/error-messages';
import type { CachedDocument } from '../../types/documents';

const TEXT_FILES = ['txt', 'md'];

export interface UseDocumentsResult {
  documents: CachedDocument[];
  loading: boolean;
  online: boolean;
  message: string | null;
  storageBytes: number;
  progress: Record<string, number>;
  search: string;
  setSearch: (text: string) => void;
  download: (doc: CachedDocument) => Promise<void>;
  remove: (doc: CachedDocument) => Promise<void>;
  open: (doc: CachedDocument) => Promise<OpenResult | { kind: 'unavailable' } | { kind: 'reader' } | undefined>;
}

export function useDocuments(): UseDocumentsResult {
  const online = useIsOnline();
  const onSessionExpired = useSessionExpired();
  const [documents, setDocuments] = useState<CachedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [storageBytes, setStorageBytes] = useState(0);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [search, setSearch] = useState('');
  const searchRef = useRef(search);
  searchRef.current = search;

  const reload = useCallback(async () => {
    const ctx = await currentDb();
    if (!ctx) return;
    setDocuments(await listCachedDocuments(ctx.db, searchRef.current));
    setStorageBytes(await downloadedBytes(ctx.db));
  }, []);

  useEffect(() => {
    void reload();
  }, [search, reload]);

  const refresh = useCallback(async () => {
    const ctx = await currentDb();
    if (!ctx) {
      setLoading(false);
      return;
    }
    await reload();
    setLoading(false);
    if (!online) return;
    try {
      setMessage(null);
      const removed = await syncDocumentList(ctx.db);
      if (removed > 0) setMessage(getStrings().documentsRemovedNotice);
      await reload();
    } catch (e) {
      if (isUnauthorized(e)) {
        await onSessionExpired();
        return;
      }
      setMessage(messageForError(e));
    }
  }, [online, reload, onSessionExpired]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const download = useCallback(
    async (doc: CachedDocument) => {
      const t = getStrings();
      if (!online) {
        setMessage(t.documentsNeedsNetwork);
        return;
      }
      setMessage(null);
      setProgress((p) => ({ ...p, [doc.id]: 0 }));
      try {
        await downloadDocument(doc, (fraction) => setProgress((p) => ({ ...p, [doc.id]: fraction })));
      } catch (e) {
        if (isUnauthorized(e)) {
          await onSessionExpired();
        } else {
          setMessage(
            e instanceof DocumentDownloadError && e.reason === 'incomplete'
              ? t.documentsDownloadIncomplete
              : t.documentsDownloadFailed,
          );
        }
      } finally {
        setProgress((p) => {
          const { [doc.id]: _done, ...rest } = p;
          return rest;
        });
        await reload();
      }
    },
    [online, reload, onSessionExpired],
  );

  const open = useCallback(
    async (doc: CachedDocument) => {
      const t = getStrings();
      let target = doc;
      const needsFetch = !doc.downloaded || !doc.localPath || (doc.outdated && online);
      if (needsFetch) {
        if (!online && (!doc.downloaded || !doc.localPath)) return { kind: 'unavailable' as const };
        await download(doc);
        const ctx = await currentDb();
        const fresh = ctx ? await getCachedDocument(ctx.db, doc.id) : null;
        if (fresh) target = fresh;
      }
      if (!TEXT_FILES.includes(target.fileType.toLowerCase()) && (await loadDocumentPages(target)).length > 0) {
        setMessage(null);
        return { kind: 'reader' as const };
      }
      if (!target.downloaded || !target.localPath) return undefined;
      setMessage(null);
      try {
        return await openDocumentFile(target);
      } catch {
        setMessage(t.documentsOpenFailed);
        return undefined;
      }
    },
    [online, download],
  );

  const remove = useCallback(
    async (doc: CachedDocument) => {
      await removeDownload(doc.id);
      await reload();
    },
    [reload],
  );

  return { documents, loading, online, message, storageBytes, progress, search, setSearch, download, remove, open };
}
