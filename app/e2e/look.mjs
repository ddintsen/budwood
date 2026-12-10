// Looks at the site the way a visitor does: opens the running site in the installed Chrome with a real GPU, at a wide
// and a phone size, goes screen by screen through every page and through the planting and grafting flow, saves what
// it sees and lays the shots out as contact sheets. Nothing is asserted here: the sheets are for looking at.
//
//   node e2e/look.mjs [set ...] [--base=http://127.0.0.1:4610] [--out=<folder>] [--widths=1440,375]
//
// Sets: home, chapters, bench, flow, ui. With no set named, all of them. `open` is the first screen of every chapter.
// One page at chosen screens:
//   node e2e/look.mjs one --path=/ --at=3.6,3.8,4.7 --widths=1440
// A width may be any window, as WIDTHxHEIGHT: --widths=740x240,844x390 (a short wide window, a phone on its side).
// --nogl looks through a browser that cannot draw 3D.
// The site must be running (npm run dev).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const flag = (name, fallback) => args.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=') ?? fallback;
const base = flag('base', 'http://127.0.0.1:4610');
const out = resolve(flag('out', '../docs/design/critique/world'));
const widths = flag('widths', '1440,375').split(',');
const wanted = args.filter((a) => !a.startsWith('--'));
const nogl = args.includes('--nogl'); // a browser that cannot draw 3D: the flat pictures stand in

const SIZES = {
  1440: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, cols: 2, cell: 720, per: 6 },
  375: { viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, cols: 5, cell: 280, per: 10 },
};

/** A window to look through: one of the two named sizes, or any WIDTHxHEIGHT (a short wide window, a phone on its side). */
function sizeOf(key) {
  if (SIZES[key]) return SIZES[key];
  const [width, height = 900] = String(key).split('x').map(Number);
  const cell = width / height > 2.2 ? 720 : width < 700 ? 280 : 480;
  return { viewport: { width, height }, deviceScaleFactor: 1, cols: Math.max(2, Math.floor(1450 / cell)), cell, per: width / height > 2.2 ? 12 : 9 };
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** The page as it stands once the scene has built, the flight is over and the lens has come to rest. */
async function rest(page, ms = 1500) {
  await page.waitForSelector('html[data-ready]');
  await page.waitForFunction(() => !document.documentElement.dataset.fly, null, { timeout: 15000 }).catch(() => {});
  if (nogl) return wait(ms);
  // the scene comes a moment after the words: wait until it has been laid out and its cast has been called
  await page.waitForFunction(() => globalThis.__scene?.placed && globalThis.__scene.cast().scene !== null, null, { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => globalThis.__scene?.settled?.()).catch(() => {});
  await wait(ms);
}

function looker(page, dir, set, shots) {
  let n = 0;
  const snap = async (label) => {
    const file = join(dir, `${set}-${String(++n).padStart(2, '0')}-${label.replace(/[^a-z0-9]+/gi, '-')}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 84 });
    shots.push({ file, label });
  };
  /** Opens a page and looks at the given screens of it (0 the top, 1 one screen down, 'end' the foot). */
  const visit = async (name, path, screens = [0]) => {
    await page.goto(`${base}${path}`);
    await rest(page, 2600);
    for (const s of screens) {
      await page.evaluate((k) => scrollTo({ top: k === 'end' ? document.documentElement.scrollHeight : k * innerHeight, behavior: 'instant' }), s);
      await wait(s === 0 ? 300 : 2300);
      await snap(`${name}-${s}`);
    }
  };
  return { snap, visit };
}

const sheetOf = (page) => page.locator('section.sheet');

const SETS = {
  async one({ visit }) {
    await visit('one', flag('path', '/'), flag('at', '0').split(',').map((s) => (s === 'end' ? s : Number(s))));
  },
  async open({ visit }) {
    for (const [name, path] of [['how', '/how'], ['journeys', '/journeys'], ['about', '/about'], ['proof', '/proof'], ['questions', '/questions'], ['lost', '/nowhere']]) await visit(name, path, [0]);
  },
  async home({ visit }) {
    await visit('home', '/', [0, 0.55, 1, 2, 3.2, 3.8, 4.7, 5.3, 6.1, 6.8, 7.5, 8.3, 9.2, 10.4, 'end']);
  },
  async chapters({ visit }) {
    await visit('how', '/how', [0, 1, 2, 3, 4, 'end']);
    await visit('journeys', '/journeys', [0, 1, 2, 'end']);
    await visit('about', '/about', [0, 1, 2, 'end']);
    await visit('proof', '/proof', [0, 1, 2, 'end']);
    await visit('questions', '/questions', [0, 1, 2, 'end']);
    await visit('lost', '/nowhere', [0]);
  },
  // the passages, as a visitor gets them (`?arrival` switches off the stillness a driven browser is given):
  // the first load, a link's flight through the haze, and leaving from the night at a page's end
  async flight({ snap, page }) {
    const film = async (name, times) => {
      const t0 = Date.now();
      for (const t of times) {
        const left = t - (Date.now() - t0);
        if (left > 0) await wait(left);
        await snap(`${name}-${t}`);
      }
    };
    await page.goto(`${base}/?arrival=1`, { waitUntil: 'domcontentloaded' });
    await film('load', [150, 800, 1600, 2400, 3300, 4500]);
    await rest(page, 1500);
    await page.getByRole('button', { name: 'Menu' }).click();
    await wait(700);
    page.getByRole('dialog').getByRole('link', { name: 'How it works' }).click().catch(() => {});
    await film('to-how', [120, 320, 520, 720, 950, 1200, 1500, 2100]);
    await rest(page, 1200);
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await wait(2200);
    await snap('how-night');
    page.locator('footer.fg a.fg-cta').click().catch(() => {});
    await film('from-night', [120, 320, 520, 720, 950, 1200, 1500, 2100]);
  },
  // the end of a page: night falls where the page stands, seen at steps of the footer's way into the window
  async fall({ snap, page }) {
    for (const [name, path] of flag('pages', 'home:/,tree:/tree/4,how:/how').split(',').map((p) => p.split(':'))) {
      await page.goto(`${base}${path}`);
      await rest(page, 2600);
      for (const n of [0, 0.2, 0.4, 0.55, 0.7, 0.85, 1]) {
        await page.evaluate((k) => {
          const foot = document.querySelector('footer.fg');
          scrollTo({ top: scrollY + foot.getBoundingClientRect().top - innerHeight * (1 - k), behavior: 'instant' });
        }, n);
        await wait(n === 0 ? 2300 : 1500);
        await snap(`${name}-night-${n}`);
      }
    }
  },
  async bench({ visit }) {
    await visit('orchard', '/orchard', [0, 1, 'end']);
    await visit('tree', '/tree/4', [0, 1]);
    await visit('pick', '/tree/4?pick=1', [0]);
    await visit('variety', '/variety/4', [0, 1]);
    await visit('plant', '/plant', [0, 0.8]);
    await visit('graft', '/graft', [0]);
    await visit('garden', '/garden', [0, 1]);
    await visit('cutting-none', '/cutting/99', [0]);
  },
  // a visitor plants a tree, lets it grow, grafts a branch of a founder onto it and leaves a cutting for a stranger
  async flow({ snap, page }) {
    await page.goto(`${base}/plant?blockms=120`);
    await page.evaluate(() => localStorage.clear());
    await page.goto(`${base}/plant?blockms=120`);
    await rest(page, 2200);
    await page.fill('#tree-name', 'Morning tree');
    await page.getByRole('tab', { name: 'Blossom' }).click();
    await page.getByRole('radio', { name: 'Violet' }).check();
    await wait(1600);
    await snap('plant-filled');
    await page.getByRole('button', { name: 'Plant', exact: true }).click();
    await sheetOf(page).getByRole('heading', { name: 'Approve in the preview wallet' }).waitFor();
    await wait(700);
    await snap('sheet-approve');
    await sheetOf(page).getByRole('button', { name: 'Approve' }).click();
    await sheetOf(page).getByText('Done', { exact: true }).waitFor();
    await wait(900);
    await snap('sheet-done');
    await sheetOf(page).getByRole('link', { name: 'Open your tree' }).click();
    await page.waitForURL(/\/tree\/9$/);
    await page.waitForFunction(() => /Generation [3-7] of 7/.test(document.querySelector('main').innerText), null, { timeout: 20000 });
    await rest(page, 2400);
    await snap('my-tree');
    await page.getByRole('link', { name: 'Find a cutting' }).click();
    await page.waitForURL(/\/orchard\?for=9$/);
    await rest(page, 2200);
    await snap('orchard-for');
    await page.getByRole('link', { name: /Coral founder/ }).click();
    await page.waitForURL(/\/tree\/8\?for=9$/);
    await page.locator('.ring').first().waitFor();
    await rest(page, 2200);
    const rings = await page.locator('.ring').count();
    await page.locator('.ring .hit').nth(Math.floor(rings / 2)).click();
    await wait(900);
    await snap('pick-branch');
    await page.getByRole('button', { name: 'Graft it onto my tree' }).click();
    await page.waitForURL(/\/graft\?donor=8&branch=\d+&onto=9$/);
    await page.locator('.ring').first().waitFor();
    await rest(page, 2200);
    await page.locator('.ring .hit').first().click();
    await wait(900);
    await snap('graft');
    await page.getByRole('button', { name: 'Graft', exact: true }).click();
    await sheetOf(page).getByRole('button', { name: 'Approve' }).click();
    await sheetOf(page).getByText('Done', { exact: true }).waitFor();
    await sheetOf(page).getByRole('link', { name: 'Open your tree' }).click();
    await page.waitForURL(/\/tree\/9$/);
    await page.locator('.tag').waitFor();
    await rest(page, 2600);
    await snap('grafted-tree');
    await page.evaluate(() => scrollTo({ top: innerHeight, behavior: 'instant' }));
    await wait(1800);
    await snap('grafted-tree-story');
    await page.goto(`${base}/garden`);
    await page.locator('.mine li').waitFor();
    await rest(page, 2400);
    await snap('garden-mine');
    await page.goto(`${base}/variety/8`);
    await rest(page, 2400);
    await snap('variety-travelled');
  },
  /** The pointer over the white pills: the header's and a page's own. */
  async hover({ snap, page }) {
    await page.goto(`${base}/tree/4`);
    await rest(page, 2400);
    await page.locator('header [data-wallet]').hover();
    await wait(600);
    await snap('wallet-pill');
    await page.locator('main .button.primary').first().hover();
    await wait(600);
    await snap('primary-button');
  },
  async ui({ snap, page }) {
    await page.goto(`${base}/how`);
    await rest(page, 2400);
    await page.locator('header .menu-open').click();
    await page.getByRole('dialog', { name: 'Menu' }).waitFor();
    await wait(1400);
    await snap('menu');
    await page.keyboard.press('Escape');
    await page.getByRole('dialog', { name: 'Menu' }).waitFor({ state: 'hidden' });
    await wait(600);
    await page.goto(`${base}/orchard`);
    await rest(page, 2400);
    await page.locator('header [data-wallet]').click();
    await sheetOf(page).waitFor();
    await wait(1000);
    await snap('wallet-sheet');
  },
};

/** Lays shots out on pages of one sheet each, so that a set can be looked at in a few pictures. */
async function sheets(browser, shots, size, name) {
  const page = await browser.newPage({ viewport: { width: size.cols * size.cell + (size.cols + 1) * 10, height: 600 }, deviceScaleFactor: 1 });
  const files = [];
  for (let i = 0; i * size.per < shots.length; i++) {
    const part = shots.slice(i * size.per, (i + 1) * size.per);
    const html = `<!doctype html><meta charset="utf-8"><style>
      body { margin: 0; padding: 10px; background: #14161a; font: 13px/1.3 system-ui, sans-serif; color: #c9cdd3; }
      main { display: grid; grid-template-columns: repeat(${size.cols}, ${size.cell}px); gap: 10px; }
      figure { margin: 0; } img { display: block; width: 100%; } figcaption { padding: 4px 0 2px; }
    </style><main>${part.map((s) => `<figure><img src="${pathToFileURL(s.file)}"><figcaption>${s.label}</figcaption></figure>`).join('')}</main>`;
    const src = join(out, `.sheet-${name}-${i + 1}.html`);
    writeFileSync(src, html);
    await page.goto(pathToFileURL(src).href);
    await page.evaluate(() => Promise.all([...document.images].map((im) => im.decode())));
    const file = join(out, `sheet-${name}-${i + 1}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 82, fullPage: true });
    files.push(file);
  }
  await page.close();
  return files;
}

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const said = [];
try {
  for (const width of widths) {
    const size = sizeOf(width);
    const dir = join(out, String(width));
    mkdirSync(dir, { recursive: true });
    for (const set of wanted.length ? wanted : Object.keys(SETS).filter((k) => k !== 'one' && k !== 'open')) {
      const { cols, cell, per, ...options } = size;
      const context = await browser.newContext(options);
      if (nogl) await context.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/.test(type) ? null : get.call(this, type, ...rest); };
      });
      const page = await context.newPage();
      page.on('console', (m) => m.type() === 'error' && said.push(`${width} ${set}: ${m.text()}`));
      page.on('pageerror', (e) => said.push(`${width} ${set}: ${e.message}`));
      const shots = [];
      try {
        await SETS[set]({ ...looker(page, dir, set, shots), page });
      } catch (e) {
        said.push(`${width} ${set}: stopped at shot ${shots.length + 1}: ${e.message.split('\n')[0]}`);
      }
      await context.close();
      for (const f of await sheets(browser, shots, size, `${width}-${set}`)) console.log(f);
    }
  }
} finally {
  await browser.close();
}
console.log(said.length ? `\nThe console said:\n${said.join('\n')}` : '\nThe console said nothing.');
