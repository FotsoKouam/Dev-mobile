const ACCENTED = 'àâäáãéèêëíìîïóòôöõúùûüçñ';
const UNACCENTED = 'aaaaaeeeeiiiiooooouuuucn';
const MAX_TERMS = 12;

export const KEYWORD_DOCUMENT = (column: string) =>
  `to_tsvector('french', translate(lower(${column}), '${ACCENTED}', '${UNACCENTED}'))`;

export function foldText(text: string): string {
  return text.toLowerCase().replace(/[àâäáãéèêëíìîïóòôöõúùûüçñ]/g, (letter) => UNACCENTED[ACCENTED.indexOf(letter)]);
}

export function extractSearchTerms(question: string): string[] {
  const words = foldText(question).match(/[\p{L}\p{N}]{2,}/gu) ?? [];
  return [...new Set(words)].slice(0, MAX_TERMS);
}
