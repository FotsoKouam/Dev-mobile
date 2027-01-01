/** Chevauchement maximal cherché entre deux passages consécutifs (voir SegmentationService : 100). */
const MAX_OVERLAP = 100;

/** Recolle deux passages consécutifs d'une même page en retirant le texte répété. */
function join(left: string, right: string): string {
  for (let size = Math.min(MAX_OVERLAP, left.length, right.length); size > 0; size--) {
    if (left.endsWith(right.slice(0, size))) return left + right.slice(size);
  }
  return `${left}\n${right}`;
}

export interface PageText {
  pageNumber: number;
  text: string;
}

/** Reconstitue le texte page par page à partir des passages, dans l'ordre de chunkIndex. */
export function mergeChunksByPage(chunks: { pageNumber: number; content: string }[]): PageText[] {
  const pages = new Map<number, string>();
  for (const chunk of chunks) {
    const previous = pages.get(chunk.pageNumber);
    pages.set(chunk.pageNumber, previous === undefined ? chunk.content : join(previous, chunk.content));
  }
  return Array.from(pages, ([pageNumber, text]) => ({ pageNumber, text })).sort(
    (a, b) => a.pageNumber - b.pageNumber,
  );
}
