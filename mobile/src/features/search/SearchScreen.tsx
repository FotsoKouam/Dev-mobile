import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '../../navigation/routes';
import { SearchView } from './SearchView';
import { useSearch } from './use-search';

export function SearchScreen() {
  const router = useRouter();
  const s = useSearch();
  return (
    <SearchView
      query={s.query}
      onQueryChange={s.setQuery}
      onSubmit={() => void s.submit()}
      results={s.results}
      searched={s.searched}
      loading={s.loading}
      online={s.online}
      errorMessage={s.errorMessage}
      onBack={() => router.navigate(routes.chat)}
      onOpenPassage={(p) =>
        router.push(
          routes.reference({
            name: p.documentName,
            location: p.spaceName,
            page: p.page ?? undefined,
            excerpt: p.content,
            documentId: p.documentId,
          }),
        )
      }
    />
  );
}
