// Textures made in the browser, so nothing is downloaded and nothing needs a licence: bark with long furrows and
// the short pale lenticels of cherry and plum, and twisted fibre for the raffia. Each is a detail map centred on
// mid grey (the material colours it) and a normal map from the same height field. All tile in both directions.
import { DataTexture, RGBAFormat, UnsignedByteType, RepeatWrapping, LinearMipmapLinearFilter, LinearFilter } from 'three';
import { unit } from './depth.js';

/** Value noise that repeats every px by py cells. */
export function periodic(px, py, seed) {
  const grid = new Float32Array(px * py);
  for (let j = 0; j < py; j++) for (let i = 0; i < px; i++) grid[j * px + i] = unit(i, j, seed);
  const s = (t) => t * t * (3 - 2 * t);
  return (u, v) => {
    const x = (((u * px) % px) + px) % px;
    const y = (((v * py) % py) + py) % py;
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = s(x - i);
    const fy = s(y - j);
    const i1 = (i + 1) % px;
    const j1 = (j + 1) % py;
    const a = grid[j * px + i] + (grid[j * px + i1] - grid[j * px + i]) * fx;
    const b = grid[j1 * px + i] + (grid[j1 * px + i1] - grid[j1 * px + i]) * fx;
    return a + (b - a) * fy;
  };
}

function texture(data, w, h) {
  const t = new DataTexture(data, w, h, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** A detail map and a normal map from a function (u, v) -> [height 0..1, shade 0..1]. */
export function maps(w, h, strength, f) {
  const height = new Float32Array(w * h);
  const shade = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const [z, s] = f(i / w, j / h);
      height[j * w + i] = z;
      shade[j * w + i] = s;
    }
  }
  const detail = new Uint8Array(w * h * 4);
  const normal = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const q = j * w + i;
      const c = Math.max(0, Math.min(255, Math.round(shade[q] * 255)));
      detail.set([c, c, c, 255], q * 4);
      const dx = (height[j * w + ((i + 1) % w)] - height[j * w + ((i + w - 1) % w)]) * strength;
      const dy = (height[((j + 1) % h) * w + i] - height[((j + h - 1) % h) * w + i]) * strength;
      const n = Math.hypot(dx, dy, 1);
      normal.set([Math.round((-dx / n) * 127 + 128), Math.round((-dy / n) * 127 + 128), Math.round((1 / n) * 127 + 128), 255], q * 4);
    }
  }
  return { map: texture(detail, w, h), normalMap: texture(normal, w, h) };
}

/** Bark: 0.42 world units across (u), 0.84 along (v). */
export function barkMaps(size = 256) {
  const warp = periodic(6, 10, 1);
  const furrow = periodic(11, 4, 2);
  const fine = periodic(48, 96, 3);
  const grain = periodic(110, 220, 4);
  const blotch = periodic(5, 9, 5);
  // lenticels: short horizontal slits, each in its own cell of a lattice
  const cols = 7;
  const rows = 22;
  const slits = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      if (unit(i, j, 7) < 0.45) continue;
      slits.push({ u: (i + unit(i, j, 8)) / cols, v: (j + 0.2 + 0.6 * unit(i, j, 9)) / rows, w: 0.03 + 0.09 * unit(i, j, 10), t: 0.0035 + 0.004 * unit(i, j, 11) });
    }
  }
  const wrap = (d) => d - Math.round(d);
  return maps(size, size * 2, 3.4, (u, v) => {
    const w = warp(u, v) - 0.5;
    const ridge = Math.abs(furrow(u + w * 0.16, v + w * 0.05) * 2 - 1); // 0 in a furrow
    const f = fine(u, v + w * 0.04);
    const g = grain(u, v);
    let z = Math.min(ridge * 2.2, 1) * 0.62 + f * 0.26 + g * 0.12;
    let s = 0.34 + Math.min(ridge * 2, 1) * 0.2 + (f - 0.5) * 0.18 + (g - 0.5) * 0.1 + (blotch(u, v) - 0.5) * 0.22;
    for (const l of slits) {
      const du = Math.abs(wrap(u - l.u)) / l.w;
      const dv = Math.abs(wrap(v - l.v + w * 0.01)) / l.t;
      const d = du * du + dv * dv;
      if (d < 1) {
        const k = 1 - d;
        z += k * 0.3;
        s += Math.min(k * 2.4, 1) * 0.3;
      }
    }
    return [z, s];
  });
}

/** Raffia fibre: fine streaks along u. */
export function fibreMaps(size = 128) {
  const a = periodic(6, 40, 21);
  const b = periodic(12, 90, 22);
  const c = periodic(64, 64, 23);
  return maps(size, size, 1.6, (u, v) => {
    const x = a(u, v + u * 0.15) * 0.55 + b(u, v + u * 0.25) * 0.35 + c(u, v) * 0.1;
    return [x, 0.46 + (x - 0.5) * 0.75];
  });
}
