// Bakes src/assets/r7/probe.bin, the light of the sky. Run it again after any change to the sky of look.js or to the
// painted clouds: node scripts/bake-probe.mjs   (starts its own dev server on 127.0.0.1:4617 and stops it)
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const app = fileURLToPath(new URL('..', import.meta.url));
const out = fileURLToPath(new URL('../src/assets/r7/probe.bin', import.meta.url));
// art.js imports the file this script writes: an empty one lets it load the first time
if (!existsSync(out)) writeFileSync(out, new Uint8Array(0));

const server = await createServer({ root: app, logLevel: 'error', server: { port: 4617, host: '127.0.0.1', strictPort: true } });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage();
  const log = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && log.push(m.text()));
  page.on('pageerror', (e) => log.push(e.message));
  await page.goto('http://127.0.0.1:4617/scripts/bake.html');
  await page.waitForFunction(() => window.__bake, null, { timeout: 90000 }).catch((e) => {
    throw new Error(`${e.message}\n${log.join('\n')}`);
  });
  const baked = await page.evaluate(() => window.__bake);
  const bytes = Buffer.from(baked.data, 'base64');
  writeFileSync(out, bytes);
  console.log(`probe.bin ${bytes.length} bytes, scale ${baked.scale.toFixed(4)}, from a ${baked.size} px cube with ${baked.mips} levels`);
  if (log.length) console.log(log.slice(0, 6).join('\n'));
} finally {
  await browser.close();
  await server.close();
}
