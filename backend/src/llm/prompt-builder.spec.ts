import { describe, it, expect } from 'vitest';
import { buildRagPrompt, NO_INFO_FALLBACK } from './prompt-builder.js';
import { SearchResultItemDto } from '../search/dto/search-response.dto.js';

describe('PromptBuilder', () => {
  const mockPassages: SearchResultItemDto[] = [
    {
      chunkId: 'chunk-1',
      documentId: 'doc-1',
      documentName: 'Cours_Graphes.pdf',
      spaceId: 'sp-1',
      spaceName: 'Filière ISI',
      pageNumber: 3,
      content: 'L algorithme de Dijkstra résout le problème des plus courts chemins.',
      distance: 0.12,
    },
    {
      chunkId: 'chunk-2',
      documentId: 'doc-1',
      documentName: 'Cours_Graphes.pdf',
      spaceId: 'sp-1',
      spaceName: 'Filière ISI',
      pageNumber: 4,
      content: 'La complexité avec un tas binaire est en O((V+E) log V).',
      distance: 0.18,
    },
  ];

  it('la consigne « je ne trouve pas cette information » est présente dans la consigne système', () => {
    const { systemInstruction } = buildRagPrompt('Quelle est la complexité ?', mockPassages);

    expect(systemInstruction).toContain(NO_INFO_FALLBACK);
    expect(systemInstruction).toContain('Tu es l assistant documentaire CampusIA.');
    expect(systemInstruction).toContain('[1], [2]');
  });

  it('les passages sont numérotés avec leur document et leur page', () => {
    const { userPrompt } = buildRagPrompt('Quelle est la complexité ?', mockPassages);

    expect(userPrompt).toContain('[1] Document: Cours_Graphes.pdf | Espace: Filière ISI | Page: 3');
    expect(userPrompt).toContain('L algorithme de Dijkstra résout le problème');
    expect(userPrompt).toContain('[2] Document: Cours_Graphes.pdf | Espace: Filière ISI | Page: 4');
    expect(userPrompt).toContain('La complexité avec un tas binaire');
  });

  it('la question est délimitée après les passages pour réduire les injections', () => {
    const question = 'Existe-t-il des poids négatifs ?';
    const { userPrompt } = buildRagPrompt(question, mockPassages);

    const passagesEndIndex = userPrompt.indexOf('--- FIN DES PASSAGES ---');
    const questionIndex = userPrompt.indexOf('<user_question>');
    const questionCloseIndex = userPrompt.indexOf('</user_question>');

    expect(passagesEndIndex).toBeGreaterThan(0);
    expect(questionIndex).toBeGreaterThan(passagesEndIndex);
    expect(questionCloseIndex).toBeGreaterThan(questionIndex);
    expect(userPrompt).toContain(`<user_question>\n${question}\n</user_question>`);
  });
});
