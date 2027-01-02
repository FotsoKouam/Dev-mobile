import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { useT } from '../../i18n';
import { routes } from '../../navigation/routes';
import { currentDb } from '../../offline/db';
import { loadDocumentPages } from '../../offline/document-pages';
import { getCachedDocument } from '../../offline/documents-cache';
import { openDocumentFile } from '../../offline/open-document';
import type { DocumentPageText } from '../../types/document-pages';
import type { CachedDocument } from '../../types/documents';
import { DocumentReaderView } from './DocumentReaderView';

export function DocumentReaderScreen({ documentId }: { documentId: string }) {
  const router = useRouter();
  const t = useT();
  const [document, setDocument] = useState<CachedDocument | null>(null);
  const [pages, setPages] = useState<DocumentPageText[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const ctx = await currentDb();
      const found = ctx ? await getCachedDocument(ctx.db, documentId) : null;
      const content = found ? await loadDocumentPages(found) : [];
      if (!active) return;
      setDocument(found);
      setPages(content);
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [documentId]);

  const openOriginal = useCallback(async () => {
    if (!document) return;
    try {
      setMessage(null);
      await openDocumentFile(document);
    } catch {
      setMessage(t.documentsOpenFailed);
    }
  }, [document, t]);

  return (
    <DocumentReaderView
      name={document?.name ?? ''}
      version={document?.versionNumber}
      pages={pages}
      loading={loading}
      message={message}
      onOpenOriginal={document?.localPath ? openOriginal : undefined}
      onBack={() => (router.canGoBack() ? router.back() : router.navigate(routes.documents))}
    />
  );
}
