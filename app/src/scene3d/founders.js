// The eight founder trees of the realm as they stand behind the sample tree: grown by the same rules the realm runs and
// flattened into arrays, so the work can be done off the page's thread (build.worker.js). land.js makes the meshes.
import { Matrix4, Object3D, Vector3 } from 'three';
import { shown } from './atmosphere.js';
import { depths, quad, unit, zAt } from './depth.js';
import { buildTree, K } from './geometry.js';
import { Orchard } from '../chain/sim.js';
import { grow, ageAt, BLOSSOMS, BLOSSOM_HEX, LEAF_HEX, GEN_START, LAST_SPAN, MAX_AGE } from '../rules.js';

const DEG = Math.PI / 180;
const clamp = (x) => Math.min(Math.max(x, 0), 1);
const rnd = (s, n) => unit(s, n, 977);

/** Where the ground stands far off: flat near the tree, low swells beyond. */
export const swell = (x, z) => {
  const far = clamp((Math.hypot(x, z) - 46) / 70);
  return far * far * (0.75 + Math.sin(x * 0.043 + 1) * 0.42 + Math.sin(x * 0.12 + z * 0.05) * 0.18 + Math.sin(z * 0.035 + 2) * 0.3) - 0.03;
};

/** Where the eight founders stand behind the sample tree (x, z), as the first screen composes them. */
const SPOTS = { blush: [13, -20], rose: [16, -55], butter: [7.5, -62], crimson: [-6, -72], coral: [30, -95], white: [-40, -120], apricot: [-58, -135], violet: [-80, -150] };

/** Where the founder with this blossom stands in the far orchard: [x, z]. */
export function founderSpot(blossom, narrow) {
  const [x, z] = SPOTS[BLOSSOMS[blossom]] ?? [0, -100];
  return [x * (narrow ? 0.45 : 1), z];
}

const rgbOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hexOf = (c) => `#${c.map((v) => Math.round(Math.min(Math.max(v, 0), 255)).toString(16).padStart(2, '0')).join('')}`;

/** Eight steps from the shade side to the side the low sun catches, of one petal or leaf colour in the blue hour. */
function steps(colour, shade, lit) {
  const base = rgbOf(colour);
  return Array.from({ length: 8 }, (_, k) => shown(hexOf(base.map((v, i) => v * (shade[i] + (lit[i] - shade[i]) * (k / 7))))));
}

/**
 * { wood: { position, normal, index }, bloom: { at (x y z size per flower), colour (r g b) }, leaf: the same,
 *   spots: [x, z] of every tree }
 */
export function foundersData(look, narrow) {
  const trees = new Orchard(0).trees;
  const { age, elongation } = ageAt(GEN_START[MAX_AGE - 1] + LAST_SPAN);
  const sun = { x: Math.sin(look.rim.az * DEG), z: Math.cos(look.rim.az * DEG) };
  const wood = { position: [], normal: [], index: [] };
  const bloom = [];
  const leaf = [];
  const spots = [];
  const v = new Vector3();
  const q = new Matrix4();
  const o = new Object3D();
  trees.forEach((t, n) => {
    const name = BLOSSOMS[t.blossom];
    const [x0, z] = SPOTS[name] ?? [n * 11 - 40, -100];
    const x = x0 * (narrow ? 0.45 : 1);
    spots.push([x, z]);
    const grown = grow({ seed: t.seed, habit: t.habit, blossom: t.blossom, leaf: t.leaf, age, elongation, grafts: [] });
    const built = buildTree(grown, { per: 2.2, fine: 0.5, minW: 60, bare: true });
    o.position.set(x, swell(x, z) - 0.05, z);
    o.rotation.set(0, (rnd(90, n) - 0.5) * 1.6, 0);
    o.updateMatrix();
    const tree = o.matrix.clone();
    q.extractRotation(tree);
    const first = wood.position.length / 3;
    const p = built.wood.position;
    for (let i = 0; i < p.length; i += 3) {
      v.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(tree);
      wood.position.push(v.x, v.y, v.z);
      v.set(built.wood.normal[i], built.wood.normal[i + 1], built.wood.normal[i + 2]).applyMatrix4(q);
      wood.normal.push(v.x, v.y, v.z);
    }
    for (const i of built.wood.index) wood.index.push(first + i);
    const d = depths(grown);
    const samples = [];
    grown.segments.forEach((s, i) => {
      for (let k = 2; k <= 8; k += 2) {
        const [sx, sy] = quad(s, k / 8);
        samples.push([sx, sy, zAt(d, i, k / 8)]);
      }
    });
    const hang = (item) => {
      let best = 0;
      let bd = Infinity;
      for (const s of samples) {
        const dd = (s[0] - item.x) ** 2 + (s[1] - item.y) ** 2;
        if (dd < bd) ((bd = dd), (best = s[2]));
      }
      return best;
    };
    const place = (list, item, k, series, size, spread, palette) => {
      const jitter = (axis) => (rnd(series + axis, n * 4096 + k) - 0.5) * spread;
      v.set(item.x * K + jitter(1), -item.y * K + jitter(2), hang(item) * K + jitter(3) * 1.8).applyMatrix4(tree);
      const lift = clamp((-item.y * K - 1.5) / 6.5);
      const side = ((v.x - x) * sun.x + (v.z - z) * sun.z) / 3.5;
      const light = clamp(0.28 + lift * 0.42 + side * 0.34 + (rnd(series + 4, n * 4096 + k) - 0.5) * 0.45);
      list.push({ at: v.clone(), size: size * (0.8 + rnd(series + 5, n * 4096 + k) * 0.45), colour: palette[Math.round(light * 7)] });
    };
    const petals = steps(BLOSSOM_HEX[t.blossom], [0.5, 0.68, 0.84], [1.02, 0.9, 0.84]);
    const greens = steps(LEAF_HEX[t.leaf], [0.28, 0.46, 0.62], [0.82, 0.8, 0.56]);
    grown.flowers.forEach((f, k) => {
      place(bloom, f, k, 100, 0.52, 0.12, petals);
      if (k % 2) place(bloom, f, k + 1000, 110, 0.42, 0.62, petals);
    });
    grown.leaves.forEach((l, k) => place(leaf, l, k, 120, 0.46, 0.3, greens));
  });
  const flat = (list) => {
    const at = new Float32Array(list.length * 4);
    const colour = new Float32Array(list.length * 3);
    list.forEach((item, i) => {
      at.set([item.at.x, item.at.y, item.at.z, item.size], i * 4);
      colour.set([item.colour.r, item.colour.g, item.colour.b], i * 3);
    });
    return { at, colour };
  };
  return {
    wood: { position: new Float32Array(wood.position), normal: new Float32Array(wood.normal), index: new Uint32Array(wood.index) },
    bloom: flat(bloom),
    leaf: flat(leaf),
    spots,
  };
}
