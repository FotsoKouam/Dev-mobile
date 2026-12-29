import React, { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useT } from '../../i18n';
import { routes } from '../../navigation/routes';
import { DocumentsView } from './DocumentsView';
import type { CachedDocument } from '../../types/documents';
import { useDocuments } from './use-documents';

/** Écran Documents : documents autorisés, téléchargement hors ligne, espace occupé. */
export function DocumentsScreen() {
  const router = useRouter();
  const t = useT();
  const d = useDocuments();
  const [toRemove, setToRemove] = useState<CachedDocument | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const { download, remove, open } = d;
  // Callbacks stables : pendant un téléchargement, seule la ligne concernée est redessinée.
  const onDownload = useCallback((doc: CachedDocument) => void download(doc), [download]);
  // Suppression : jamais directe, une confirmation est demandée d'abord.
  const onRemove = useCallback((doc: CachedDocument) => setToRemove(doc), []);
  const onOpen = useCallback(
    async (doc: CachedDocument) => {
      const result = await open(doc);
      if (result?.kind === 'unavailable') setUnavailable(true);
      else if (result?.kind === 'text') router.push(routes.reference({ name: doc.name, excerpt: result.text }));
    },
    [open, router],
  );
  return (
    <>
      <DocumentsView
        documents={d.documents}
        loading={d.loading}
        online={d.online}
        message={d.message}
        storageBytes={d.storageBytes}
        progress={d.progress}
        search={d.search}
        onSearchChange={d.setSearch}
        onDownload={onDownload}
        onRemove={onRemove}
        onOpen={onOpen}
        onBack={() => router.navigate(routes.chat)}
      />
      <ConfirmDialog
        visible={toRemove !== null}
        title={t.removeDocumentTitle}
        message={toRemove ? t.removeDocumentBody(toRemove.name) : undefined}
        confirmLabel={t.deleteAction}
        destructive
        onConfirm={() => {
          const doc = toRemove;
          setToRemove(null);
          if (doc) void remove(doc);
        }}
        onCancel={() => setToRemove(null)}
        testID="remove-document-dialog"
      />
      <ConfirmDialog
        visible={unavailable}
        title={t.documentUnavailableTitle}
        message={t.documentUnavailableBody}
        confirmLabel={t.ok}
        onConfirm={() => setUnavailable(false)}
        testID="document-unavailable-dialog"
      />
    </>
  );
}
