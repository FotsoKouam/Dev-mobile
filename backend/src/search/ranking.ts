import { SearchResultItemDto } from './dto/search-response.dto.js';
import { extractSearchTerms, foldText } from './keywords.js';

const RRF_CONSTANT = 60;
const COVERAGE_WEIGHT = 1 / RRF_CONSTANT;
const STEM_LENGTH = 6;

function termCoverage(content: string, terms: string[]): number {
  if (terms.length === 0) return 0;
  const text = foldText(content);
  return terms.filter((term) => text.includes(term.slice(0, STEM_LENGTH))).length / terms.length;
}

export function fuseAndRerank(
  rankings: SearchResultItemDto[][],
  question: string,
  limit: number,
): SearchResultItemDto[] {
  const scores = new Map<string, number>();
  const passages = new Map<string, SearchResultItemDto>();
  for (const ranking of rankings) {
    ranking.forEach((passage, index) => {
      scores.set(passage.chunkId, (scores.get(passage.chunkId) ?? 0) + 1 / (RRF_CONSTANT + index + 1));
      const known = passages.get(passage.chunkId);
      if (!known || passage.distance < known.distance) passages.set(passage.chunkId, passage);
    });
  }
  const terms = extractSearchTerms(question).filter((term) => term.length >= 4);
  return [...passages.values()]
    .map((passage) => ({
      passage,
      score: scores.get(passage.chunkId)! + COVERAGE_WEIGHT * termCoverage(passage.content, terms),
    }))
    .sort((a, b) => b.score - a.score || a.passage.distance - b.passage.distance)
    .slice(0, limit)
    .map(({ passage }) => passage);
}
