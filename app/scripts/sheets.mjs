// Labelled contact sheets of full-page pictures, 1600 px wide at most.
// node scripts/sheets.mjs <folder of pictures> <out file.png> <picture width> <columns> <name> [name ...]
// A name is a file in the folder without ".png"; the sheet labels each picture with it. Pictures keep their order,
// each goes into the column that is shortest so far.
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const [dir, out, width, columns, ...names] = process.argv.slice(2);
const w = Number(width);
const n = Number(columns);
const GAP = 16;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-gpu'] });
const page = await browser.newPage({ viewport: { width: n * w + (n + 1) * GAP, height: 600 } });
await page.setContent(`<style>body{margin:0;padding:${GAP}px;background:#d9d9d9;font:600 14px/20px system-ui;color:#111;display:flex;gap:${GAP}px;align-items:flex-start}
.col{width:${w}px;display:flex;flex-direction:column;gap:${GAP}px}figure{margin:0}figcaption{padding-bottom:4px}img{display:block;width:${w}px}</style>${'<div class="col"></div>'.repeat(n)}`);
for (const name of names) {
  const data = readFileSync(`${dir}/${name}.png`).toString('base64');
  await page.evaluate(
    async ([label, src]) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const figure = document.createElement('figure');
      const caption = document.createElement('figcaption');
      caption.textContent = label;
      figure.append(caption, img);
      const cols = [...document.querySelectorAll('.col')];
      cols.sort((a, b) => a.offsetHeight - b.offsetHeight)[0].append(figure);
    },
    [name, `data:image/png;base64,${data}`],
  );
}
await page.screenshot({ path: out, fullPage: true });
const size = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
console.log(out, size.join('x'));
await browser.close();
