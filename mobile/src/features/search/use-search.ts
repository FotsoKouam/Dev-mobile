import { useCallback, useState } from 'react';
import { useIsOnline } from '../../hooks/use-network-status';
import { useSessionExpired } from '../../hooks/use-session-expired';
import { currentDb } from '../../offline/db';
import { searchLocalPassages } from '../../offline/local-search';
import { isUnauthorized, messageForError } from '../../services/error-messages';
import { SEARCH_MIN_LENGTH, searchPassages } from '../../services/search';
import type { SearchPassage } from '../../types/documents';

export interface UseSearchResult {
  query: string;
  setQuery: (text: string) => void;
  results: SearchPassage[];
  /** true une fois qu'une recherche a abouti (distingue « aucun résultat » de « pas encore cherché »). */
  searched: boolean;
  loading: boolean;
  online: boolean;
  errorMessage: string | null;
  submit: () => Promise<void>;
}

/**
 * Recherche directe, indépendante du chat : en ligne elle interroge le serveur, hors ligne elle
 * cherche dans les passages déjà reçus sur ce téléphone.
 */
export function useSearch(): UseSearchResult {
  const online = useIsOnline();
  const onSessionExpired = useSessionExpired();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchPassage[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submit = useCallback(async () => {
    const text = query.trim();
    if (text.length < SEARCH_MIN_LENGTH) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      if (online) {
        setResults(await searchPassages(text));
      } else {
        const ctx = await currentDb();
        setResults(ctx ? await searchLocalPassages(ctx.db, text) : []);
      }
      setSearched(true);
    } catch (e) {
      if (isUnauthorized(e)) {
        await onSessionExpired();
        return;
      }
      setResults([]);
      setSearched(false);
      setErrorMessage(messageForError(e));
    } finally {
      setLoading(false);
    }
  }, [query, online, onSessionExpired]);

  return { query, setQuery, results, searched, loading, online, errorMessage, submit };
}
