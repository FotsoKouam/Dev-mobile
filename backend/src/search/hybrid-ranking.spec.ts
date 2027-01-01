import { describe, expect, it } from 'vitest';
import { extractKeywords, fuseAndRerank } from './hybrid-ranking.js';

const passage = (chunkId: string, content: string) => ({
  chunkId,
  content,
  documentId: 'd',
  documentName: 'doc',
  spaceId: 's',
  spaceName: 'space',
  pageNumber: 1,
  distance: 0.5,
});

describe('hybrid ranking', () => {
  it('keeps significant words and codes only', () => {
    expect(extractKeywords('Quelle est la date du CC ISI4177 ?')).toEqual(['date', 'cc', 'isi4177']);
  });

  it('puts a passage found by both searches first and keeps keyword-only hits', () => {
    const a = passage('a', 'calendrier general');
    const b = passage('b', 'examen ISI4177 lundi');
    const c = passage('c', 'code ISI4177');
    const result = fuseAndRerank([a, b], [c, b], ['isi4177'], 3);
    expect(result.map((r) => r.chunkId)).toEqual(['b', 'c', 'a']);
  });

  it('respects the limit', () => {
    expect(fuseAndRerank([passage('a', 'x'), passage('b', 'y')], [], [], 1)).toHaveLength(1);
  });
});
