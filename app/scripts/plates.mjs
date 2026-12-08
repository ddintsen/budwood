// Renders the tree pictures of the pages into src/assets/plates (WebP), with the app's own 3D renderer on the real GPU.
// node scripts/plates.mjs [id ...]      all of src/plates.js, or only the named entries.
// It starts its own dev server on 127.0.0.1:4617, serves scripts/plate.html and stops the server when done.
import { mkdirSync, writeFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const app = fileURLToPath(new URL('..', import.meta.url));
const out = fileURLToPath(new URL('../src/assets/plates/', import.meta.url));
const PORT = 4617;

/** The shapes of a picture: window size, device scale, and where the tree stands in it. */
const SHAPES = {
  hero: [
    { name: 'wide', width: 1440, height: 810, dpr: 1.3334, q: 0.8, frame: { cx: 0.69, gy: 0.9, h: 0.76, w: 0.5 } },
    { name: 'tall', width: 720, height: 1440, dpr: 1, q: 0.78, frame: { cx: 0.5, gy: 0.62, h: 0.42, w: 0.98, phone: 1 } },
  ],
  tile: [{ name: 'tile', width: 720, height: 900, dpr: 1, q: 0.8, frame: { cx: 0.5, gy: 0.88, h: 0.76, w: 0.9 } }],
};

const server = await createServer({ root: app, logLevel: 'error', server: { port: PORT, host: '127.0.0.1', strictPort: true } });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const problems = [];
try {
  const { PLATES } = await server.ssrLoadModule('/src/plates.js');
  const wanted = process.argv.slice(2);
  const ids = wanted.length ? wanted : Object.keys(PLATES);
  mkdirSync(out, { recursive: true });
  const press = await browser.newPage();
  for (const id of ids) {
    for (const shape of SHAPES[PLATES[id].size].filter((one) => !process.env.SHAPE || one.name === process.env.SHAPE)) {
      const context = await browser.newContext({ viewport: { width: shape.width, height: shape.height }, deviceScaleFactor: shape.dpr, reducedMotion: 'reduce' });
      const page = await context.newPage();
      page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(`${id}: ${m.text()}`));
      page.on('pageerror', (e) => problems.push(`${id}: ${e.message}`));
      const q = new URLSearchParams({ id, ...shape.frame, ...PLATES[id].place?.[shape.name] });
      await page.goto(`http://127.0.0.1:${PORT}/scripts/plate.html?${q}`);
      await page.waitForSelector('html[data-plate=ready]', { timeout: 90000 });
      const png = await page.screenshot();
      const webp = await press.evaluate(
        async ([data, quality]) => {
          const img = new Image();
          img.src = `data:image/png;base64,${data}`;
          await img.decode();
          const c = document.createElement('canvas');
          c.width = img.naturalWidth;
          c.height = img.naturalHeight;
          c.getContext('2d').drawImage(img, 0, 0);
          return c.toDataURL('image/webp', quality).split(',')[1];
        },
        [png.toString('base64'), shape.q],
      );
      const file = `${out}${id}-${shape.name}.webp`;
      writeFileSync(file, Buffer.from(webp, 'base64'));
      console.log(`${id}-${shape.name}.webp ${Math.round(statSync(file).size / 1024)} KB`);
      await context.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(problems.length ? problems.slice(0, 12).join('\n') : 'console clean');
