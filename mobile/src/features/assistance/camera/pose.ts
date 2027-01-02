export type Vec3 = [number, number, number];
export type Mat3 = [number, number, number, number, number, number, number, number, number];

export interface Point {
  x: number;
  y: number;
}
export interface Size {
  width: number;
  height: number;
}
export interface Pose {
  rotation: Mat3;
  position: Vec3;
}

export interface PanelSpot {
  x: number;
  y: number;
  z: number;
}
export interface PanelTransform {
  x: number;
  y: number;
  scale: number;
  rotateX: number;
  rotateY: number;
  rotateZ: number;
  visible: boolean;
}

export const REFERENCE = 110;
const MIN_SCALE = 0.75;
const MAX_SCALE = 1.1;
const MAX_TILT = 0.9;
const NEAR = 0.2;

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const times = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const unit = (a: Vec3): Vec3 => times(a, 1 / Math.hypot(a[0], a[1], a[2]));
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const apply = (m: Mat3, v: Vec3): Vec3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];

export function focalLength(view: Size): number {
  return 0.78 * Math.max(view.height, (view.width * 4) / 3);
}

function rotationFromAxes(xAxis: Vec3, yAxis: Vec3): Mat3 {
  const x = unit(xAxis);
  const k = dot(x, yAxis);
  const y = unit([yAxis[0] - x[0] * k, yAxis[1] - x[1] * k, yAxis[2] - x[2] * k]);
  const z = cross(x, y);
  return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
}

export function orderCorners(points: Point[]): Point[] {
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
  const turning = [...points].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  let first = 0;
  turning.forEach((p, i) => {
    if (p.x + p.y < turning[first].x + turning[first].y) first = i;
  });
  return turning.map((_, i) => turning[(first + i) % turning.length]);
}

export function poseFromCorners(corners: Point[], view: Size): Pose | null {
  if (corners.length !== 4 || view.width <= 0 || corners.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return null;
  const f = focalLength(view);
  const [a, b, c, d] = orderCorners(corners).map((p) => ({ x: (p.x - view.width / 2) / f, y: (p.y - view.height / 2) / f }));
  const dx1 = b.x - c.x;
  const dx2 = d.x - c.x;
  const dy1 = b.y - c.y;
  const dy2 = d.y - c.y;
  const sx = a.x - b.x + c.x - d.x;
  const sy = a.y - b.y + c.y - d.y;
  const det = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(det) < 1e-7) return null;
  const g = (sx * dy2 - dx2 * sy) / det;
  const h = (dx1 * sy - sx * dy1) / det;
  const col1: Vec3 = [b.x - a.x + g * b.x, b.y - a.y + g * b.y, g];
  const col2: Vec3 = [d.x - a.x + h * d.x, d.y - a.y + h * d.y, h];
  const size = (Math.hypot(...col1) + Math.hypot(...col2)) / 2;
  if (size < 1e-5) return null;
  const x = times(col1, 1 / size);
  const y = times(col2, 1 / size);
  const origin = times([a.x, a.y, 1], 1 / size);
  const position: Vec3 = [0, 1, 2].map((i) => origin[i] + (x[i] + y[i]) / 2) as Vec3;
  return { rotation: rotationFromAxes(x, y), position };
}

export function blendPose(previous: Pose | null, next: Pose, weight: number): Pose {
  if (!previous) return next;
  const mix = (a: number, b: number) => a + (b - a) * weight;
  const m = previous.rotation.map((v, i) => mix(v, next.rotation[i]));
  return {
    rotation: rotationFromAxes([m[0], m[3], m[6]], [m[1], m[4], m[7]]),
    position: previous.position.map((v, i) => mix(v, next.position[i])) as Vec3,
  };
}

export function turnPose(pose: Pose, rate: { x: number; y: number; z: number }, seconds: number): Pose {
  const w: Vec3 = [-rate.x * seconds, rate.y * seconds, rate.z * seconds];
  const angle = Math.hypot(...w);
  if (angle < 1e-6) return pose;
  const [x, y, z] = times(w, 1 / angle);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = 1 - c;
  const turn: Mat3 = [
    c + x * x * k, x * y * k - z * s, x * z * k + y * s,
    y * x * k + z * s, c + y * y * k, y * z * k - x * s,
    z * x * k - y * s, z * y * k + x * s, c + z * z * k,
  ];
  const r = pose.rotation;
  return {
    rotation: rotationFromAxes(apply(turn, [r[0], r[3], r[6]]), apply(turn, [r[1], r[4], r[7]])),
    position: apply(turn, pose.position),
  };
}

export function placePanel(pose: Pose, spot: PanelSpot, view: Size): PanelTransform {
  const f = focalLength(view);
  const depth = Math.max(pose.position[2], NEAR);
  const natural = f / depth / REFERENCE;
  const k = clamp(natural, MIN_SCALE, MAX_SCALE) / natural / REFERENCE;
  const offset = apply(pose.rotation, [spot.x * k, spot.y * k, spot.z * k]);
  const p: Vec3 = [pose.position[0] + offset[0], pose.position[1] + offset[1], pose.position[2] + offset[2]];
  const z = Math.max(p[2], NEAR);
  const r = pose.rotation;
  const tiltY = Math.asin(clamp(r[6], -1, 1));
  return {
    x: view.width / 2 + (f * p[0]) / z,
    y: view.height / 2 + (f * p[1]) / z,
    scale: (f / z) * k,
    rotateX: clamp(Math.atan2(-r[7], r[8]), -MAX_TILT, MAX_TILT),
    rotateY: clamp(tiltY, -MAX_TILT, MAX_TILT),
    rotateZ: Math.atan2(r[3], r[0]),
    visible: p[2] > NEAR,
  };
}

export type Side = 'left' | 'right' | 'up' | 'down';

export function sideOf(pose: Pose, view: Size): Side | null {
  const [x, y, z] = pose.position;
  const f = focalLength(view);
  const px = z > NEAR ? (f * x) / z : Math.sign(x || 1) * view.width;
  const py = z > NEAR ? (f * y) / z : 0;
  const overX = Math.abs(px) - view.width / 2;
  const overY = Math.abs(py) - view.height / 2;
  if (overX <= 0 && overY <= 0) return null;
  if (overX >= overY) return px < 0 ? 'left' : 'right';
  return py < 0 ? 'up' : 'down';
}
