// Takes every screen at 1440 and 375 for a reviewer: node scripts/review.mjs <base url> <out folder> [prefix]
// The preview is walked far enough that the orchard has trees, then each route is shot after its motion has settled.
import { chromium } from 'playwright-core';

const [base, out, prefix = 'r'] = process.argv.slice(2);
const routes = [
  ['home', '/'],
  ['orchard', '/orchard'],
  ['tree', '/tree/3'],
  ['pick', '/tree/5?pick=1'],
  ['plant', '/plant'],
  ['variety', '/variety/2'],
];
const sizes = [
  ['1440', 1440, 900, 1],
  ['375', 375, 812, 2],
];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const log = [];
for (const [tag, w, h, dpr] of sizes) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && log.push(`${tag} ${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => log.push(`${tag} pageerror: ${e.message}`));
  for (const [name, path] of routes) {
    await page.goto(`${base}${path}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('html[data-ready]');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${prefix}-${name}-${tag}.png` });
  }
  await page.close();
}
console.log(log.length ? log.join('\n') : 'console clean');
await browser.close();
