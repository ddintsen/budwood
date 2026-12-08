// Every screen of the preview in 3D, with the console read and the frame rate measured on the real GPU:
//   node scripts/screens.mjs <base url> <out folder> [width=1440] [height=900]
import { chromium } from 'playwright-core';
const [base, out, w = '1440', h = '900'] = process.argv.slice(2);
const phone = Number(w) < 700;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: phone ? 2 : 1 });
const log = [];
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && log.push(`${m.type()}: ${m.text()}`));
page.on('pageerror', (e) => log.push(`pageerror: ${e.message}`));

const settle = async (ms = 4200) => {
  await page.waitForSelector('html[data-ready]');
  await page.waitForTimeout(ms);
};
const frames = () =>
  page.evaluate(
    () =>
      new Promise((done) => {
        const times = [];
        let last = performance.now();
        const tick = (now) => {
          times.push(now - last);
          last = now;
          if (times.length < 150) requestAnimationFrame(tick);
          else {
            times.sort((a, b) => a - b);
            done({ median: +times[75].toFixed(1), p95: +times[142].toFixed(1), scene: globalThis.__scene?.stats() });
          }
        };
        requestAnimationFrame(tick);
      }),
  );

const shot = async (name) => {
  await page.screenshot({ path: `${out}/${name}-${w}.png` });
  console.log(name, JSON.stringify(await frames()));
};

await page.goto(`${base}/`, { waitUntil: 'networkidle' });
await settle();
await shot('home');
const go = async (path, name, ms) => {
  await page.evaluate((p) => {
    history.pushState(null, '', p);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await settle(ms);
  await shot(name);
};
await go('/tree/3', 'tree3');
await page.evaluate(() => [...document.querySelectorAll('.actions button')].find((b) => /cutting|branch/i.test(b.textContent))?.click());
await page.waitForTimeout(1500);
await shot('pick');
await go('/plant', 'plant');
await go('/orchard', 'orchard', 1500);
await go('/variety/2', 'variety');
console.log(log.length ? log.join('\n') : 'console clean');
await browser.close();
