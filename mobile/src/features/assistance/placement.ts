export type Point = [number, number, number];

export interface CameraView {
  position: Point;
  forward: Point;
}

export interface Placement {
  position: Point;
  rotation: Point;
  scale: Point;
}

export type Side = 'left' | 'right' | 'up' | 'down';

const DISTANCE = 0.7;
const SIZE_PER_METER = 0.165;
const NEAREST = 0.3;
const FARTHEST = 1.5;
const SIDE_LIMIT = 24;
const HEIGHT_LIMIT = 34;

const toDegrees = (radians: number) => (radians * 180) / Math.PI;
const heading = (x: number, z: number) => toDegrees(Math.atan2(x, z));

export function placeAt(position: Point, camera: CameraView): Placement {
  const x = camera.position[0] - position[0];
  const y = camera.position[1] - position[1];
  const z = camera.position[2] - position[2];
  const distance = Math.min(FARTHEST, Math.max(NEAREST, Math.hypot(x, y, z)));
  const size = distance * SIZE_PER_METER;
  return { position, rotation: [0, heading(x, z), 0], scale: [size, size, size] };
}

export function placeInFront(camera: CameraView): Placement {
  const [x, y, z] = camera.position;
  const [dx, dy, dz] = camera.forward;
  return placeAt([x + dx * DISTANCE, y + dy * DISTANCE, z + dz * DISTANCE], camera);
}

export function sideOf(position: Point, camera: CameraView): Side | null {
  const x = position[0] - camera.position[0];
  const y = position[1] - camera.position[1];
  const z = position[2] - camera.position[2];
  const [dx, dy, dz] = camera.forward;
  let turn = heading(dx, dz) - heading(x, z);
  if (turn > 180) turn -= 360;
  if (turn < -180) turn += 360;
  if (Math.abs(turn) > SIDE_LIMIT) return turn > 0 ? 'right' : 'left';
  const climb = toDegrees(Math.atan2(y, Math.hypot(x, z))) - toDegrees(Math.atan2(dy, Math.hypot(dx, dz)));
  if (Math.abs(climb) > HEIGHT_LIMIT) return climb > 0 ? 'up' : 'down';
  return null;
}
