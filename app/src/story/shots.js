// The six shots of the story, as numbers. Each is composed in fractions of the screen: where the keeper's feet are
// (kx, ky), how tall he stands upright (kh, share of the height) and where the horizon runs (py). The lens is level, so
// the camera follows from those: no pitch, trunks upright, the same ground under every scene. World places are [x, z].
import { KEEPER_UPRIGHT } from './keeper-poses.js';

const DEG = Math.PI / 180;
export const KEEPER_UNITS = 2.3; // his upright height in world units (keeper.js)
const GROWN = 10.3; // a grown tree's height in world units

export const DONOR = [0, 0]; // the grown sample tree the cutting comes from
export const SHOOT = [19, -1]; // where the new tree rises, a walk to the right
export const NIGHT = { eye: [6, 11.5, 42], eyeNarrow: [6, 13, 62] };

const WIDE = [
  { keeper: { pose: 'read', at: [-5.6, 17] }, frame: { kx: 0.585, ky: 0.925, kh: 0.5, py: 0.6 }, key: [0, 0], pool: [-3.7, 17.9, 1], exposure: 1 },
  { keeper: { pose: 'cut', at: [-3.1, 8] }, frame: { kx: 0.6, ky: 0.935, kh: 0.44, py: 0.575 }, key: [0, 0], pool: [-3.4, 9.2, 0.85], exposure: 1 },
  { keeper: { pose: 'carry', at: [15.4, 6.6] }, tree: { at: SHOOT, x: 0.665, base: 0.855, tall: 0.69, py: 0.625 }, key: SHOOT, pool: [15.2, 7.2, 0.9], exposure: 0.98 },
  { keeper: { pose: 'tie', at: [17.4, 2.4] }, frame: { kx: 0.585, ky: 0.94, kh: 0.385, py: 0.575 }, key: SHOOT, pool: [17.6, 3.4, 0.85], exposure: 0.94 },
  { keeper: { pose: 'carry', at: [12.2, 4.5] }, camera: { eye: NIGHT.eye, px: 0.5, py: 0.345, at: 42 }, key: [8, -4], pool: [11.8, 5.2, 0.8], exposure: 0.7 },
  { keeper: { pose: 'lift', at: [-3.2, 4.6] }, frame: { kx: 0.57, ky: 0.945, kh: 0.47, py: 0.655 }, key: [0, 0], pool: [-3.6, 5.4, 0.95], exposure: 0.72 },
];

// upright screens: the words above, the keeper in the lower third
const NARROW = [
  { keeper: { pose: 'read', at: [-4.2, 31] }, frame: { kx: 0.36, ky: 0.935, kh: 0.295, py: 0.69 }, key: [0, 0], pool: [-2.6, 31.9, 1], exposure: 1 },
  { keeper: { pose: 'cut', at: [-3.1, 21] }, frame: { kx: 0.37, ky: 0.945, kh: 0.3, py: 0.665 }, key: [0, 0], pool: [-3.2, 22.2, 0.85], exposure: 1 },
  { keeper: { pose: 'carry', at: [17.1, 12] }, tree: { at: SHOOT, x: 0.64, base: 0.855, tall: 0.37, py: 0.7 }, key: SHOOT, pool: [16.9, 12.6, 0.9], exposure: 0.98 },
  { keeper: { pose: 'tie', at: [17.5, 14] }, frame: { kx: 0.42, ky: 0.95, kh: 0.27, py: 0.665 }, key: SHOOT, pool: [17.6, 15, 0.85], exposure: 0.94 },
  { keeper: { pose: 'carry', at: [4.3, 6] }, camera: { eye: NIGHT.eyeNarrow, px: 0.5, py: 0.6, at: 62 }, key: [6, -4], pool: [4.2, 6.6, 0.75], exposure: 0.7 },
  { keeper: { pose: 'lift', at: [-1.7, 16] }, frame: { kx: 0.33, ky: 0.945, kh: 0.265, py: 0.705 }, key: [0, 0], pool: [-1.9, 16.8, 0.95], exposure: 0.72 },
];

export const shotsFor = (narrow) => (narrow ? NARROW : WIDE);
export const isNarrow = (W, H) => W < 700 || H > W;

/** The lens of one shot on a W x H screen: { eye, px, py, f, fov, distance }. dpr keeps the keeper within 1.3x. */
export function lensOf(shot, W, H, narrow, dpr = 1) {
  const fov = narrow ? 36 : 30;
  const f = H / 2 / Math.tan((fov / 2) * DEG);
  if (shot.camera) {
    const c = shot.camera;
    return { eye: [...c.eye], px: c.px * W, py: c.py * H, f, fov, distance: c.at };
  }
  if (shot.tree) {
    const t = shot.tree;
    const per = (t.tall * H) / GROWN; // px per unit at the trunk
    const distance = f / per;
    return { eye: [t.at[0] - ((t.x - 0.5) * W) / per, ((t.base - t.py) * H) / per, t.at[1] + distance], px: W / 2, py: t.py * H, f, fov, distance };
  }
  const { kx, ky, kh, py } = shot.frame;
  const tall = Math.min(kh * H, (KEEPER_UPRIGHT * 1.3) / dpr);
  const distance = (f * KEEPER_UNITS) / tall;
  const [x, z] = shot.keeper.at;
  return { eye: [x - ((kx - 0.5) * W * distance) / f, ((ky - py) * H * distance) / f, z + distance], px: W / 2, py: py * H, f, fov, distance };
}

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
export const smooth = (a, b, v) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const mix = (a, b, t) => a + (b - a) * t;
const mixes = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

/** The lens and light of one shot held still (the launch pictures frame their own). */
export function viewOf(shot, W, H, dpr) {
  const narrow = isNarrow(W, H);
  const l = lensOf(shot, W, H, narrow, dpr);
  return { W, H, narrow, eye: l.eye, px: l.px, py: l.py, f: l.f, fov: (2 * Math.atan(H / 2 / l.f)) / DEG, distance: l.distance, key: [...shot.key], pool: [...shot.pool], exposure: shot.exposure };
}

/** The lens and light between the shots at s (0 first .. 5 last); night falls and the trees change in the dip. */
export function viewAt(s, W, H, dpr) {
  const narrow = isNarrow(W, H);
  const shots = shotsFor(narrow);
  const i = clamp(Math.floor(s), 0, shots.length - 2);
  const t = smooth(0, 1, s - i);
  const a = shots[i];
  const b = shots[i + 1];
  const la = lensOf(a, W, H, narrow, dpr);
  const lb = lensOf(b, W, H, narrow, dpr);
  const dip = (c) => Math.max(0, 1 - Math.abs(s - c) / 0.24);
  const f = mix(la.f, lb.f, t);
  return {
    W,
    H,
    narrow,
    s,
    eye: mixes(la.eye, lb.eye, t),
    px: mix(la.px, lb.px, t),
    py: mix(la.py, lb.py, t),
    f,
    fov: (2 * Math.atan(H / 2 / f)) / DEG,
    distance: mix(la.distance, lb.distance, t),
    key: mixes(a.key, b.key, t),
    pool: mixes(a.pool, b.pool, t),
    exposure: mix(a.exposure, b.exposure, t) * (1 - 0.55 * dip(3.5) - 0.45 * dip(4.5)),
  };
}

const window4 = (s, a, b, c, d) => smooth(a, b, s) * (1 - smooth(c, d, s));

/** Where the keeper is at s: { pose, at, opacity, bob } or null. Only ever one of him. */
export function keeperAt(s, narrow) {
  const shots = shotsFor(narrow);
  const at = (i) => shots[i].keeper?.at;
  const one = (pose, place, opacity, bob = 0) => (place && opacity > 0.002 ? { pose, at: place, opacity, bob } : null);
  if (s < 0.5) return one('read', at(0), 1 - smooth(0.28, 0.48, s));
  if (s < 1.45) return one('cut', at(1), window4(s, 0.52, 0.72, 1.28, 1.44));
  if (s < 2.5) {
    // he walks the last stretch to the new tree, once the lens has nearly arrived, so he never crosses the words
    const k = smooth(1.6, 2, s);
    const place = mixes(mixes(at(1), at(2), 0.55), at(2), k);
    return one('carry', place, window4(s, 1.62, 1.82, 2.36, 2.49), Math.abs(Math.sin(k * 15)) * 0.06 * Math.sin(Math.PI * k));
  }
  if (s < 3.5) return one('tie', at(3), window4(s, 2.51, 2.7, 3.3, 3.46));
  if (s < 4.5) return one('carry', at(4), window4(s, 3.7, 3.9, 4.2, 4.4));
  return one('lift', at(5), smooth(4.7, 4.9, s));
}
