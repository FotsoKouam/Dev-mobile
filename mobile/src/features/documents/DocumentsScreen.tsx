import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '../../navigation/routes';
import { DocumentsView } from './DocumentsView';
import { useDocuments } from './use-documents';

/** Écran Documents : documents autorisés, téléchargement hors ligne, espace occupé. */
export function DocumentsScreen() {
  const router = useRouter();
  const d = useDocuments();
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
      onDownload={(doc) => void d.download(doc)}
      onRemove={(doc) => void d.remove(doc)}
      onBack={() => router.navigate(routes.chat)}
    />
  );
}
