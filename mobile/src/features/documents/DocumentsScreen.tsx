import React, { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { routes } from '../../navigation/routes';
import { DocumentsView } from './DocumentsView';
import type { CachedDocument } from '../../types/documents';
import { useDocuments } from './use-documents';

/** Écran Documents : documents autorisés, téléchargement hors ligne, espace occupé. */
export function DocumentsScreen() {
  const router = useRouter();
  const d = useDocuments();
  const { download, remove, open } = d;
  // Callbacks stables : pendant un téléchargement, seule la ligne concernée est redessinée.
  const onDownload = useCallback((doc: CachedDocument) => void download(doc), [download]);
  const onRemove = useCallback((doc: CachedDocument) => void remove(doc), [remove]);
  const onOpen = useCallback(
    async (doc: CachedDocument) => {
      const result = await open(doc);
      if (result?.kind === 'text') router.push(routes.reference({ name: doc.name, excerpt: result.text }));
    },
    [open, router],
  );
  return (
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
  );
}
