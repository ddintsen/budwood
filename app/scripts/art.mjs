// Prepares the generated pictures for the scene: node scripts/art.mjs
// Reads docs/design/assets/r7/src/<name>.jpg or .png and writes app/src/assets/r7/<name>.webp (and -small copies).
// Everything is done on a canvas in the installed Chrome; nothing is enlarged. What each picture is and where it came
// from: docs/design/assets/r7/SOURCES.md.
import { chromium } from 'playwright-core';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('../../docs/design/assets/r7/src/', import.meta.url));
const OUT = fileURLToPath(new URL('../src/assets/r7/', import.meta.url));

/** Runs in the page. Returns [[file name, data URL], ...]. */
async function prepare({ name, source }) {
  const clamp = (x) => Math.min(Math.max(x, 0), 1);
  const smooth = (a, b, x) => {
    const k = clamp((x - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  const image = new Image();
  image.src = source;
  await image.decode();
  const W = image.naturalWidth;
  const H = image.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const full = ctx.getImageData(0, 0, W, H).data;
  const px = Float32Array.from(full, (v) => v / 255);
  const lumaOf = (p, i) => 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2];

  const crop = (p, w, x0, y0, cw, ch) => {
    const out = new Float32Array(cw * ch * 4);
    for (let y = 0; y < ch; y++) out.set(p.subarray(((y0 + y) * w + x0) * 4, ((y0 + y) * w + x0 + cw) * 4), y * cw * 4);
    return out;
  };
  const url = (p, w, h, scale = 1, quality = 0.86) => {
    const a = document.createElement('canvas');
    a.width = w;
    a.height = h;
    const data = new ImageData(w, h);
    for (let i = 0; i < p.length; i++) data.data[i] = Math.round(clamp(p[i]) * 255);
    a.getContext('2d').putImageData(data, 0, 0);
    if (scale === 1) return a.toDataURL('image/webp', quality);
    const b = document.createElement('canvas');
    b.width = Math.round(w * Math.min(scale, 1));
    b.height = Math.round(h * Math.min(scale, 1));
    const c = b.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(a, 0, 0, b.width, b.height);
    return b.toDataURL('image/webp', quality);
  };

  /** Makes opposite edges meet: toward the edges the picture gives way to itself shifted by half. */
  const seamless = (p, w, h, axis) => {
    const out = new Float32Array(p.length);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const j = axis === 'x' ? (y * w + ((x + (w >> 1)) % w)) * 4 : (((y + (h >> 1)) % h) * w + x) * 4;
        const away = Math.abs((axis === 'x' ? (x + 0.5) / w : (y + 0.5) / h) - 0.5) * 2;
        let k = smooth(0.52, 0.9, away);
        if (k > 0 && k < 1) k = clamp((k - 0.5) * 3.2 + (lumaOf(p, j) - lumaOf(p, i)) * 2.4 + 0.5); // the lighter ridge wins, so nothing doubles
        for (let c = 0; c < 4; c++) out[i + c] = p[i + c] * (1 - k) + p[j + c] * k;
      }
    }
    return out;
  };

  /** Brings the lightness to a mean and spread, keeping each pixel's hue. */
  const level = (p, mean, spread) => {
    let m = 0;
    let n = p.length / 4;
    for (let i = 0; i < p.length; i += 4) m += lumaOf(p, i);
    m /= n;
    let v = 0;
    for (let i = 0; i < p.length; i += 4) v += (lumaOf(p, i) - m) ** 2;
    const s = Math.sqrt(v / n) || 1e-3;
    for (let i = 0; i < p.length; i += 4) {
      const l = lumaOf(p, i);
      const to = clamp((l - m) * (spread / s) + mean);
      const k = to / Math.max(l, 0.02);
      for (let c = 0; c < 3; c++) p[i + c] = clamp(p[i + c] * Math.min(k, 3));
    }
    return p;
  };

  if (name === 'bark') {
    const side = Math.min(W, H);
    let p = crop(px, W, 0, 0, side, side);
    p = level(seamless(seamless(p, side, side, 'x'), side, side, 'y'), 0.42, 0.17);
    // relief from the painting's own light and dark
    let height = new Float32Array(side * side);
    for (let i = 0; i < height.length; i++) height[i] = lumaOf(p, i * 4);
    for (let pass = 0; pass < 2; pass++) {
      const next = new Float32Array(height.length);
      for (let y = 0; y < side; y++) {
        for (let x = 0; x < side; x++) {
          let s = 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += height[((y + dy + side) % side) * side + ((x + dx + side) % side)];
          next[y * side + x] = s / 9;
        }
      }
      height = next;
    }
    const normal = new Float32Array(side * side * 4);
    const at = (x, y) => height[((y + side) % side) * side + ((x + side) % side)];
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        const dx = (at(x + 2, y) - at(x - 2, y)) * 3.2;
        const dv = (at(x, y - 2) - at(x, y + 2)) * 3.2; // up the picture is up the texture
        const n = Math.hypot(dx, dv, 1);
        normal.set([(-dx / n) * 0.5 + 0.5, (-dv / n) * 0.5 + 0.5, (1 / n) * 0.5 + 0.5, 1], (y * side + x) * 4);
      }
    }
    return [
      ['bark', url(p, side, side, 1, 0.84)],
      ['bark-small', url(p, side, side, 0.5, 0.84)],
      ['bark-normal', url(normal, side, side, 1, 0.88)],
      ['bark-normal-small', url(normal, side, side, 0.5, 0.88)],
    ];
  }

  if (name === 'ground') {
    const side = Math.min(W, H);
    let p = crop(px, W, 0, 0, side, side);
    p = level(seamless(seamless(p, side, side, 'x'), side, side, 'y'), 0.45, 0.15);
    return [
      ['ground', url(p, side, side, 1, 0.82)],
      ['ground-small', url(p, side, side, 0.5, 0.82)],
    ];
  }

  if (name === 'petal') {
    let x0 = W;
    let y0 = H;
    let x1 = 0;
    let y1 = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (lumaOf(px, (y * W + x) * 4) > 0.2) ((x0 = Math.min(x0, x)), (y0 = Math.min(y0, y)), (x1 = Math.max(x1, x)), (y1 = Math.max(y1, y)));
      }
    }
    const w = x1 - x0 + 1;
    const h = y1 - y0 + 1;
    const p = crop(px, W, x0, y0, w, h);
    const inside = [];
    for (let i = 0; i < p.length; i += 4) if (lumaOf(p, i) > 0.42) inside.push(lumaOf(p, i));
    inside.sort((a, b) => a - b);
    const low = inside[Math.floor(inside.length * 0.02)];
    const high = inside[Math.floor(inside.length * 0.98)];
    const mean = 0.56 + ((inside[inside.length >> 1] - low) / (high - low)) * 0.4;
    for (let i = 0; i < p.length; i += 4) {
      const l = lumaOf(p, i);
      const own = 0.56 + clamp((l - low) / (high - low)) * 0.4;
      const cover = smooth(0.22, 0.44, l);
      const v = mean * (1 - cover) + own * cover; // no black bleeds in at the edge
      p[i] = p[i + 1] = p[i + 2] = v;
      p[i + 3] = 1;
    }
    return [['petal', url(p, w, h, 256 / h, 0.9)]];
  }

  if (name === 'hills') {
    // two painted ranges, one above the other: each becomes its own strip with the sky keyed out
    const keyed = (p) => {
      for (let i = 0; i < p.length; i += 4) {
        const magenta = clamp((Math.min(p[i], p[i + 2]) - p[i + 1] - 0.12) / 0.45);
        p[i + 3] = 1 - magenta;
        if (magenta > 0) {
          p[i] = Math.min(p[i], p[i + 1] + 0.04);
          p[i + 2] = Math.min(p[i + 2], p[i + 1] + 0.1);
        }
        const l = lumaOf(p, i);
        p[i] = p[i + 1] = p[i + 2] = l;
      }
      return p;
    };
    // the lower range begins at its pale crest: find it column by column
    const from = Math.round(H * 0.625);
    const crest = new Int32Array(W);
    for (let x = 0; x < W; x++) {
      let y = from;
      while (y < H - 1 && !(lumaOf(px, (y * W + x) * 4) > 0.47)) y++;
      crest[x] = y;
    }
    const smoothed = Int32Array.from(crest, (_, x) => {
      const near = [];
      for (let k = -6; k <= 6; k++) near.push(crest[Math.min(Math.max(x + k, 0), W - 1)]);
      near.sort((a, b) => a - b);
      return near[6];
    });
    const top = Math.min(...smoothed) - 10;
    const farTop = Math.round(H * 0.352);
    const far = keyed(crop(px, W, 0, farTop, W, top + 6 - farTop));
    const nearH = H - top;
    const near = crop(px, W, 0, top, W, nearH);
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < nearH; y++) {
        const i = (y * W + x) * 4;
        const l = lumaOf(near, i);
        near[i] = near[i + 1] = near[i + 2] = l;
        near[i + 3] = smooth(-1.2, 1.2, y + top - smoothed[x] + 0.5);
      }
    }
    return [
      ['hills', url(far, W, top + 6 - farTop, 1, 0.9)],
      ['hills-near', url(near, W, nearH, 1, 0.9)],
      ['hills-small', url(far, W, top + 6 - farTop, 0.5, 0.9)],
      ['hills-near-small', url(near, W, nearH, 0.5, 0.9)],
    ];
  }

  if (name === 'clouds') {
    const sorted = [];
    for (let i = 0; i < px.length; i += 4) sorted.push(lumaOf(px, i));
    sorted.sort((a, b) => a - b);
    const mid = sorted[sorted.length >> 1];
    const high = sorted[Math.floor(sorted.length * 0.98)];
    const p = new Float32Array(px.length);
    for (let i = 0; i < px.length; i += 4) {
      const v = clamp(0.36 + ((lumaOf(px, i) - mid) / (high - mid || 1)) * 0.54);
      p[i] = p[i + 1] = p[i + 2] = v;
      p[i + 3] = 1;
    }
    const s = Math.min(1, 1024 / W);
    return [
      ['clouds', url(p, W, H, s, 0.86)],
      ['clouds-small', url(p, W, H, s * 0.5, 0.86)],
    ];
  }
  return [];
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
for (const name of ['clouds', 'hills', 'bark', 'petal', 'ground']) {
  const found = ['jpg', 'png'].map((ext) => ({ file: `${SRC}${name}.${ext}`, mime: ext === 'jpg' ? 'image/jpeg' : 'image/png' })).find((f) => existsSync(f.file));
  if (!found) {
    console.log(`${name}: no source picture, skipped`);
    continue;
  }
  const source = `data:${found.mime};base64,${(await readFile(found.file)).toString('base64')}`;
  for (const [out, url] of await page.evaluate(prepare, { name, source })) {
    const bytes = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
    await writeFile(`${OUT}${out}.webp`, bytes);
    console.log(`${out}.webp ${(bytes.length / 1024).toFixed(0)} KB`);
  }
}
await browser.close();
