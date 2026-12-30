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
  const [unavailable, setUnavailable] = useState(false);
  const { open } = d;
  // Callback stable : pendant un téléchargement, seule la ligne concernée est redessinée.
  const onOpen = useCallback(
    async (doc: CachedDocument) => {
      const result = await open(doc);
      if (result?.kind === 'unavailable') setUnavailable(true);
      else if (result?.kind === 'text') router.push(routes.reference({ name: doc.name }));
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
        onOpen={onOpen}
        onBack={() => router.navigate(routes.chat)}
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
