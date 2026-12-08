// Takes a screenshot of a page in the installed Chrome and prints what the console said.
// node scripts/shot.mjs <url> <out.png> [width=1440] [height=900] [--full] [--dark]
import { chromium } from 'playwright-core';

const [url, out, w = '1440', h = '900', ...flags] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: Number(w) < 700 ? 2 : 1 });
const log = [];
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && log.push(`${m.type()}: ${m.text()}`));
page.on('pageerror', (e) => log.push(`pageerror: ${e.message}`));
page.on('requestfailed', (r) => log.push(`requestfailed: ${r.url()}`));
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForSelector('html[data-ready]');
await page.waitForTimeout(900);
await page.screenshot({ path: out, fullPage: flags.includes('--full') });
console.log(log.length ? log.join('\n') : 'console clean');
await browser.close();
