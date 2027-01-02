const MIN_OVERLAP = 10;
const MAX_OVERLAP = 800;

export function joinChunks(previous: string, next: string): string {
  for (let size = Math.min(previous.length, next.length, MAX_OVERLAP); size >= MIN_OVERLAP; size -= 1) {
    if (previous.endsWith(next.slice(0, size))) return previous + next.slice(size);
  }
  return previous ? `${previous}\n${next}` : next;
}
