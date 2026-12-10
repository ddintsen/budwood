// Pictures rendered from the story's own scene, keeper and trees and all:
//   node scripts/pictures.mjs stills   the screens a browser without 3D shows: src/assets/stills/
//   node scripts/pictures.mjs night    the footer's night orchard, wide and tall: src/assets/nursery/
//   node scripts/pictures.mjs launch   the two launch pictures: docs/launch/
//   node scripts/pictures.mjs          stills and launch (not night, which is made from a settled page)
// It builds the app first (into BUDWOOD_PICTURES_OUT, or the system's temporary folder) and asks for reduced motion,
// so each picture is the same every time. Needs the installed Chrome with a GPU. After new stills, build again.
import { mkdirSync, writeFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { build, serve } from '../e2e/helpers.mjs';

const what = process.argv[2] ?? 'all';
const out = process.env.BUDWOOD_PICTURES_OUT ?? join(tmpdir(), 'budwood-pictures');
const PORT = 4618;
const STILLS = fileURLToPath(new URL('../src/assets/stills/', import.meta.url));
const LAUNCH = fileURLToPath(new URL('../../docs/launch/', import.meta.url));
const NURSERY = fileURLToPath(new URL('../src/assets/nursery/', import.meta.url));
const BARE = 'header, .skip, .foot, .story > :not(.story-stage), .story-twine { visibility: hidden !important; }';

if (!process.env.SKIP_BUILD) build(out);
const server = await serve(out, PORT);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const problems = [];

async function story(viewport, scale, held = null) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale, reducedMotion: 'reduce', isMobile: viewport.width < 700, hasTouch: viewport.width < 700 });
  if (held) await context.addInitScript((h) => (window.budwoodHeld = h), held);
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  await page.goto(`http://127.0.0.1:${PORT}/story`, { waitUntil: 'networkidle' });
  await page.waitForSelector('main[data-stage=ready]', { timeout: 60000 });
  await page.waitForTimeout(12000); // the trees are raised one after another
  return { context, page };
}
const to = async (page, i, wait = 2200) => {
  await page.evaluate((k) => scrollTo({ top: document.querySelectorAll('.chapter')[k].getBoundingClientRect().top + scrollY, behavior: 'instant' }), i);
  await page.waitForTimeout(wait);
};
const generation = async (page, g) => {
  await page.evaluate((v) => {
    const input = document.querySelector('.ch-rise input[type=range]');
    input.value = String(v);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, g);
  await page.waitForTimeout(900);
};

async function stills() {
  mkdirSync(STILLS, { recursive: true });
  const press = await browser.newPage(); // turns a screenshot into WebP
  const webp = async (png, file) => {
    const url = await press.evaluate(async (data) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      return c.toDataURL('image/webp', 0.8);
    }, png.toString('base64'));
    writeFileSync(`${STILLS}${file}.webp`, Buffer.from(url.split(',')[1], 'base64'));
    console.log(`${file}.webp ${(statSync(`${STILLS}${file}.webp`).size / 1024).toFixed(0)} KB`);
  };
  for (const [kind, viewport, scale] of [['wide', { width: 1440, height: 900 }, 1], ['narrow', { width: 375, height: 812 }, 1.5]]) {
    const { context, page } = await story(viewport, scale);
    await page.addStyleTag({ content: BARE });
    for (const scene of [0, 1, 2, 3, 4, 5]) {
      await to(page, scene);
      if (scene !== 2) {
        await webp(await page.screenshot(), `${kind}-${scene}`);
        continue;
      }
      for (let g = 1; g <= 7; g++) {
        await generation(page, g);
        await webp(await page.screenshot(), `${kind}-2-${g}`);
      }
    }
    await context.close();
  }
  await press.close();
}

// ---- the footer's night orchard: the live scene of the page's end, still (reduced motion), without the words on it
async function night() {
  const press = await browser.newPage();
  for (const [kind, viewport, scale, size] of [['tall', { width: 375, height: 812 }, 1.5, null], ['wide', { width: 1600, height: 900 }, 1, null]]) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: scale, reducedMotion: 'reduce', isMobile: viewport.width < 700, hasTouch: viewport.width < 700 });
    const page = await context.newPage();
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
    await page.goto(`http://127.0.0.1:${PORT}/garden`, { waitUntil: 'networkidle' });
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await page.waitForSelector('.night.live', { timeout: 60000 });
    await page.waitForTimeout(9000);
    await page.addStyleTag({ content: '.fg > :not(.night), .bw-head, .tabbar, .night::after { visibility: hidden !important; } .night-still { display: none !important; }' });
    await page.waitForTimeout(300);
    const box = await page.locator('.night').boundingBox();
    const whole = await page.screenshot();
    if (process.env.DEBUG_NIGHT) writeFileSync(join(out, `night-${kind}-whole.png`), whole);
    const png = await page.screenshot({ clip: { x: Math.round(box.x), y: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.height) } });
    if (process.env.DEBUG_NIGHT) console.log(kind, JSON.stringify(box), png.length);
    const url = await press.evaluate(async (data) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      return c.toDataURL('image/webp', 0.8);
    }, png.toString('base64'));
    writeFileSync(`${NURSERY}night-${kind}.webp`, Buffer.from(url.split(',')[1], 'base64'));
    console.log(`night-${kind}.webp ${(statSync(`${NURSERY}night-${kind}.webp`).size / 1024).toFixed(0)} KB`);
    await context.close();
  }
  await press.close();
}

// ---- the launch pictures: the keeper tying a tag beside the young tree, the wordmark and two lines
const SHOOT = [19, -1];
const LAUNCHES = [
  {
    file: 'budwood-1600x900.png',
    size: { width: 1600, height: 900 },
    held: { gen: 5, keeper: { pose: 'tie', at: [17.2, 4] }, frame: { kx: 0.6, ky: 0.93, kh: 0.42, py: 0.6 }, key: SHOOT, pool: [17.4, 5, 0.95], exposure: 1.04 },
    css: `.say { left: 88px; top: 72px; } .say .logo { width: 232px; } .say h1 { margin-top: 112px; font-size: 92px; line-height: 92px; } .say p { margin-top: 40px; font-size: 38px; line-height: 48px; }
      .say::before { inset: -200px -260px -220px -240px; }`,
    lines: ['Leave something', 'that keeps', 'growing.'],
    second: ['Take a cutting.', 'Leave one for a stranger.'],
  },
  {
    file: 'budwood-1080x1350.png',
    size: { width: 1080, height: 1350 },
    held: { gen: 4, keeper: { pose: 'tie', at: [17.2, 5] }, frame: { kx: 0.4, ky: 0.94, kh: 0.31, py: 0.7 }, key: SHOOT, pool: [17.4, 6, 0.95], exposure: 1.04 },
    css: `.say { left: 72px; right: 72px; top: 64px; } .say .logo { width: 220px; } .say h1 { margin-top: 44px; font-size: 94px; line-height: 96px; } .say p { margin-top: 28px; font-size: 40px; line-height: 50px; }
      .say::before { inset: -64px -72px auto; height: 540px; background: linear-gradient(rgba(5, 24, 38, 0.86), rgba(5, 24, 38, 0.74) 70%, rgba(5, 24, 38, 0)); }`,
    lines: ['Leave something', 'that keeps growing.'],
    second: ['Take a cutting. Leave one for a stranger.'],
  },
];

async function launch() {
  mkdirSync(LAUNCH, { recursive: true });
  for (const l of LAUNCHES) {
    const { context, page } = await story(l.size, 1, l.held);
    await to(page, 3, 3000);
    await page.evaluate(({ lines, second }) => {
      const say = document.createElement('div');
      say.className = 'say';
      const logo = document.querySelector('header .logo').cloneNode(true);
      const h1 = document.createElement('h1');
      h1.innerHTML = lines.join('<br>');
      const p = document.createElement('p');
      p.innerHTML = second.join('<br>');
      say.append(logo, h1, p);
      document.body.append(say);
    }, l);
    await page.addStyleTag({
      content: `${BARE}
        .say { position: fixed; z-index: 10; isolation: isolate; color: #f4e7c4; text-shadow: 0 2px 22px rgba(4, 20, 30, 0.75); }
        .say::before { content: ''; position: absolute; z-index: -1; background: radial-gradient(closest-side, rgba(5, 24, 38, 0.8), rgba(5, 24, 38, 0.55) 55%, rgba(5, 24, 38, 0)); }
        .say .logo { display: block; height: auto; color: #f4e7c4; visibility: visible; }
        .say h1 { font-family: var(--display); font-weight: 700; letter-spacing: -0.028em; }
        .say p { font-family: var(--display); font-weight: 600; letter-spacing: -0.008em; }
        ${l.css}`,
    });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${LAUNCH}${l.file}` });
    console.log(`${l.file} ${(statSync(`${LAUNCH}${l.file}`).size / 1024).toFixed(0)} KB`);
    await context.close();
  }
}

try {
  if (what === 'night') await night();
  else {
    if (what !== 'launch') await stills();
    if (what !== 'stills') await launch();
  }
} finally {
  await browser.close();
  server.close();
}
if (problems.length) {
  console.error([...new Set(problems)].join('\n'));
  process.exit(1);
}
