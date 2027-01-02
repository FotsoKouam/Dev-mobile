import { joinChunks } from './join-chunks.js';

describe('joinChunks', () => {
  it('retire la partie répétée entre deux extraits', () => {
    expect(joinChunks('Le réseau local relie les postes.', 'relie les postes. Il utilise un commutateur.')).toBe(
      'Le réseau local relie les postes. Il utilise un commutateur.',
    );
  });

  it('sépare deux extraits sans partie commune', () => {
    expect(joinChunks('Premier.', 'Second.')).toBe('Premier.\nSecond.');
  });
});
