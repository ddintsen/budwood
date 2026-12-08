// The home picture a visitor sees while the 3D scene builds: the same scene, rendered by the app into a frame larger
// than the design (scene/place.js: STILL), without the words and tags. Writes poster-{wide,tall,phone}.png into
// <out>; convert them into src/assets/stills/ with scripts/poster-webp.py.
//   node scripts/poster.mjs <build folder> <out folder>
import { chromium } from 'playwright-core';
import { serve } from '../e2e/helpers.mjs';
import { STILL } from '../src/scene/place.js';

const [dir, out] = process.argv.slice(2);
const server = await serve(dir, 4617);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
// each is drawn with the quality its screens get (a width under 700 is a phone's), a little over its size
for (const [name, scale] of [['wide', 1.25], ['tall', 1.25], ['phone', 2]]) {
  const { W: width, H: height } = STILL[name];
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: 'reduce' });
  await page.addInitScript(() => (window.__stillRender = true));
  await page.goto('http://127.0.0.1:4617/');
  await page.waitForFunction(() => document.querySelector('.scene3d:not(.ghost)'), null, { timeout: 90000 });
  await page.waitForTimeout(4000);
  await page.addStyleTag({ content: `:root { --hero: ${height}px !important } body * { visibility: hidden !important } .scene3d canvas { visibility: visible !important } .scene3d::after { display: none !important }` });
  await page.waitForTimeout(1500);
  await page.locator('.scene3d canvas').screenshot({ path: `${out}/poster-${name}.png` });
  console.log(name, 'done');
  await page.close();
}
await browser.close();
server.close();
