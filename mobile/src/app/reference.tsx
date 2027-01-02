import React, { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ReferenceViewerView } from '../features/chat/ReferenceViewerView';
import { loadDocumentText } from '../offline/document-text';
import { routes } from '../navigation/routes';

export default function ReferenceRoute() {
  const router = useRouter();
  const p = useLocalSearchParams<{ name?: string; location?: string; page?: string; excerpt?: string; documentId?: string }>();
  const parsedPage = p.page ? Number(p.page) : undefined;
  const page = Number.isFinite(parsedPage) ? parsedPage : undefined;
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void loadDocumentText(p.name ?? '', { documentId: p.documentId || undefined, page }).then((value) => {
      if (active) setText(value);
    });
    return () => {
      active = false;
    };
  }, [p.name, p.documentId, page]);
  return (
    <ReferenceViewerView
      documentName={p.name ?? ''}
      location={p.location || undefined}
      page={page}
      excerpt={p.excerpt || undefined}
      text={text}
      onBack={() => (router.canGoBack() ? router.back() : router.navigate(routes.chat))}
    />
  );
}
