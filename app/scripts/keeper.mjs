// Cuts the approved keeper sheet into five WebP poses with their anchors: node scripts/keeper.mjs
// The sheet is docs/design/assets/gnomes/keeper-sheet.png (record: docs/design/assets/gnomes.md); ffmpeg is on PATH.
// Each figure is separated by its alpha, the haze under zero alpha is replaced by the colour of the nearest edge (so
// no halo creeps in when the picture is filtered), and poses.json says where the feet, the lantern and the crop are.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SHEET = fileURLToPath(new URL('../../docs/design/assets/gnomes/keeper-sheet.png', import.meta.url));
const OUT = fileURLToPath(new URL('../src/assets/keeper/', import.meta.url));
const W = 1536;
const H = 1024;
const NAMES = ['read', 'cut', 'carry', 'tie', 'lift']; // left to right on the sheet
const SOLID = 40; // alpha above this joins pixels into one figure
const PAD = 6;
const DEEPEST = 130; // sheet px of relief the form maps can hold

const rgba = execFileSync('ffmpeg', ['-v', 'error', '-i', SHEET, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: W * H * 4 + 1024 });
if (rgba.length !== W * H * 4) throw new Error(`the sheet is not ${W}x${H}`);

// ---- figures: connected regions of solid alpha
const label = new Int32Array(W * H);
const parts = [];
const stack = [];
for (let s = 0; s < W * H; s++) {
  if (label[s] || rgba[s * 4 + 3] <= SOLID) continue;
  const id = parts.length + 1;
  const p = { id, n: 0, x0: W, x1: 0, y0: H, y1: 0 };
  label[s] = id;
  stack.push(s);
  while (stack.length) {
    const i = stack.pop();
    const x = i % W;
    const y = (i / W) | 0;
    p.n += 1;
    p.x0 = Math.min(p.x0, x);
    p.x1 = Math.max(p.x1, x);
    p.y0 = Math.min(p.y0, y);
    p.y1 = Math.max(p.y1, y);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const u = x + dx;
        const v = y + dy;
        if (u < 0 || v < 0 || u >= W || v >= H) continue;
        const j = v * W + u;
        if (!label[j] && rgba[j * 4 + 3] > SOLID) {
          label[j] = id;
          stack.push(j);
        }
      }
    }
  }
  parts.push(p);
}
const figures = parts.filter((p) => p.n > 20000).sort((a, b) => a.x0 - b.x0);
if (figures.length !== NAMES.length) throw new Error(`expected ${NAMES.length} figures, found ${figures.length}`);
// small loose pieces (twine ends, buds) go to the nearest figure; specks are dropped
const gap = (a, b) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1));
const owner = new Int32Array(parts.length + 1);
figures.forEach((f, k) => (owner[f.id] = k + 1));
for (const p of parts) {
  if (owner[p.id] || p.n < 12) continue;
  const near = figures.map((f, k) => [gap(p, f), k + 1]).sort((a, b) => a[0] - b[0])[0];
  if (near[0] < 6) owner[p.id] = near[1];
}

// ---- give each figure its soft edge: grow its region into the fainter alpha around it
const mine = new Uint8Array(W * H);
for (let i = 0; i < W * H; i++) mine[i] = owner[label[i]] ?? 0;
for (let round = 0; round < 5; round++) {
  const next = mine.slice();
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (mine[i] || !rgba[i * 4 + 3]) continue;
      next[i] = mine[i - 1] || mine[i + 1] || mine[i - W] || mine[i + W];
    }
  }
  mine.set(next);
}

mkdirSync(OUT, { recursive: true });
const poses = {};
figures.forEach((_, k) => {
  const key = k + 1;
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let i = 0; i < W * H; i++) {
    if (mine[i] !== key || rgba[i * 4 + 3] <= 8) continue;
    const x = i % W;
    const y = (i / W) | 0;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  x0 = Math.max(0, x0 - PAD);
  y0 = Math.max(0, y0 - PAD);
  x1 = Math.min(W - 1, x1 + PAD);
  y1 = Math.min(H - 1, y1 + PAD);
  const w = (x1 - x0 + 2) & ~1;
  const h = (y1 - y0 + 2) & ~1;
  const out = Buffer.alloc(w * h * 4);
  const known = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const sx = x0 + x;
      const sy = y0 + y;
      if (sx >= W || sy >= H) continue;
      const i = sy * W + sx;
      if (mine[i] !== key) continue;
      rgba.copy(out, (y * w + x) * 4, i * 4, i * 4 + 4);
      known[y * w + x] = rgba[i * 4 + 3] > 8 ? 1 : 0;
    }
  }
  // bleed the edge colour into the clear pixels around the figure
  for (let round = 0; round < 8; round++) {
    const next = known.slice();
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (known[i]) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (const j of [i - 1, i + 1, i - w, i + w]) {
          if (!known[j]) continue;
          r += out[j * 4];
          g += out[j * 4 + 1];
          b += out[j * 4 + 2];
          n += 1;
        }
        if (!n) continue;
        out[i * 4] = r / n;
        out[i * 4 + 1] = g / n;
        out[i * 4 + 2] = b / n;
        next[i] = 1;
      }
    }
    known.set(next);
  }
  // the feet: the middle of what stands on the lowest rows; the flame: the middle of the brightest warm pixels
  let bottom = 0;
  for (let y = h - 1; y >= 0 && !bottom; y--) for (let x = 0; x < w; x++) if (out[(y * w + x) * 4 + 3] > 128) bottom = y;
  let left = w, right = 0;
  for (let y = bottom - 22; y <= bottom; y++) {
    for (let x = 0; x < w; x++) {
      if (out[(y * w + x) * 4 + 3] <= 128) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
  }
  let fx = 0, fy = 0, fn = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (out[i + 3] > 200 && out[i] > 248 && out[i + 1] > 196 && out[i + 2] < 150) {
        fx += x;
        fy += y;
        fn += 1;
      }
    }
  }
  const lantern = fn > 300 ? [Math.round(fx / fn), Math.round(fy / fn)] : null;
  const file = `${NAMES[k]}.webp`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-c:v', 'libwebp', '-quality', '90', '-compression_level', '6', `${OUT}${file}`], { input: out });
  const map = form(out, w, h, lantern);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${map.w}x${map.h}`, '-i', '-', '-c:v', 'libwebp', '-lossless', '1', '-pix_fmt', 'bgra', `${OUT}${NAMES[k]}-form.webp`], { input: map.data });
  poses[NAMES[k]] = {
    w,
    h,
    foot: [Math.round((left + right) / 2), bottom + 1],
    stance: right - left,
    lantern,
  };
  console.log(`${file} ${w}x${h} foot ${poses[NAMES[k]].foot} stance ${right - left} lantern ${lantern ?? '-'} (${fn}) deepest ${map.top.toFixed(0)} ${(statSync(`${OUT}${file}`).size / 1024).toFixed(0)} + ${(statSync(`${OUT}${NAMES[k]}-form.webp`).size / 1024).toFixed(0)} KB`);
});
// how tall he stands upright, in sheet pixels: the scale every pose shares; deepest: the sheet px that red = 255 stands for
writeFileSync(`${OUT}poses.json`, `${JSON.stringify({ upright: poses.cut.foot[1] - PAD, deepest: DEEPEST, poses }, null, 2)}\n`);
console.log(`upright ${poses.cut.foot[1] - PAD}px`);

// ---- the form of a pose: how far each part stands forward of the flat sheet, and which way its surface faces.
// Red: depth (a rounded swelling from the silhouette, a little of the paint's own light and shade, and the lantern
// and beard as nearer layers). Green and blue: the x and y of the surface normal. Half the picture's size.

/** Squared distance to the nearest zero, along one line (Felzenszwalb and Huttenlocher). */
function line(f, n, d, v, z) {
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k -= 1;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k += 1;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k += 1;
    d[q] = (q - v[k]) ** 2 + f[v[k]];
  }
}
/** Distance from each pixel of the mask to the nearest pixel outside it. */
function distance(inside, w, h) {
  const sq = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) sq[i] = inside[i] ? 1e10 : 0;
  const n = Math.max(w, h);
  const f = new Float64Array(n);
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = sq[y * w + x];
    line(f, h, d, v, z);
    for (let y = 0; y < h; y++) sq[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = sq[y * w + x];
    line(f, w, d, v, z);
    for (let x = 0; x < w; x++) sq[y * w + x] = d[x];
  }
  return Float32Array.from(sq, Math.sqrt);
}
/** A box blur of radius r, twice. */
function blur(a, w, h, r) {
  let from = Float32Array.from(a);
  const to = new Float32Array(w * h);
  for (let turn = 0; turn < 4; turn++) {
    const across = turn % 2 === 0;
    const long = across ? w : h;
    const lines = across ? h : w;
    const step = across ? 1 : w;
    for (let l = 0; l < lines; l++) {
      const start = across ? l * w : l;
      const at = (k) => from[start + Math.min(Math.max(k, 0), long - 1) * step];
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += at(k);
      for (let k = 0; k < long; k++) {
        to[start + k * step] = sum / (2 * r + 1);
        sum += at(k + r + 1) - at(k - r);
      }
    }
    from = Float32Array.from(to);
  }
  return from;
}
function form(px, w, h, lantern) {
  const inside = new Uint8Array(w * h);
  const lum = new Float32Array(w * h);
  const beard = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const [r, g, b, a] = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2], px[i * 4 + 3]];
    const x = i % w;
    const y = (i / w) | 0;
    inside[i] = a > 120 && x > 0 && y > 0 && x < w - 1 && y < h - 1 ? 1 : 0;
    lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    const most = Math.max(r, g, b);
    beard[i] = inside[i] && lum[i] > 150 && (most - Math.min(r, g, b)) / most < 0.24 && y > h * 0.14 && y < h * 0.64 ? 1 : 0;
  }
  const far = distance(inside, w, h);
  const soft = blur(lum, w, h, 4);
  const hair = blur(beard, w, h, 6);
  let hgt = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (!inside[i]) continue;
    const t = Math.min(far[i] / 52, 1);
    const round = 1 - (1 - t) * (1 - t);
    let z = 52 * (0.55 * Math.sqrt(round) + 0.45 * round) * 0.9 + 0.2 * Math.min(far[i], 110);
    z += Math.max(-0.25, Math.min(0.25, (lum[i] - soft[i]) / 255)) * 16;
    z += 18 * hair[i];
    if (lantern) {
      const r = Math.hypot((i % w) - lantern[0], (((i / w) | 0) - lantern[1]) * 0.85) / 50;
      if (r < 1) z += 34 * Math.min(1, (1 - r) / 0.4);
    }
    hgt[i] = z;
  }
  hgt = blur(hgt, w, h, 2);
  // normals of that surface (x to the right, y up); carried a few pixels past the silhouette so its edge keeps them
  const nx = new Float32Array(w * h);
  const ny = new Float32Array(w * h);
  const smooth = blur(hgt, w, h, 3);
  const known = Uint8Array.from(inside);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!inside[i]) continue;
      const gx = (smooth[i + 1] - smooth[i - 1]) / 2;
      const gy = (smooth[i + w] - smooth[i - w]) / 2;
      const len = Math.hypot(gx, gy, 1);
      nx[i] = -gx / len;
      ny[i] = gy / len;
    }
  }
  for (let round = 0; round < 6; round++) {
    const next = known.slice();
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (known[i]) continue;
        const near = [i - 1, i + 1, i - w, i + w].filter((j) => known[j]);
        if (!near.length) continue;
        nx[i] = near.reduce((s, j) => s + nx[j], 0) / near.length;
        ny[i] = near.reduce((s, j) => s + ny[j], 0) / near.length;
        next[i] = 1;
      }
    }
    known.set(next);
  }
  const mw = w >> 1;
  const mh = h >> 1;
  const data = Buffer.alloc(mw * mh * 3);
  let top = 0;
  for (let y = 0; y < mh; y++) {
    for (let x = 0; x < mw; x++) {
      const four = [0, 1, w, w + 1].map((o) => y * 2 * w + x * 2 + o);
      const mean = (a) => four.reduce((s, j) => s + a[j], 0) / 4;
      const z = mean(hgt);
      top = Math.max(top, z);
      data.set([Math.round(Math.min(z / DEEPEST, 1) * 255), Math.round((mean(nx) * 0.5 + 0.5) * 255), Math.round((mean(ny) * 0.5 + 0.5) * 255)], (y * mw + x) * 3);
    }
  }
  return { w: mw, h: mh, data, top };
}
