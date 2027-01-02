import { describe, it, expect } from 'vitest';
import { validateCitations } from './citation-validator.js';
import { NO_INFO_FALLBACK } from './prompt-builder.js';
import { SearchResultItemDto } from '../search/dto/search-response.dto.js';

describe('CitationValidator', () => {
  const mockPassages: SearchResultItemDto[] = [
    {
      chunkId: 'chunk-1',
      documentId: 'doc-1',
      documentName: 'Cours_Graphes.pdf',
      spaceId: 'sp-1',
      spaceName: 'Filière ISI',
      pageNumber: 3,
      content: 'Contenu 1',
      distance: 0.12,
    },
    {
      chunkId: 'chunk-2',
      documentId: 'doc-2',
      documentName: 'Algebre.pdf',
      spaceId: 'sp-1',
      spaceName: 'Filière ISI',
      pageNumber: 10,
      content: 'Contenu 2',
      distance: 0.25,
    },
  ];

  it('marqueur valide conservé et associé aux métadonnées du passage', () => {
    const rawAnswer = 'L algorithme fonctionne en temps polynomial [1].';

    const result = validateCitations(rawAnswer, mockPassages);

    expect(result.answer).toBe('L algorithme fonctionne en temps polynomial [1].');
    expect(result.citations).toHaveLength(1);
    expect(result.citations[0]).toEqual({
      marker: 1,
      chunkId: 'chunk-1',
      documentId: 'doc-1',
      documentName: 'Cours_Graphes.pdf',
      spaceName: 'Filière ISI',
      pageNumber: 3,
      location: 'Filière ISI',
      excerpt: mockPassages[0].content,
    });
  });

  it('marqueur inventé (hors borne) supprimé du texte sans bloquer les valides', () => {
    // [1] est valide, [9] et [99] sont inventés
    const rawAnswer = 'Dijkstra est optimal [1] mais la méthode Bellman est plus générale [9] voire [99].';

    const result = validateCitations(rawAnswer, mockPassages);

    expect(result.answer).toBe('Dijkstra est optimal [1] mais la méthode Bellman est plus générale voire .');
    expect(result.citations).toHaveLength(1);
    expect(result.citations[0].marker).toBe(1);
  });

  it('réponse sans citation valide remplacée par la réponse fixe de repli', () => {
    const rawAnswer = 'Voici une réponse inventée sans aucune citation.';

    const result = validateCitations(rawAnswer, mockPassages);

    expect(result.answer).toBe(NO_INFO_FALLBACK);
    expect(result.citations).toEqual([]);
  });

  it('réponse contenant uniquement des marqueurs inventés remplacée par la réponse fixe', () => {
    const rawAnswer = 'Information fausse basée sur [5] et [8].';

    const result = validateCitations(rawAnswer, mockPassages);

    expect(result.answer).toBe(NO_INFO_FALLBACK);
    expect(result.citations).toEqual([]);
  });

  it('si le modèle répond directement la réponse fixe, elle est retournée sans citation', () => {
    const result = validateCitations(NO_INFO_FALLBACK, mockPassages);

    expect(result.answer).toBe(NO_INFO_FALLBACK);
    expect(result.citations).toEqual([]);
  });

  it('si les passages sont vides, retourne la réponse fixe', () => {
    const result = validateCitations('Une réponse [1]', []);

    expect(result.answer).toBe(NO_INFO_FALLBACK);
    expect(result.citations).toEqual([]);
  });
});
