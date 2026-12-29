import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ReferenceViewerView } from '../../../features/chat/ReferenceViewerView';
import { routes } from '../../../navigation/routes';

/** Passage cité, ouvert dans son document (paramètres : name, location, page, excerpt). */
export default function ReferenceRoute() {
  const router = useRouter();
  const p = useLocalSearchParams<{ name?: string; location?: string; page?: string; excerpt?: string }>();
  const page = p.page ? Number(p.page) : undefined;
  return (
    <ReferenceViewerView
      documentName={p.name ?? ''}
      location={p.location || undefined}
      page={Number.isFinite(page) ? page : undefined}
      excerpt={p.excerpt || undefined}
      onBack={() => (router.canGoBack() ? router.back() : router.navigate(routes.chat))}
    />
  );
}
