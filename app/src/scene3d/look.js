// The art direction as numbers (docs/design/critique/r7/art-direction.md): blue hour in the orchard, one warm
// lantern. Colours are sRGB hex as the picture should show them. Angles in degrees; an azimuth is measured from the
// direction toward the viewer (0 = behind the camera, 180 = behind the tree).
export const LOOK = {
  rim: { az: 134, el: 12, colour: '#ffae8c', intensity: 1.5, shadowRadius: 4 }, // the low sun behind the crown, to the right, so its shadows run out to the open side
  key: { from: [-6, 3, 8], to: [0, 2.7, 0], angle: 40, penumbra: 0.62, colour: '#ffb562', intensity: 430, range: 19 }, // the lantern's key, orbiting with the lens
  lamp: { colour: '#ffc27a', range: 5, intensity: 2.4 },
  fill: { sky: '#4a8db5', ground: '#172b2e', intensity: 0.85 },
  probe: 0.35, // light from the sky itself (image-based)
  sky: {
    // by elevation 0, 2, 4, 10 and 20 degrees; darker behind the words, luminous behind the tree
    type: ['#6faeb4', '#1f6f8a', '#1c6a86', '#0f4c69', '#08304a'],
    tree: ['#d9e4d0', '#8cc0bd', '#2a7a93', '#0f4c69', '#08304a'],
    zenith: '#061f33',
    below: '#0f2429',
    glow: '#e8a68c',
    glowAz: 11, // degrees right of the front view: around x 1250 at 1440 wide
    lift: 1.1, // the horizon's bands are raised this many degrees, to stand clear of the painted hills
    cloudLit: '#3b8ca6',
    cloudShade: '#0b3f5b',
    cloud: 1,
  },
  air: { colour: '#2b7e99', sun: '#e8a68c', start: 1.06, rate: 0.011, keep: 0.35 }, // start: share of the lens's distance
  bark: { deep: '#1f1a1f', mid: '#4b352c', pale: '#8c6a52', moss: '#6d8f7c' },
  ground: { deep: '#0f2429', mid: '#1f3f40', light: '#3e6359', soil: '#322a28', pool: '#b99a5e', hot: '#f2d9a8', air: '#17475f', airSun: '#5f6d7a', sheen: '#a99a72', mist: '#1f5a70' },
  grass: { base: '#10282b', tip: '#4a7263', warm: '#c8a763' },
  hills: { near: ['#0c344b', '#1b5a74'], far: ['#185873', '#2f7b92'] },
  blossom: { white: ['#f7f6f6', '#cfdcec'], crimson: ['#f0345e', '#5b0d2c'], violet: ['#9a74d6', '#3d2370'] },
  stamen: '#f0b443',
  leaf: { lit: '#b4c650', shade: '#2a5249' },
  table: { plank: '#b07e52', deep: '#22171a', raffia: '#e9d59c', cut: '#f4e7c4', flame: '#fff1cf', brass: '#8a6a3a' },
  grade: { exposure: 1.0, contrast: 1.07, saturation: 1.04, shadows: [-0.014, 0.004, 0.026], highs: [0.028, 0.01, -0.022], floor: '#0a1b25', vignette: 0.34, grain: 0.045 },
  light: { bloom: 0.42, threshold: 0.92, knee: 0.4, shafts: 0, shaftColour: '#ffb562' },
  lens: { farBlur: 0.42, nearBlur: 1.5 }, // blur radius in pixels of the layer, per pass, at 900 px of height
};

export const QUALITY = {
  wide: { dpr: 1.75, samples: 4, farScale: 0.5, farSamples: 4, shadow: 2048, keyShadow: 1024, grass: 28000, litter: 900, drift: 54, bloomLevels: 5, near: true, farBlur: true },
  phone: { dpr: 1.5, samples: 4, farScale: 0.5, farSamples: 0, shadow: 1024, keyShadow: 0, grass: 9000, litter: 350, drift: 22, bloomLevels: 3, near: false, farBlur: true },
};

/**
 * The first screen as composed by the art director: where the lens stands (level, with its principal point set off
 * centre), and where the things of the page hang, in pixels of the design frame. The trunk stands at the origin.
 */
export const STAGE = {
  wide: { W: 1440, H: 900, px: 720, py: 606, f: 450 / Math.tan((15 * Math.PI) / 180), distance: 32.6, eye: 2.44, crownTop: 208, tag: { x: 928, y: 506 }, cord: { x: 596, y: 740, w: 248 }, limit: 40 },
  phone: { W: 375, H: 812, px: 188, py: 500, f: 406 / Math.tan((18 * Math.PI) / 180), distance: 33.8, eye: 2.44, crownTop: 215, tag: { x: 216, y: 512 }, cord: { x: 120, y: 602, w: 112 }, limit: 40 },
};

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const rgb = (hex) => [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255];

/** What the last pass (pipeline.js) shows for a linear colour, without vignette, grain and bloom. */
export function graded(linear, grade = LOOK.grade) {
  let c = linear.map((v) => v * grade.exposure);
  const x = Math.min(...c);
  const toe = x < 0.08 ? x - 6.25 * x * x : 0.04;
  c = c.map((v) => v - toe);
  const peak = Math.max(...c);
  const start = 0.76;
  if (peak >= start) {
    const d = 1 - start;
    const next = 1 - (d * d) / (peak + d - start);
    c = c.map((v) => (v * next) / peak);
    const g = 1 - 1 / (0.15 * (peak - next) + 1);
    c = c.map((v) => v + (next - v) * g);
  }
  c = c.map((v) => toSrgb(Math.min(Math.max(v, 0), 1)));
  const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const s = (a, b, v) => {
    const k = Math.min(Math.max((v - a) / (b - a), 0), 1);
    return k * k * (3 - 2 * k);
  };
  c = c.map((v, i) => v + grade.shadows[i] * (1 - s(0, 0.6, l)) + grade.highs[i] * s(0.4, 1, l));
  c = c.map((v) => l + (v - l) * grade.saturation);
  c = c.map((v) => (v - 0.5) * grade.contrast + 0.5);
  const floor = rgb(grade.floor);
  return c.map((v, i) => floor[i] + Math.min(Math.max(v, 0), 1) * (1 - floor[i]));
}

/** The linear colour that the last pass turns into `hex`: for surfaces that carry no light (sky, hills, haze). */
export function ungrade(hex, grade = LOOK.grade) {
  const want = rgb(hex).map(toLinear);
  let c = want.slice();
  for (let n = 0; n < 40; n++) {
    const got = graded(c, grade).map(toLinear);
    c = c.map((v, i) => Math.max(0, v + (want[i] - got[i]) * 0.8));
  }
  return c;
}
