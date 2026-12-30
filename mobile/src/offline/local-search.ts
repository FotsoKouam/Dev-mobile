import type { SearchPassage } from '../types/documents';
import type { Db } from './db';

interface RefRow {
  ref_id: string;
  document_name: string;
  location: string | null;
  page: number | null;
  excerpt: string | null;
}

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/**
 * Recherche sans réseau : parmi les extraits déjà reçus dans les réponses de l'utilisateur
 * (cache local) et le nom des documents. Mêmes résultats que la recherche en ligne, en plus pauvre :
 * seuls les passages déjà consultés sont retrouvables.
 */
export async function searchLocalPassages(db: Db, query: string, limit = 10): Promise<SearchPassage[]> {
  const term = query.trim();
  if (!term) return [];
  const like = `%${escapeLike(term)}%`;
  const rows = await db.getAllAsync<RefRow>(
    `SELECT ref_id, document_name, location, page, excerpt FROM message_refs
     WHERE excerpt LIKE ? ESCAPE '\\' OR document_name LIKE ? ESCAPE '\\'
     GROUP BY ref_id, page ORDER BY document_name COLLATE NOCASE, page LIMIT ?`,
    [like, like, limit],
  );
  return rows.map((r) => ({
    chunkId: `local-${r.ref_id}-${r.page ?? 0}`,
    documentId: r.ref_id,
    documentName: r.document_name,
    spaceId: '',
    spaceName: r.location ?? '',
    page: r.page,
    content: r.excerpt ?? '',
  }));
}
