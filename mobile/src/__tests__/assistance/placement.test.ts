import { fitText } from '../../features/assistance/fit-text';
import { placeAt, placeInFront, sideOf } from '../../features/assistance/placement';

describe('placement dans le monde réel', () => {
  it('tourne les panneaux vers l’utilisateur', () => {
    expect(placeAt([0, 0, -1], { position: [0, 0, 0], forward: [0, 0, -1] }).rotation[1]).toBeCloseTo(0);
    expect(placeAt([0, 0, 0], { position: [1, 0, 0], forward: [-1, 0, 0] }).rotation[1]).toBeCloseTo(90);
  });

  it('agrandit les panneaux quand l’objet est loin, dans une limite', () => {
    const camera = { position: [0, 0, 0] as [number, number, number], forward: [0, 0, -1] as [number, number, number] };
    const [near, far, tooFar] = [0.5, 1, 9].map((d) => placeAt([0, 0, -d], camera).scale[0]);
    expect(far).toBeCloseTo(near * 2);
    expect(tooFar).toBeCloseTo(far * 1.5);
  });

  it('pose les panneaux devant la caméra', () => {
    expect(placeInFront({ position: [1, 1, 0], forward: [0, 0, -1] }).position).toEqual([1, 1, -0.7]);
  });

  it('indique le côté où regarder', () => {
    const look = (forward: [number, number, number]) => sideOf([0, 0, -1], { position: [0, 0, 0], forward });
    expect(look([0, 0, -1])).toBeNull();
    expect(look([1, 0, 0])).toBe('left');
    expect(look([-1, 0, 0])).toBe('right');
    expect(look([0, -0.8, -0.6])).toBe('up');
    expect(look([0, 0.8, -0.6])).toBe('down');
  });
});

describe('texte des panneaux', () => {
  it('compte les lignes et coupe un texte trop long', () => {
    expect(fitText('un deux trois', 7, 5)).toEqual({ text: 'un deux trois', lines: 2 });
    expect(fitText('un deux trois quatre cinq', 7, 2)).toEqual({ text: 'un deux trois…', lines: 2 });
  });
});
