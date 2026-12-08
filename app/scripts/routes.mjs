// Check every route at 1440 and 375 for console errors, status, headline, logo and sideways scroll.
//   node routes.mjs <build folder | https url>
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';

const target = process.argv[2];
let base = target;
let server;
if (!target.startsWith('http')) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
  server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([\\/.])+/, '');
    let file = join(target, path || 'index.html');
    let body;
    try { body = await readFile(file); } catch { file = join(target, 'index.html'); body = await readFile(file); }
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
    res.end(body);
  }).listen(4612, '127.0.0.1');
  base = 'http://127.0.0.1:4612';
}
const routes = ['/', '/story', '/about', '/how', '/journeys', '/variety/4', '/garden', '/proof', '/questions', '/orchard', '/tree/4', '/tree/4?pick=1', '/plant', '/nowhere'];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
let bad = 0;
for (const [w, h] of [[1440, 900], [375, 812]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  let log = [];
  page.on('console', (m) => m.type() === 'error' && log.push(m.text()));
  page.on('pageerror', (e) => log.push(e.message));
  page.on('response', (r) => r.status() >= 400 && log.push(`${r.status()} ${new URL(r.url()).pathname}`));
  for (const route of routes) {
    log = [];
    const res = await page.goto(base + route, { waitUntil: 'networkidle' });
    await page.waitForSelector('html[data-ready]', { timeout: 20000 }).catch(() => log.push('no data-ready'));
    await page.waitForTimeout(400);
    const info = await page.evaluate(() => ({ h1: document.querySelector('h1')?.textContent.trim().slice(0, 44), logo: !!document.querySelector('header svg.logo'), over: document.documentElement.scrollWidth - innerWidth, font: getComputedStyle(document.querySelector('h1') || document.body).fontFamily.split(',')[0] }));
    const ok = res.status() === 200 && !log.length && info.over <= 0 && info.logo;
    if (!ok) bad += 1;
    console.log(`${ok ? 'ok ' : 'BAD'} ${w} ${route} ${res.status()} "${info.h1}" ${info.font} over=${info.over}${log.length ? ' | ' + log.slice(0, 3).join(' ; ') : ''}`);
  }
  await page.close();
}
await browser.close();
server?.close();
console.log(bad ? `${bad} bad` : 'all routes clean');
