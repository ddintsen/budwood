// The same region of several screenshots side by side. node scripts/crops.mjs <out.png> <cols> <cell w> <cell h> <x> <y> <image...>
// x and y are the top left of the region in the screenshots' own pixels.
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';

const [out, cols, w, h, x, y, ...files] = process.argv.slice(2);
const cell = (f) => `<div style="width:${w}px;height:${h}px;overflow:hidden"><img style="margin:-${y}px 0 0 -${x}px" src="${pathToFileURL(f)}"></div>`;
const html = `<body style="margin:0;background:#888;display:grid;grid-template-columns:repeat(${cols},${w}px);gap:4px">${files.map(cell).join('')}</body>`;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: Number(cols) * Number(w) + (Number(cols) - 1) * 4, height: 300 } });
writeFileSync(`${out}.html`, html);
await page.goto(pathToFileURL(`${out}.html`).href);
await page.waitForTimeout(400);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
