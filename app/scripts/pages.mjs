// Full-page pictures of every page, wide and phone, from a built app, with the console and sideways scroll checked.
// node scripts/pages.mjs <built folder> <out folder> [name ...]     serves the folder itself on 127.0.0.1:4618.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { serve } from '../e2e/helpers.mjs';

const [dir, out, ...only] = process.argv.slice(2);
const PORT = 4618;
const base = `http://127.0.0.1:${PORT}`;
mkdirSync(out, { recursive: true });
const server = await serve(dir, PORT);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const problems = [];
const wanted = (name) => !only.length || only.includes(name);
const SIZES = [
  { w: 1440, h: 900, dpr: 1 },
  { w: 375, h: 812, dpr: 2 },
];

async function settle(page) {
  await page.waitForSelector('html[data-ready]');
  await page.evaluate(() => document.fonts.ready);
  const scene = await page.evaluate(() => document.documentElement.classList.contains('gl') && !!document.querySelector('.scene-page') && !(innerWidth < 700 && document.querySelector('.scene.wide-only'))); // a phone plants without a scene
  if (scene) await page.waitForSelector('.scene3d:not(.ghost)', { timeout: 30000 }).catch(() => problems.push(`${page.url()}: the scene did not arrive`));
  // lazy pictures: walk down the page once, then come back
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 40));
    }
    window.scrollTo(0, 0);
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  });
  await page.waitForTimeout(scene ? 1600 : 500);
}

async function shot(page, name, size, { full = true } = {}) {
  await page.screenshot({ path: `${out}/${name}-${size.w}.png`, fullPage: full });
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (wide > 0) problems.push(`${name}-${size.w}: ${wide}px of sideways scroll`);
  console.log(`${name}-${size.w}`);
}

for (const size of SIZES) {
  const fresh = async () => {
    const context = await browser.newContext({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: size.dpr, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(`${size.w} ${page.url()}: ${m.text()}`));
    page.on('pageerror', (e) => problems.push(`${size.w} ${page.url()}: ${e.message}`));
    page.on('requestfailed', (r) => !/ERR_ABORTED/.test(r.failure()?.errorText ?? '') && problems.push(`requestfailed ${r.url()}`));
    return { context, page };
  };
  const open = async (page, path) => {
    await page.goto(`${base}${path}`);
    await settle(page);
  };

  for (const [name, path] of [
    ['home', '/'],
    ['about', '/about'],
    ['how', '/how'],
    ['journeys', '/journeys'],
    ['variety-4', '/variety/4'],
    ['garden', '/garden'],
    ['proof', '/proof'],
    ['questions', '/questions'],
    ['orchard', '/orchard'],
    ['tree-4', '/tree/4'],
    ['tree-4-pick', '/tree/4?pick=1'],
    ['plant', '/plant'],
    ['notfound', '/nowhere'],
  ]) {
    if (!wanted(name)) continue;
    const { context, page } = await fresh();
    await open(page, path);
    if (name === 'home') await shot(page, 'home-first', size, { full: false });
    await shot(page, name, size);
    if (name === 'home' && size.w < 700) {
      await page.getByRole('button', { name: 'Menu' }).click();
      await page.waitForTimeout(300);
      await shot(page, 'menu', size, { full: false });
    }
    await context.close();
  }

  if (wanted('garden-tree') || wanted('garden-empty') || wanted('variety-grafted')) {
    const { context, page } = await fresh();
    const sheet = page.locator('section.sheet');
    await open(page, '/garden?blockms=100');
    await page.locator('main').getByRole('button', { name: 'Connect wallet' }).click();
    await sheet.getByRole('heading', { name: 'Connected' }).waitFor();
    await sheet.getByRole('button', { name: 'Close' }).click();
    await page.getByText('No trees yet').waitFor();
    await page.waitForTimeout(300);
    await shot(page, 'garden-empty', size);

    await open(page, '/plant?blockms=100');
    await page.fill('#tree-name', 'Evening keeper');
    await page.getByRole('radio', { name: 'White' }).check({ force: true });
    await page.getByRole('button', { name: 'Plant', exact: true }).click();
    await sheet.getByRole('button', { name: 'Approve' }).click();
    await sheet.getByText('Done', { exact: true }).waitFor({ timeout: 20000 });
    await page.waitForTimeout(400); // the buttons finish changing colour
    await shot(page, 'sheet-done', size, { full: false });
    await sheet.getByRole('link', { name: 'Open your tree' }).click();
    await page.waitForFunction(() => /Generation [5-7] of 7/.test(document.querySelector('main').innerText), null, { timeout: 40000 });
    await page.getByRole('link', { name: 'Find a cutting' }).click();
    await page.getByRole('link', { name: /Crimson founder/ }).click();
    await page.locator('.ring').first().waitFor({ state: 'attached', timeout: 20000 });
    await page.waitForTimeout(500);
    await page.locator('.ring').nth(20).dispatchEvent('click');
    await page.getByRole('button', { name: 'Use this branch' }).click();
    await page.waitForURL(/\/graft/);
    await page.locator('.ring').first().waitFor({ state: 'attached', timeout: 20000 });
    await page.waitForTimeout(900);
    await page.locator('.ring').nth(1).dispatchEvent('click');
    await shot(page, 'graft', size, { full: false });
    await page.getByRole('button', { name: 'Graft', exact: true }).click();
    await sheet.getByRole('button', { name: 'Approve' }).click();
    await sheet.getByText('Done', { exact: true }).waitFor({ timeout: 20000 });
    await sheet.getByRole('link', { name: 'Open your tree' }).click();
    await page.locator('.tag').waitFor();
    await settle(page);
    await shot(page, 'tree-own', size);
    await open(page, '/garden?blockms=100');
    await page.getByRole('list', { name: 'Your trees' }).waitFor();
    await settle(page);
    await shot(page, 'garden-tree', size);
    await open(page, '/variety/4?blockms=100');
    await shot(page, 'variety-grafted', size);
    await context.close();
  }
}
await browser.close();
server.close();
console.log(problems.length ? [...new Set(problems)].slice(0, 30).join('\n') : 'console clean, no sideways scroll');
