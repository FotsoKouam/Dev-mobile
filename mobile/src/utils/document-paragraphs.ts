const SENTENCE_END = /[.!?:;]$/;
const LIST_ITEM = /^([-•▪●*]|\d+[.)]|[a-z][)])\s/i;

export function toParagraphs(text: string): string[] {
  const paragraphs: string[] = [];
  let current = '';
  const flush = () => {
    if (current) paragraphs.push(current);
    current = '';
  };
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (!line) {
      flush();
      continue;
    }
    if (LIST_ITEM.test(line)) flush();
    current = current ? `${current} ${line}` : line;
    if (SENTENCE_END.test(line)) flush();
  }
  flush();
  return paragraphs;
}
