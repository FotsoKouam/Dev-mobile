import { blendPose, focalLength, orderCorners, placePanel, poseFromCorners, sideOf, turnPose, type Point, type Pose } from '../../features/assistance/camera/pose';

const view = { width: 400, height: 800 };
const f = focalLength(view);

function corners(angle: number, z: number, x = 0): Point[] {
  return [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([u, v]) => {
    const depth = z + u * Math.sin(angle);
    return { x: 200 + (f * (x + u * Math.cos(angle))) / depth, y: 400 + (f * v) / depth };
  });
}
const pose = (angle: number, z: number, x = 0) => poseFromCorners(corners(angle, z, x), view) as Pose;

describe('position de l’objet', () => {
  it('retrouve la distance et l’angle du QR code', () => {
    const p = pose(0.5, 5, 1);
    expect(p.position[0]).toBeCloseTo(1, 3);
    expect(p.position[2]).toBeCloseTo(5, 3);
    expect(p.rotation[0]).toBeCloseTo(Math.cos(0.5), 3);
    expect(p.rotation[6]).toBeCloseTo(Math.sin(0.5), 3);
  });

  it('garde les panneaux droits quel que soit l’ordre des coins reçus', () => {
    const c = corners(0, 5);
    expect(orderCorners([c[2], c[3], c[0], c[1]])).toEqual(c);
    expect(orderCorners([c[3], c[2], c[1], c[0]])).toEqual(c);
  });

  it('refuse des coins inutilisables', () => {
    expect(poseFromCorners([], view)).toBeNull();
    expect(poseFromCorners(Array(4).fill({ x: 0, y: 0 }), view)).toBeNull();
    expect(poseFromCorners([...corners(0, 5).slice(0, 3), { x: NaN, y: 1 }], view)).toBeNull();
  });

  it('place un panneau au-dessus de l’objet et l’incline avec lui', () => {
    const flat = placePanel(pose(0, 5), { x: 0, y: -100, z: 0 }, view);
    expect(flat.x).toBeCloseTo(200);
    expect(flat.y).toBeLessThan(400);
    expect(flat.rotateY).toBeCloseTo(0);
    expect(Math.abs(placePanel(pose(0.5, 5), { x: 0, y: 0, z: 0 }, view).rotateY)).toBeCloseTo(0.5, 2);
  });

  it('garde un texte lisible de loin comme de près', () => {
    const spot = { x: 0, y: 0, z: 0 };
    expect(placePanel(pose(0, 60), spot, view).scale).toBeCloseTo(0.75);
    expect(placePanel(pose(0, 2), spot, view).scale).toBeCloseTo(1.1);
  });

  it('déplace l’objet à l’inverse du téléphone, puis indique de quel côté il est', () => {
    const turned = turnPose(pose(0, 5), { x: 0, y: -1, z: 0 }, 1);
    expect(turned.position[0]).toBeLessThan(0);
    expect(Math.hypot(...turned.position)).toBeCloseTo(5, 3);
    expect(sideOf(pose(0, 5), view)).toBeNull();
    expect(sideOf(turned, view)).toBe('left');
    expect(sideOf(turnPose(pose(0, 5), { x: 1, y: 0, z: 0 }, 1), view)).toBe('down');
  });

  it('adoucit les mesures successives', () => {
    expect(blendPose(pose(0, 4), pose(0, 6), 0.5).position[2]).toBeCloseTo(5, 2);
  });
});
