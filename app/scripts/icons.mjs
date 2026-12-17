// Draws Budwood's icons from the header's mark (src/brand.jsx): the diamond and the bud.
//   node scripts/icons.mjs [sheet.png]
// Writes public/favicon.svg, apple-touch-icon.png, icon-192.png, icon-512.png and icon-maskable-512.png.
// The tab icon uses a thicker diamond stroke for small sizes.
// The app icons are the white mark on the site's sky. With a path as the argument it also writes a sheet to look at.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const SKY = ['#1f559c', '#4a8fd6']; // the top of the site's sky, and its middle
const DIAMOND = 'M14 1.6 26.4 14 14 26.4 1.6 14Z';
const BUD = 'M14 20.4c-3.4-1.7-4.7-5-4.7-8 2.8 0 4.7 1.7 4.7 3.9 0-2.2 1.9-3.9 4.7-3.9 0 3-1.3 6.3-4.7 8Z';
const sky = (id) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SKY[0]}"/><stop offset="1" stop-color="${SKY[1]}"/></linearGradient>`;

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><defs>${sky('s')}</defs><rect width="32" height="32" rx="7" fill="url(#s)"/><g transform="translate(2 2)" fill="#fff"><path d="${DIAMOND}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><path transform="translate(14 15.6) scale(1.14) translate(-14 -16.4)" d="${BUD}"/></g></svg>\n`;

// plate: the share of the square the mark takes; round: the corner radius as a share of the side (0 = full bleed)
const app = (size, { mark = 0.6, round = 0 } = {}) => {
  const k = (size * mark) / 24.8; // the diamond is 24.8 units across
  const at = size / 2 - 14 * k;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs>${sky('s')}</defs><rect width="${size}" height="${size}" rx="${size * round}" fill="url(#s)"/><g transform="translate(${at} ${at}) scale(${k})"><path d="${DIAMOND}" fill="none" stroke="#fff" stroke-width="1.9"/><path transform="translate(14 16.4) scale(1.1) translate(-14 -16.4)" d="${BUD}" fill="#fff"/></g></svg>`;
};

const ICONS = [
  ['apple-touch-icon.png', 180, { mark: 0.6 }],
  ['icon-192.png', 192, { mark: 0.6, round: 0.22 }],
  ['icon-512.png', 512, { mark: 0.6, round: 0.22 }],
  ['icon-maskable-512.png', 512, { mark: 0.5 }],
];

const before = existsSync(`${PUBLIC}favicon.svg`) ? readFileSync(`${PUBLIC}favicon.svg`, 'utf8') : '';
writeFileSync(`${PUBLIC}favicon.svg`, favicon);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const [name, size, how] of ICONS) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block}</style>${app(size, how)}`);
  writeFileSync(`${PUBLIC}${name}`, await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } }));
}
const sheet = process.argv[2];
if (sheet) {
  const uri = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  const png = (name) => `data:image/png;base64,${readFileSync(`${PUBLIC}${name}`).toString('base64')}`;
  const old = process.argv[3] && existsSync(process.argv[3]) ? readFileSync(process.argv[3], 'utf8') : before;
  const tabs = (svg) => ['#dfe3e8', '#ffffff', '#202124', '#35363a'].map((bg) => `<span style="background:${bg}">${[16, 32, 64].map((s) => `<img width="${s}" height="${s}" src="${uri(svg)}">`).join('')}</span>`).join('');
  await page.setViewportSize({ width: 1180, height: 420 });
  await page.setContent(`<style>body{margin:0;padding:16px;background:#8a8f98;font:12px sans-serif;display:grid;gap:14px}span{display:inline-flex;gap:14px;align-items:center;padding:14px;margin-right:10px}div{display:flex;gap:18px;align-items:center}img{display:block}</style>
    <div>${tabs(old)}</div><div>${tabs(favicon)}</div>
    <div>${ICONS.map(([name]) => `<img height="150" src="${png(name)}">`).join('')}<img height="150" src="data:image/jpeg;base64,${readFileSync(`${PUBLIC}og.jpg`).toString('base64')}"></div>`);
  writeFileSync(sheet, await page.screenshot({ type: 'jpeg', quality: 88 }));
}
await browser.close();
console.log(`favicon.svg and ${ICONS.length} app icons written${sheet ? `, sheet ${sheet}` : ''}`);
