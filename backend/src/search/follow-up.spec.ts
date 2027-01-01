import { describe, expect, it } from 'vitest';
import { buildRetrievalQuery } from './follow-up.js';

const first = 'Quelles sont les dates des examens de la filiere ISI ?';

describe('buildRetrievalQuery', () => {
  it('adds the previous question to a follow-up', () => {
    expect(buildRetrievalQuery('Et pour le rattrapage ?', [first])).toBe(`${first}\nEt pour le rattrapage ?`);
  });

  it('walks back to the last standalone question', () => {
    expect(buildRetrievalQuery('Et la salle ?', [first, 'Et le rattrapage ?'])).toBe(
      `${first}\nEt le rattrapage ?\nEt la salle ?`,
    );
  });

  it('leaves a standalone question alone', () => {
    const q = 'Comment obtenir un certificat de scolarite au secretariat ?';
    expect(buildRetrievalQuery(q, [first])).toBe(q);
  });
});
