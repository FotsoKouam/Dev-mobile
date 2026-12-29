import React, { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ReferenceViewerView } from '../features/chat/ReferenceViewerView';
import { loadDocumentText } from '../offline/document-text';
import { routes } from '../navigation/routes';

/**
 * Passage cité (ou document), ouvert au-dessus des onglets : le retour revient à l'écran d'où l'on vient
 * (conversation ou liste de documents). Paramètres : name, location, page, excerpt.
 */
export default function ReferenceRoute() {
  const router = useRouter();
  const p = useLocalSearchParams<{ name?: string; location?: string; page?: string; excerpt?: string }>();
  const page = p.page ? Number(p.page) : undefined;
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void loadDocumentText(p.name ?? '').then((value) => {
      if (active) setText(value);
    });
    return () => {
      active = false;
    };
  }, [p.name]);
  return (
    <ReferenceViewerView
      documentName={p.name ?? ''}
      location={p.location || undefined}
      page={Number.isFinite(page) ? page : undefined}
      excerpt={p.excerpt || undefined}
      text={text}
      onBack={() => (router.canGoBack() ? router.back() : router.navigate(routes.chat))}
    />
  );
}
