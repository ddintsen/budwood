// Walks the preview through plant and graft and takes still frames of the motion at fixed times:
// the page's animations are paused and set to a time, so every frame is exact.
// node scripts/motion.mjs <base url> <out folder> [width=1440] [height=900]
import { chromium } from 'playwright-core';

const [base, out, w = '1440', h = '900'] = process.argv.slice(2);
const wide = Number(w) >= 700;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) } });
const errors = [];
page.on('console', (m) => (['error', 'warning'].includes(m.type()) ? errors.push(m.text()) : m.text().startsWith('[stage]') && console.log(m.text())));
page.on('pageerror', (e) => errors.push(e.message));
const sheet = page.locator('section.sheet');
const frames = async (prefix, times, clip) => {
  await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
  for (const t of times) {
    await page.evaluate((ms) => document.getAnimations().forEach((a) => (a.currentTime = ms)), t);
    await page.screenshot({ path: `${out}/${prefix}-${String(t).padStart(4, '0')}.png`, clip });
  }
};

await page.goto(`${base}/plant?blockms=150`);
await page.evaluate(() => localStorage.clear());
await page.goto(`${base}/plant?blockms=150`);
await page.fill('#tree-name', 'Orchard keeper');
await page.getByRole('radio', { name: 'Violet' }).check({ force: true });
await page.getByRole('button', { name: 'Plant', exact: true }).click();
await sheet.getByRole('button', { name: 'Approve' }).click();
await sheet.getByText('Done', { exact: true }).waitFor({ timeout: 20000 });
await sheet.getByRole('link', { name: 'Open your tree' }).click();
await page.waitForSelector('svg#tree .reveal', { state: 'attached', timeout: 5000 }).catch(() => console.log('no plant reveal found'));
console.log('plant animations', await page.evaluate(() => document.getAnimations().length));
await frames('plant', [0, 250, 500, 800, 1100]);
await page.waitForFunction(() => /Generation [5-7] of 7/.test(document.querySelector('main').innerText), null, { timeout: 40000 });
await page.getByRole('link', { name: 'Find a cutting' }).click();
await page.waitForSelector('.plot');
await page.getByRole('link', { name: /Crimson founder/ }).click();
await page.locator('.ring').first().waitFor();
await page.locator('.ring').nth(30).dispatchEvent('click');
await page.getByRole('button', { name: 'Use this branch' }).click();
await page.locator('.ring').first().waitFor();
await page.locator('.ring').nth(2).dispatchEvent('click');
await page.getByRole('button', { name: 'Graft', exact: true }).click();
await sheet.getByRole('button', { name: 'Approve' }).click();
await sheet.getByText('Done', { exact: true }).waitFor({ timeout: 20000 });
await page.evaluate(() => { const t = Date.now(); Date.now = () => t; }); // the page's clock stands still: no block comes and replaces what is being photographed
await sheet.getByRole('link', { name: 'Open your tree' }).click();
await page.waitForSelector('.tag', { state: 'attached' });
console.log('tag at attach', await page.evaluate(() => document.querySelector('.tag').className + ' | ' + (document.querySelector('.tag').getAttribute('style') || '')));
await page.waitForSelector('.twine g.fresh path', { state: 'attached', timeout: 4000 }).catch(() => console.log('no fresh twine'));
const at = await page.evaluate(() => { const [x, y] = document.querySelector('.twine g.fresh path').getAttribute('d').slice(1).split('Q')[0].split(' ').map(Number); return { x, y }; });
const clip = { x: Math.max(0, at.x - 360), y: Math.max(0, at.y - 230), width: 600, height: 480 };
console.log('graft animations', await page.evaluate(() => document.getAnimations().length));
console.log('tag', await page.evaluate(() => { const t = document.querySelector('.tag'); return [t.className, getComputedStyle(t).animationName, getComputedStyle(t).animationDelay, t.getAnimations().length, t.getAttribute('style')].join(' | '); }));
await frames('graft', [100, 350, 600, 850, 1100, 1250, 1400, 1700], clip);
console.log(errors.length ? errors.join('\n') : 'console clean');
await browser.close();
