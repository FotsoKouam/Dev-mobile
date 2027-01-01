/** Débuts ou mots qui renvoient à ce qui précède : « et pour… », « celui-ci », « sa date »… */
const FOLLOW_UP =
  /^(et|mais|alors|aussi|sinon|pourquoi|and|what about)\b|(?<![\p{L}])(il|elle|ils|elles|ça|cela|celui|celle|ceux|celles|son|sa|ses|leur|leurs|ce dernier|cette dernière)(?![\p{L}])/iu;
const SHORT_QUESTION = 40;

export const isFollowUp = (question: string): boolean =>
  question.trim().length <= SHORT_QUESTION || FOLLOW_UP.test(question.trim());

/**
 * Texte utilisé pour chercher les passages : pour une question de suivi, on lui ajoute la dernière
 * question autonome (et les suivis intermédiaires), dans la limite de la mémoire fournie.
 */
export function buildRetrievalQuery(question: string, previousQuestions: string[]): string {
  if (previousQuestions.length === 0 || !isFollowUp(question)) return question;

  const context: string[] = [];
  for (let i = previousQuestions.length - 1; i >= 0; i--) {
    context.unshift(previousQuestions[i]);
    if (!isFollowUp(previousQuestions[i])) break;
  }
  return [...context, question].join('\n');
}
