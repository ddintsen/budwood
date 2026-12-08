// Blossom, buds and leaves as real little forms: a five-petal flower with notched, cupped petals and stamens, a
// pointed bud in its calyx, a serrated, folded, curled leaf; and where each one sits. One blossom of the data is a
// spur of flowers and buds round that point, one leaf of the data a small whorl, in that variety's colours: the
// points and colours are the tree's, the depth, the clustering and the shade inside the crown are only how it is
// shown. Pure arrays; no WebGL.
import { HEART, BLOSSOM_HEX, LEAF_HEX } from '../rules.js';
import { unit } from './depth.js';
import { LOOK } from './look.js';

const TAU = Math.PI * 2;
export const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

export const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => {
    const n = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / n, a[1] / n, a[2] / n];
  },
};

/** Area-weighted vertex normals of an indexed mesh. */
export function normalsOf(position, index) {
  const n = new Float32Array(position.length);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3;
    const b = index[i + 1] * 3;
    const c = index[i + 2] * 3;
    const ux = position[b] - position[a];
    const uy = position[b + 1] - position[a + 1];
    const uz = position[b + 2] - position[a + 2];
    const vx = position[c] - position[a];
    const vy = position[c + 1] - position[a + 1];
    const vz = position[c + 2] - position[a + 2];
    const x = uy * vz - uz * vy;
    const y = uz * vx - ux * vz;
    const z = ux * vy - uy * vx;
    for (const q of [a, b, c]) {
      n[q] += x;
      n[q + 1] += y;
      n[q + 2] += z;
    }
  }
  for (let q = 0; q < n.length; q += 3) {
    const l = Math.hypot(n[q], n[q + 1], n[q + 2]) || 1;
    n[q] /= l;
    n[q + 1] /= l;
    n[q + 2] /= l;
  }
  return n;
}

const finish = (pos, part, idx) => {
  const position = new Float32Array(pos);
  const index = new Uint16Array(idx);
  return { position, normal: normalsOf(position, index), part: new Float32Array(part), index };
};

/**
 * One open flower of radius 1 facing +z. part per vertex: x = 0 at the heart of a petal .. 1 at its tip,
 * y = 0 petal, 1 stamen filament, 2 anther; z = across a petal, -1..1.
 */
export function flowerMesh({ columns = 3, stamens = 7 } = {}) {
  const pos = [];
  const part = [];
  const idx = [];
  const us = [0.04, 0.34, 0.66, 0.88, 1];
  const vs = columns === 3 ? [-1, 0, 1] : [-1, -0.5, 0, 0.5, 1];
  for (let k = 0; k < 5; k++) {
    const a = Math.PI / 2 + (k * TAU) / 5;
    const ax = [Math.cos(a), Math.sin(a)];
    const px = [-Math.sin(a), Math.cos(a)];
    const base = pos.length / 3;
    us.forEach((u) => {
      const half = 0.5 * Math.sin(Math.PI * Math.min(u * 0.84 + 0.07, 1)) ** 0.78;
      vs.forEach((v) => {
        const notch = u > 0.8 ? (1 - Math.abs(v)) ** 1.5 * 0.24 * ((u - 0.8) / 0.2) : 0;
        const round = u > 0.9 ? Math.abs(v) * 0.14 : 0;
        const len = u - notch - round;
        const across = v * half * (u > 0.95 ? 1.12 : 1);
        const z = 0.42 * u ** 1.5 - 0.16 * u ** 4 + 0.1 * v * v * u + (k % 2 ? 0.012 : 0);
        pos.push(ax[0] * len + px[0] * across, ax[1] * len + px[1] * across, z);
        part.push(u, 0, v);
      });
    });
    const w = vs.length;
    for (let i = 0; i < us.length - 1; i++) {
      for (let j = 0; j < w - 1; j++) {
        const q = base + i * w + j;
        idx.push(q, q + w, q + 1, q + 1, q + w, q + w + 1);
      }
    }
  }
  // the heart: a low dome
  const centre = pos.length / 3;
  pos.push(0, 0, 0.13);
  part.push(0, 1, 0);
  for (let k = 0; k < 7; k++) {
    const a = (k * TAU) / 7;
    pos.push(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.05);
    part.push(0, 1, 0);
  }
  for (let k = 0; k < 7; k++) idx.push(centre, centre + 1 + k, centre + 1 + ((k + 1) % 7));
  // stamens: a filament and an anther each
  for (let k = 0; k < stamens; k++) {
    const a = (k * TAU) / stamens + 0.31 * (k % 3);
    const reach = 0.28 + 0.14 * (k % 3) * 0.5;
    const tip = [Math.cos(a) * reach, Math.sin(a) * reach, 0.34 + 0.07 * (k % 2)];
    const side = [-Math.sin(a) * 0.014, Math.cos(a) * 0.014, 0];
    const q = pos.length / 3;
    pos.push(side[0], side[1], 0.08, -side[0], -side[1], 0.08, tip[0], tip[1], tip[2]);
    part.push(0.2, 1, 0, 0.2, 1, 0, 0.8, 1, 0);
    idx.push(q, q + 1, q + 2);
    const r = 0.045;
    const t = pos.length / 3;
    pos.push(tip[0] - r, tip[1], tip[2], tip[0], tip[1] - r, tip[2] + 0.01, tip[0] + r, tip[1], tip[2], tip[0], tip[1] + r, tip[2] + 0.01, tip[0], tip[1], tip[2] + r);
    for (let n = 0; n < 5; n++) part.push(1, 2, 0);
    idx.push(t, t + 1, t + 4, t + 1, t + 2, t + 4, t + 2, t + 3, t + 4, t + 3, t, t + 4);
  }
  return finish(pos, part, idx);
}

/** A closed bud pointing along +z, length 1. part.y = 0 petal, 3 calyx. */
export function budMesh() {
  const pos = [];
  const part = [];
  const idx = [];
  const sides = 6;
  const profile = [
    [0, 0.08, 3],
    [0.14, 0.21, 3],
    [0.28, 0.24, 3],
    [0.3, 0.26, 0],
    [0.56, 0.31, 0],
    [0.82, 0.2, 0],
    [1.1, 0.01, 0],
  ];
  profile.forEach(([h, r, kind], i) => {
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * TAU + (i % 2) * 0.2;
      pos.push(Math.cos(a) * r, Math.sin(a) * r, h);
      part.push(h, kind, 0);
    }
  });
  for (let i = 0; i < profile.length - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j;
      const b = i * sides + ((j + 1) % sides);
      idx.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  return finish(pos, part, idx);
}

/** A leaf from (0,0,0) to (1,0,0), serrated, folded along its midrib and curled at the tip. part: along, across (-1..1). */
export function leafMesh() {
  const pos = [];
  const part = [];
  const idx = [];
  const xs = [0, 0.07, 0.15, 0.23, 0.31, 0.39, 0.47, 0.55, 0.63, 0.71, 0.79, 0.87, 0.94, 1];
  xs.forEach((x, i) => {
    const tooth = x > 0.14 && x < 0.96 && i % 2 ? 0.84 : 1;
    const half = 0.29 * Math.sin(Math.PI * Math.min(x ** 0.8, 1)) ** 0.78 * tooth + (x === 0 ? 0.012 : 0);
    [-1, 0, 1].forEach((v) => {
      pos.push(x + (v && tooth < 1 ? -0.025 : 0), v * half, Math.abs(v) * half * 0.46 - 0.17 * x * x);
      part.push(x, v, 0);
    });
  });
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < 2; j++) {
      const q = i * 3 + j;
      idx.push(q, q + 3, q + 1, q + 1, q + 3, q + 4);
    }
  }
  return finish(pos, part, idx);
}

/** Column-major 4x4 from a basis (x, y, z axes), a scale and a position. */
function matrix(out, o, x, y, z, s, p) {
  out.set([x[0] * s, x[1] * s, x[2] * s, 0, y[0] * s, y[1] * s, y[2] * s, 0, z[0] * s, z[1] * s, z[2] * s, 0, p[0], p[1], p[2], 1], o);
}

/** An orthonormal basis with z along n, rolled by `roll`. */
function basis(n, roll) {
  const z = v3.norm(n);
  let x = v3.cross([0, 1, 0], z);
  if (Math.hypot(...x) < 1e-3) x = v3.cross([1, 0, 0], z);
  x = v3.norm(x);
  const y = v3.cross(z, x);
  const c = Math.cos(roll);
  const s = Math.sin(roll);
  return [v3.add(v3.mul(x, c), v3.mul(y, s)), v3.add(v3.mul(y, c), v3.mul(x, -s)), z];
}

class Instances {
  constructor() {
    this.m = [];
    this.base = [];
    this.heart = [];
    this.start = [];
    this.phase = [];
    this.host = [];
  }
  push(x, y, z, s, p, base, heart, start, phase, host) {
    const m = new Float32Array(16);
    matrix(m, 0, x, y, z, s, p);
    this.m.push(m);
    this.base.push(base);
    this.heart.push(heart);
    this.start.push(start);
    this.phase.push(phase);
    this.host.push(host);
  }
  arrays(shade) {
    const count = this.m.length;
    const matrixOut = new Float32Array(count * 16);
    const base = new Float32Array(count * 3);
    const heart = new Float32Array(count * 3);
    this.m.forEach((m, i) => matrixOut.set(m, i * 16));
    this.base.forEach((c, i) => base.set(c, i * 3));
    this.heart.forEach((c, i) => heart.set(c, i * 3));
    return { count, matrix: matrixOut, base, heart, start: new Float32Array(this.start), phase: new Float32Array(this.phase), host: Int32Array.from(this.host), shade: shade ?? new Float32Array(count).fill(1) };
  }
}

/** The colours of one variety in the blue hour: petal, the heart of the flower, and its closed bud. */
function tones(c) {
  if (c === 0) return { base: hex(LOOK.blossom.white[0]), heart: hex("#e6d9a8"), bud: hex("#f6c9d2") };
  if (c === 3) return { base: hex(LOOK.blossom.crimson[0]), heart: hex("#7c0f31"), bud: hex("#b3123c") };
  if (c === 6) return { base: hex(LOOK.blossom.violet[0]), heart: hex(HEART[6]), bud: hex("#6e3fb8") };
  return { base: hex(BLOSSOM_HEX[c]), heart: hex(HEART[c]), bud: hex(BLOSSOM_HEX[c]) };
}

const REACH = 0.6; // world units: how far a neighbour still takes light from a part of the crown

/** How much light reaches every part inside the crown: neighbours above take more of the sky than those below. */
function crownShade(lists, most = 0.45) {
  const grid = new Map();
  const all = [];
  const cellOf = (v) => Math.floor(v / REACH);
  for (const list of lists) {
    for (const m of list.m) {
      const p = [m[12], m[13], m[14]];
      const key = cellOf(p[0]) * 73856093 ^ cellOf(p[1]) * 19349663 ^ cellOf(p[2]) * 83492791;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(p);
      all.push(p);
    }
  }
  const weight = all.map((p) => {
    let w = 0;
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        for (let k = -1; k <= 1; k++) {
          const cell = grid.get((cellOf(p[0]) + i) * 73856093 ^ (cellOf(p[1]) + j) * 19349663 ^ (cellOf(p[2]) + k) * 83492791);
          if (!cell) continue;
          for (const q of cell) {
            const dx = q[0] - p[0];
            const dy = q[1] - p[1];
            const dz = q[2] - p[2];
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 > 1e-6 && d2 < REACH * REACH) w += dy > 0.06 ? 1.35 : dz > 0.1 ? 1 : 0.55;
          }
        }
      }
    }
    return w;
  });
  const sorted = [...weight].sort((a, b) => a - b);
  const full = sorted[Math.floor(sorted.length * 0.9)] || 1;
  let n = 0;
  return lists.map((list) => Float32Array.from(list.m, () => 1 - most * Math.min(weight[n++] / full, 1)));
}

/**
 * Where every flower, bud and leaf is. hosts(x, y, wood) -> { i, z } of the wood a point hangs on (tree units);
 * world(x, y, z) -> a world point; startOf(segment) -> ms when that wood has grown, or -1 for no motion.
 * counts: { open, buds (per blossom of the data), leaves (per leaf of the data), scale (size of each) }.
 */
export function placeFlora(grown, { hosts, world, startOf, counts = { open: 6, buds: 2, leaves: 5, scale: 1 }, K }) {
  const flowers = new Instances();
  const buds = new Instances();
  const leaves = new Instances();
  grown.flowers.forEach((f, q) => {
    const h = hosts(f.x, f.y, f.wood);
    const p = world(f.x, f.y, h.z + (unit(q, f.wood, 12) - 0.5) * 140);
    const t = tones(grown.woods[f.wood].blossom);
    const grows = startOf(h.i);
    const spin = (-f.rot * Math.PI) / 180;
    // a blossom of the data is a spur in full bloom within .45 of its point; a bud of the data stays mostly closed
    const total = counts.open + counts.buds;
    const open = f.kind === 2 ? Math.max(1, Math.round(counts.open / 3)) : counts.open;
    for (let k = 0; k < open; k++) {
      const a = unit(q, k, 41) * TAU;
      const e = (unit(q, k, 42) - 0.5) * 2;
      const reach = k === 0 ? 0.03 : 0.1 + 0.3 * Math.pow(unit(q, k, 43), 0.9);
      const away = [Math.cos(a) * Math.sqrt(1 - e * e), e * 0.72, Math.sin(a) * Math.sqrt(1 - e * e) * 0.85];
      const at = v3.add(p, v3.mul(away, reach));
      const lean = f.kind === 1 ? [Math.cos(spin), Math.sin(spin), 0.35] : [0, 0.24, 0.78];
      const n = v3.add(v3.add(v3.mul(away, k === 0 ? 0.2 : 0.8), lean), [(unit(q, k, 44) - 0.5) * 0.7, (unit(q, k, 45) - 0.5) * 0.7, (unit(q, k, 46) - 0.5) * 0.4]);
      const [x, y, z] = basis(n, unit(q, k, 47) * TAU);
      const size = 0.17 * ([0.9, 1, 1.09][f.size] ?? 1) * (0.82 + 0.34 * unit(q, k, 48)) * counts.scale;
      const tone = 0.94 + 0.1 * unit(q, k, 49);
      flowers.push(x, y, z, size, at, t.base.map((v) => Math.min(v * tone, 1)), t.heart, grows < 0 ? -1 : grows + (q % 9) * 30 + k * 28, unit(q, k, 50) * TAU, h.i);
    }
    for (let k = 0; k < total - open; k++) {
      const a = unit(q, k, 61) * TAU;
      const away = v3.norm([Math.cos(a) * 0.8, 0.3 + unit(q, k, 62) * 0.6, Math.sin(a) * 0.8]);
      const dir = f.kind === 2 ? v3.norm(v3.add([Math.cos(spin) * 0.5, Math.sin(spin) * 0.5, 0.2], away)) : away;
      const [x, y, z] = basis(dir, 0);
      const size = (f.kind === 2 ? 0.15 : 0.11) * (0.8 + 0.4 * unit(q, k, 63)) * counts.scale;
      const at = v3.add(p, v3.mul(dir, 0.06 + 0.3 * unit(q, k, 64)));
      buds.push(x, y, z, size, at, t.bud, t.heart, grows < 0 ? -1 : grows + (q % 9) * 30, unit(q, k, 65) * TAU, h.i);
    }
  });
  grown.leaves.forEach((l, q) => {
    const h = hosts(l.x, l.y, l.wood);
    const green = hex(LEAF_HEX[grown.woods[l.wood].leaf]);
    const grows = startOf(h.i);
    const reach = (unit(q, l.wood, 2) - 0.5) * 2;
    const at = world(l.x, l.y, h.z + reach * 130);
    // the leaf of the data points as the picture draws it; the rest of its whorl lies round it
    for (let k = 0; k < counts.leaves; k++) {
      const yaw = (-l.rot * Math.PI) / 180 + (k ? (unit(q, k, 71) - 0.5) * 4.4 : 0);
      const pitch = (unit(q, k, 72) - 0.5) * 1.3 + reach * 0.5;
      const along = v3.norm([Math.cos(yaw) * Math.cos(pitch), Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch)]);
      let side = v3.cross(along, [0, 0, 1]);
      if (Math.hypot(...side) < 1e-3) side = [0, 1, 0];
      side = v3.norm(side);
      const up = v3.cross(side, along);
      const roll = (unit(q, k, 73) - 0.5) * 2.4;
      const y = v3.add(v3.mul(side, Math.cos(roll)), v3.mul(up, Math.sin(roll)));
      const spread = k ? [(unit(q, k, 74) - 0.5) * 0.46, (unit(q, k, 75) - 0.5) * 0.36, (unit(q, k, 76) - 0.5) * 0.46] : [0, 0, 0];
      const length = (l.size ? 350 : 270) * K * (k ? 0.72 + 0.42 * unit(q, k, 77) : 1.08) * counts.scale;
      const dim = 0.9 + 0.2 * unit(q, k, 78);
      leaves.push(along, y, v3.cross(along, y), length, v3.add(at, spread), green.map((v) => Math.min(v * dim, 1)), green, grows < 0 ? -1 : grows + (q % 11) * 25 + k * 30, unit(q, k, 79) * TAU, h.i);
    }
  });
  const [lit, shut, green] = crownShade([flowers, buds, leaves]);
  return { flowers: flowers.arrays(lit), buds: buds.arrays(shut), leaves: leaves.arrays(green) };
}
