// A full pass over every page and state: console, failed requests, sideways scroll, words outside the screen,
// broken pictures and small targets, at 1440 and 375, in 3D, without WebGL and with reduced motion. Then one
// planting and one graft through the preview wallet, and the pages that show them. Shots go to <out>.
//   node scripts/bugpass.mjs <build folder> <out folder> [gl,nogl,calm,record]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { serve, watch } from '../e2e/helpers.mjs';

const [dir, OUT, only = 'gl,nogl,calm,record'] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const server = await serve(dir, 4616);
const base = 'http://127.0.0.1:4616';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ROUTES = ['/', '/story', '/orchard', '/tree/4', '/tree/4?pick=1', '/tree/999', '/plant', '/graft', '/journeys', '/variety/4', '/variety/999', '/garden', '/about', '/how', '/proof', '/questions', '/nowhere'];
const THREE = ['/', '/story', '/tree/4', '/plant', '/orchard', '/about'];
const SIZES = process.env.SIZES ? JSON.parse(process.env.SIZES) : [[1440, 900], [375, 812]];
const lines = [];
const say = (s) => (lines.push(s), console.log(s));

const probe = () => {
  const vw = document.documentElement.clientWidth;
  const seen = (e) => {
    const r = e.getBoundingClientRect();
    const s = getComputedStyle(e);
    return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && !e.closest('[inert], .sr-only, [hidden], .skip, svg');
  };
  const label = (e) => (e.getAttribute('aria-label') || e.textContent || e.name || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 30);
  const controls = [...document.querySelectorAll('a[href], button, select, input:not([type=radio]):not([type=checkbox])')].filter(seen);
  const small = controls
    .filter((e) => !(e.tagName === 'A' && e.closest('p, li') && getComputedStyle(e).display === 'inline'))
    .map((e) => [e, e.getBoundingClientRect()])
    .filter(([, r]) => r.height < 24 || r.width < 24)
    .map(([e, r]) => `${label(e)} ${Math.round(r.width)}x${Math.round(r.height)}`);
  const words = [...document.querySelectorAll('h1, h2, h3, p, li, a[href], button, label')].filter(seen);
  // a row that is swiped sideways reaches past the screen on purpose
  const swiped = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (/auto|scroll/.test(getComputedStyle(a).overflowX) && a.scrollWidth > a.clientWidth) return true; return false; };
  const off = words.filter((e) => { const r = e.getBoundingClientRect(); return (r.right > vw + 1 || r.left < -1) && !swiped(e); }).map(label);
  // the words themselves must stick out: a button's hover fill is a large circle clipped on purpose
  const spills = (e) => { const range = document.createRange(); range.selectNodeContents(e); const t = range.getBoundingClientRect(); const r = e.getBoundingClientRect(); return t.right > r.right + 1 || t.left < r.left - 1; };
  const clipped = words.filter((e) => getComputedStyle(e).overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1 && spills(e)).map(label);
  const broken = [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src.slice(-40));
  const unnamed = controls.filter((e) => !label(e) && !e.labels?.length).map((e) => e.outerHTML.slice(0, 60));
  return { h1: document.querySelectorAll('h1').length, over: document.documentElement.scrollWidth - vw, small, off, clipped, broken, unnamed };
};

async function settle(page) {
  await page.waitForSelector('html[data-ready]', { timeout: 30000 }).catch(() => say('  no data-ready'));
  await page.waitForTimeout(900);
}

async function report(page, log, tag) {
  const m = await page.evaluate(probe);
  const faults = [];
  if (m.h1 !== 1) faults.push(`h1 count ${m.h1}`);
  if (m.over > 0) faults.push(`sideways ${m.over}px`);
  for (const k of ['small', 'off', 'clipped', 'broken', 'unnamed']) if (m[k].length) faults.push(`${k}: ${[...new Set(m[k])].slice(0, 4).join(' / ')}`);
  if (log.length) faults.push(`console: ${[...new Set(log)].slice(0, 3).join(' ; ').slice(0, 300)}`);
  if (faults.length) say(`BAD ${tag} | ${faults.join(' | ')}`);
  return faults.length;
}

async function sheet(name, files, cell, tall) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 800 } });
  const src = (f) => `data:image/jpeg;base64,${readFileSync(f).toString('base64')}`;
  await page.setContent(`<body style="margin:0;background:#888;display:flex;flex-wrap:wrap;gap:6px;padding:6px;font:11px sans-serif">${files.map(([f, t]) => `<figure style="margin:0;width:${cell}px"><figcaption>${t}</figcaption><div style="max-height:${tall}px;overflow:hidden"><img style="width:100%;display:block" src="${src(f)}"></div></figure>`).join('')}`);
  await page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 82, fullPage: true });
  await page.close();
}

const noGl = () => {
  const real = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    return /webgl/.test(kind) ? null : real.call(this, kind, ...rest);
  };
};

let bad = 0;
for (const mode of only.split(',').filter((m) => m !== 'record')) {
  for (const [w, h] of SIZES) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: mode === 'calm' ? 'reduce' : 'no-preference' });
    if (mode === 'nogl') await context.addInitScript(noGl);
    const page = await context.newPage();
    const log = watch(page);
    const files = [];
    for (const route of mode === 'gl' ? ROUTES : THREE) {
      log.length = 0;
      await page.goto(base + route, { waitUntil: 'load' });
      await settle(page);
      bad += await report(page, log, `${mode} ${w} ${route}`);
      const file = `${OUT}/${mode}-${w}-${route.replace(/[^a-z0-9]+/gi, '_') || 'home'}.jpg`;
      if (route === '/story') {
        const chapters = await page.locator('.chapter').count();
        for (let i = 0; i < chapters; i++) {
          await page.evaluate((n) => document.querySelectorAll('.chapter')[n].scrollIntoView({ behavior: 'instant' }), i);
          await page.waitForTimeout(mode === 'calm' ? 700 : 2200);
          const f = file.replace('.jpg', `-${i + 1}.jpg`);
          await page.screenshot({ path: f, type: 'jpeg', quality: 80 });
          files.push([f, `${route} ${i + 1}`]);
        }
        bad += await report(page, log, `${mode} ${w} ${route} scrolled`);
      } else {
        await page.screenshot({ path: file, type: 'jpeg', quality: 80, fullPage: true });
        files.push([file, route]);
      }
    }
    await sheet(`sheet-${mode}-${w}`, files, w > 700 ? 342 : 192, w > 700 ? 620 : 780);
    await context.close();
    say(`done ${mode} ${w}`);
  }
}

if (only.includes('record')) {
  for (const [w, h] of SIZES) {
    const context = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await context.newPage();
    const log = watch(page);
    const files = [];
    const panel = page.locator('section.sheet');
    const shot = async (tag, full = false) => {
      bad += await report(page, log, `record ${w} ${tag}`);
      const f = `${OUT}/record-${w}-${tag}.jpg`;
      await page.screenshot({ path: f, type: 'jpeg', quality: 80, fullPage: full });
      files.push([f, tag]);
      log.length = 0;
    };
    const approve = async (tag) => {
      await panel.getByRole('button', { name: 'Approve' }).waitFor();
      await page.waitForTimeout(500);
      await shot(`${tag}-ask`);
      await panel.getByRole('button', { name: 'Approve' }).click();
      await panel.getByText('Done', { exact: true }).waitFor({ timeout: 30000 });
      await page.waitForTimeout(500);
      await shot(`${tag}-done`);
    };
    try {
      await page.goto(`${base}/garden?blockms=120`);
      await settle(page);
      await shot('garden-closed', true);
      await page.goto(`${base}/plant?blockms=120`);
      await settle(page);
      await page.fill('#tree-name', 'My first tree');
      await shot('plant-filled', true);
      await page.getByRole('button', { name: 'Plant', exact: true }).click();
      await approve('plant');
      await panel.getByRole('link', { name: 'Open your tree' }).click();
      await page.waitForFunction(() => /Generation [3-7] of 7/.test(document.querySelector('main').innerText), null, { timeout: 40000 });
      await shot('tree-mine', true);
      await page.getByRole('link', { name: 'Find a cutting' }).click();
      await settle(page);
      await shot('orchard-pick', true);
      await page.getByRole('link', { name: /Coral founder/ }).click();
      await page.locator('.ring').first().waitFor();
      await page.locator('.ring .hit').nth(Math.floor((await page.locator('.ring').count()) / 2)).dispatchEvent('click');
      await page.waitForTimeout(600);
      await shot('donor-picked');
      await page.getByRole('button', { name: 'Graft it onto my tree' }).click();
      await page.waitForURL(/\/graft\?/);
      await page.locator('.ring').first().waitFor();
      await page.locator('.ring .hit').first().dispatchEvent('click');
      await page.waitForTimeout(600);
      await shot('graft-picked');
      await page.getByRole('button', { name: 'Graft', exact: true }).click();
      await approve('graft');
      await panel.getByRole('link').first().click();
      await settle(page);
      await shot('tree-grafted', true);
      // leave a cutting of the grafted tree with a wish, read its page, then see the table and the garden
      await page.getByRole('button', { name: 'Leave a cutting' }).click();
      await page.locator('.ring .hit').first().dispatchEvent('click');
      await page.waitForTimeout(600);
      await page.getByRole('radio', { name: 'Courage' }).check({ force: true });
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(3500);
      await shot('offer-form-top');
      await page.getByRole('button', { name: 'Leave the cutting' }).scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      await shot('offer-form-low');
      await page.getByRole('button', { name: 'Leave the cutting' }).click();
      await approve('offer');
      await panel.getByRole('link', { name: 'Open the cutting' }).click();
      await page.getByRole('heading', { name: /A cutting of/ }).waitFor();
      await settle(page);
      await shot('cutting-own', true);
      await page.goto(`${base}/orchard?blockms=120`);
      await settle(page);
      await shot('orchard-table', true);
      for (const [path, tag] of [['/garden', 'garden-mine'], ['/journeys', 'journeys-mine']]) {
        await page.locator(`a[href="${path}"]`).first().dispatchEvent('click');
        await settle(page);
        await shot(tag, true);
      }
      await page.locator('a[href="/story"]').first().dispatchEvent('click');
      await settle(page);
      for (const i of [4, 5]) {
        await page.evaluate((n) => document.querySelectorAll('.chapter')[n].scrollIntoView({ behavior: 'instant' }), i);
        await page.waitForTimeout(2600);
        await shot(`story-${i + 1}`);
      }
    } catch (error) {
      bad += 1;
      const probe = await page
        .evaluate(async () => {
          const b = [...document.querySelectorAll('button')].find((x) => /Leave the cutting/.test(x.textContent));
          if (!b) return 'no such button';
          const out = [];
          for (let i = 0; i < 6; i++) {
            const q = b.getBoundingClientRect();
            const hit = document.elementFromPoint(q.left + q.width / 2, Math.min(q.top + q.height / 2, innerHeight - 1));
            const rr = hit && hit.getBoundingClientRect();
            out.push([Math.round(q.top), Math.round(q.left), b.disabled, hit && [hit.tagName, hit.type, hit.name, hit.value, hit.closest('label')?.className, Math.round(rr.top), Math.round(rr.left), Math.round(rr.width), Math.round(rr.height), getComputedStyle(hit).position].join(' ')]);
            await new Promise((r) => setTimeout(r, 150));
          }
          return out;
        })
        .catch((e) => String(e));
      say(`probe ${JSON.stringify(probe)}`);
      say(`BAD record ${w} flow stopped at ${page.url()}: ${error.message.split('\n').slice(0, 6).join(' | ').slice(0, 700)}`);
      await shot('stopped').catch(() => {});
    }
    await sheet(`sheet-record-${w}`, files, w > 700 ? 342 : 192, w > 700 ? 620 : 780);
    await context.close();
    say(`done record ${w}`);
  }
}

say(`faulty page states: ${bad}`);
writeFileSync(`${OUT}/bugpass.txt`, lines.join('\n'));
await browser.close();
server.close();
