import type { SearchResultItemDto } from './dto/search-response.dto.js';

/** Mots trop fréquents pour servir à la recherche par mot exact. */
const STOP_WORDS = new Set(
  (
    'le la les un une des du de au aux et ou en dans sur pour par avec sans est sont ' +
    'que qui quoi quel quelle quels quelles comment pourquoi combien quand où ce cet cette ces ' +
    'il elle ils elles je tu nous vous on se sa son ses mon ma mes leur leurs ne pas plus ' +
    'the of to in is are and or for what how when where which'
  ).split(' '),
);

/** Constante usuelle de la fusion par rangs réciproques (Reciprocal Rank Fusion). */
const RRF_K = 60;
/** Poids du reclassement : part des mots de la question présents tels quels dans le passage. */
const COVERAGE_WEIGHT = 1 / RRF_K;

const tokenize = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** Mots significatifs de la question (lettres et chiffres uniquement, donc sûrs pour to_tsquery). */
export function extractKeywords(question: string, max = 20): string[] {
  const words = tokenize(question).filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  return Array.from(new Set(words)).slice(0, max);
}

/**
 * Fusionne la liste « sens » et la liste « mots-clés » (RRF), puis reclasse en favorisant
 * les passages qui contiennent le plus de mots exacts de la question.
 */
export function fuseAndRerank(
  semantic: SearchResultItemDto[],
  keyword: SearchResultItemDto[],
  keywords: string[],
  limit: number,
): SearchResultItemDto[] {
  const scores = new Map<string, { item: SearchResultItemDto; score: number }>();

  for (const list of [semantic, keyword]) {
    list.forEach((item, rank) => {
      const entry = scores.get(item.chunkId) ?? { item, score: 0 };
      entry.score += 1 / (RRF_K + rank + 1);
      scores.set(item.chunkId, entry);
    });
  }

  if (keywords.length > 0) {
    for (const entry of scores.values()) {
      const words = new Set(tokenize(entry.item.content));
      const found = keywords.filter((k) => words.has(k)).length;
      entry.score += COVERAGE_WEIGHT * (found / keywords.length);
    }
  }

  return Array.from(scores.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((e) => e.item);
}
