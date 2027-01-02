import { describe, expect, it } from 'vitest';
import { extractSearchTerms, foldText, KEYWORD_DOCUMENT } from './keywords.js';
import { fuseAndRerank } from './ranking.js';

const passage = (chunkId: string, content: string, distance = 0.5) =>
  ({ chunkId, content, distance, documentId: 'd', documentName: 'D', spaceId: 's', spaceName: 'S', pageNumber: 1 });

describe('mots-clés', () => {
  it('ignore les accents, les majuscules et les doublons', () => {
    expect(foldText('Élève à Yaoundé')).toBe('eleve a yaounde');
    expect(extractSearchTerms("L'élève et l'ÉLÈVE, RX-4417 ?")).toEqual(['eleve', 'et', 'rx', '4417']);
    expect(extractSearchTerms('? !')).toEqual([]);
  });

  it('ne laisse passer aucun caractère spécial vers la base', () => {
    expect(extractSearchTerms("x' | y:* & (drop)").join(' ')).toMatch(/^[\p{L}\p{N} ]*$/u);
    expect(KEYWORD_DOCUMENT('chunk.content')).toContain("to_tsvector('french'");
  });
});

describe('fuseAndRerank', () => {
  it('place en tête un passage trouvé par le sens et par les mots, sans doublon', () => {
    const both = passage('both', 'examen');
    const result = fuseAndRerank([[passage('a', 'x'), both], [both, passage('b', 'y')]], 'question', 5);
    expect(result.map((p) => p.chunkId)).toEqual(['both', 'a', 'b']);
  });

  it('remonte le passage qui contient les mots de la question', () => {
    const result = fuseAndRerank(
      [[passage('a', 'rien à voir', 0.1), passage('b', 'Le routage des réseaux', 0.2)]],
      'routage réseaux',
      1,
    );
    expect(result.map((p) => p.chunkId)).toEqual(['b']);
  });

  it('garde la meilleure distance connue', () => {
    expect(fuseAndRerank([[passage('a', 'x', 1)], [passage('a', 'x', 0.2)]], 'q', 5)[0].distance).toBe(0.2);
  });
});
