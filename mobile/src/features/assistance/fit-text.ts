export interface FittedText {
  text: string;
  lines: number;
}

export function fitText(text: string, lineLength: number, maxLines: number): FittedText {
  const lines: string[] = [''];
  for (const word of text.trim().split(/\s+/)) {
    const current = lines[lines.length - 1];
    const longer = current ? `${current} ${word}` : word;
    if (longer.length <= lineLength || !current) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  if (lines.length <= maxLines) return { text: text.trim(), lines: lines.length };
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = `${kept[maxLines - 1].slice(0, lineLength - 1).trimEnd()}…`;
  return { text: kept.join(' '), lines: maxLines };
}
