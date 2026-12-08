// Puts several screenshots side by side in one picture. node scripts/contact.mjs <out.png> <cols> <cell width> <image...>
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
const [out, cols, cell, ...files] = process.argv.slice(2);
const html = `<body style="margin:0;background:#888;display:grid;grid-template-columns:repeat(${cols},${cell}px);gap:6px">${files.map((f) => `<img style="width:${cell}px" src="${pathToFileURL(f)}">`).join('')}</body>`;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: Number(cols) * Number(cell) + (Number(cols) - 1) * 6, height: 400 } });
writeFileSync(`${out}.html`, html);
await page.goto(pathToFileURL(`${out}.html`).href);
await page.waitForTimeout(400);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
