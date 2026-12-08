// One screenshot with the console and the draw calls: node scripts/probe.mjs <url> <out.png> [width=1440] [height=900] [waitms=2500] [yawDeg]
// STILL=1 asks for reduced motion: one still frame, the same every time.
import { chromium } from 'playwright-core';
const [url, out, w = '1440', h = '900', wait = '2500', yaw] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const phone = Number(w) < 700;
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: phone ? 2 : 1, reducedMotion: process.env.STILL ? 'reduce' : 'no-preference' });
const log = [];
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && log.push(`${m.type()}: ${m.text()}`));
page.on('pageerror', (e) => log.push(`pageerror: ${e.message}`));
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForSelector('html[data-ready]');
await page.waitForTimeout(Number(wait));
if (yaw) {
  await page.evaluate((d) => { const i = document.querySelector('.turn input'); if (i) { i.value = d; i.dispatchEvent(new Event('input', { bubbles: true })); } }, yaw);
  await page.waitForTimeout(500);
}
await page.screenshot({ path: out });
console.log(await page.evaluate(() => `gl=${document.documentElement.classList.contains('gl')} canvas=${!!document.querySelector('canvas')} flat=${!!document.querySelector('svg#tree')}`));
console.log(log.length ? log.join('\n') : 'console clean');
await browser.close();
