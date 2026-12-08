// Keyboard, reduced motion, contrast and touch targets, checked in the preview build.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build, serve, open, watch, sheet } from './helpers.mjs';

const OUT = `${process.env.BUDWOOD_E2E_OUT ?? 'dist-e2e'}/preview-a11y`;
const PORT = 4615;
const base = `http://127.0.0.1:${PORT}`;
let server;
let browser;

test.before(async () => {
  build(OUT);
  server = await serve(OUT, PORT);
  ({ browser } = await open());
});
test.after(async () => {
  await browser?.close();
  server?.close();
});

// WCAG 2.x contrast ratio of two sRGB hex colours
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test('text and control colours reach WCAG AA on the sky, the ground and the paper', () => {
  const pairs = [
    ['ink on sky top', '#1E1512', '#74AEE0', 4.5],
    ['ink on sky', '#1E1512', '#A9D0EE', 4.5],
    ['muted on horizon', '#2E3B46', '#DCEEF8', 4.5],
    ['muted on sky top', '#2E3B46', '#74AEE0', 4.5],
    ['paper on ink', '#FFFFFF', '#1E1512', 4.5],
    ['failure on paper', '#9C1030', '#FFFFFF', 4.5],
    ['ground meta on ink', '#D9D2CD', '#1E1512', 4.5],
    ['ink on paper', '#1E1512', '#FFFFFF', 4.5],
    ['muted on horizon sky tile', '#2E3B46', '#A9D0EE', 4.5],
    // the blue hour: cream and mist on the sky stops behind words and on the ground, ink and brown on paper
    ['cream on the zenith', '#F4E7C4', '#08304A', 4.5],
    ['mist on the zenith', '#C4DADF', '#08304A', 4.5],
    ['mist on the sky behind the intro line', '#C4DADF', '#0F4C69', 4.5],
    ['cream on the ground', '#F4E7C4', '#0C1F28', 4.5],
    ['mist on the ground', '#C4DADF', '#0C1F28', 4.5],
    ['mist on the deep blue of the pages', '#C4DADF', '#0D2B3D', 4.5],
    ['ink on cream', '#1E1512', '#F4E7C4', 4.5],
    ['brown on cream', '#4A3A31', '#F4E7C4', 4.5],
  ];
  for (const [name, a, b, min] of pairs) assert.ok(ratio(a, b) >= min, `${name}: ${ratio(a, b).toFixed(2)} is under ${min}`);
});

test('keyboard: the whole plant flow works without a pointer, and focus is always visible', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const log = watch(page);
  await page.goto(`${base}/plant?blockms=120`);
  await page.waitForSelector('html[data-ready]');
  const stops = [];
  for (let i = 0; i < 16; i++) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const e = document.activeElement;
      const st = getComputedStyle(e);
      const box = e.closest('label.choice, label.swatch') ?? e;
      const sb = getComputedStyle(box);
      return { tag: e.tagName, name: e.getAttribute('aria-label') || e.innerText?.slice(0, 20) || e.id, outline: st.outlineStyle !== 'none' || sb.outlineStyle !== 'none' || e.matches('input[type=radio]:focus-visible'), body: e === document.body };
    });
    if (!stop.body) stops.push(stop);
  }
  const names = stops.map((s) => s.name.trim());
  assert.equal(names[0], 'Skip to the content');
  assert.ok(names.includes('Budwood') && names.includes('Orchard') && names.includes('Connect wallet'), names.join(' | '));
  assert.ok(stops.every((s) => s.outline), `a stop without a visible focus: ${JSON.stringify(stops.find((s) => !s.outline))}`);
  // type a name, pick with the keyboard, plant with Enter, approve with Enter
  await page.fill('#tree-name', 'Keys');
  await page.focus('#tree-name');
  await page.keyboard.press('Enter');
  await sheet(page).getByRole('button', { name: 'Approve' }).waitFor();
  await page.waitForFunction(() => document.activeElement?.textContent === 'Approve', null, { timeout: 3000 }); // focus moves into the sheet
  await page.keyboard.press('Enter');
  await sheet(page).getByText('Done', { exact: true }).waitFor({ timeout: 20000 });
  await page.keyboard.press('Escape');
  assert.equal(await sheet(page).count(), 0);
  assert.deepEqual(log, []);
  await page.close();
});

test('buttons stand clear of the words: 48 px on a wide page, 32 on a phone, never under 24', async () => {
  for (const [width, least] of [
    [1440, 48],
    [375, 32],
  ]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    for (const path of ['/', '/story', '/about', '/how', '/orchard', '/garden', '/proof', '/questions', '/tree/1', '/plant', '/variety/1', '/nowhere']) {
      await page.goto(`${base}${path}`);
      await page.waitForSelector('html[data-ready]');
      if (path === '/orchard') await page.locator('.plot').first().waitFor();
      await page.waitForTimeout(250);
      const tight = await page.evaluate((min) => {
        const out = [];
        for (const a of document.querySelectorAll('main .actions')) {
          // hidden where a tab does the job, and the workshop's bar that stays at the foot of the screen
          if (!a.getBoundingClientRect().height || getComputedStyle(a).position === 'sticky') continue;
          const top = a.getBoundingClientRect().top;
          let before = a.previousElementSibling;
          while (before && (!before.getBoundingClientRect().height || getComputedStyle(before).position === 'absolute' || getComputedStyle(before).position === 'fixed')) before = before.previousElementSibling;
          if (!before) continue;
          const space = Math.round(top - before.getBoundingClientRect().bottom);
          if (space < min - 1) out.push(`${before.textContent.slice(0, 30)}: ${space}px`);
        }
        return out;
      }, least);
      assert.deepEqual(tight, [], `${width} ${path}`);
    }
    await page.close();
  }
});

test('keyboard: branches are chosen with the arrow keys and Enter', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/tree/1?pick=1`);
  await page.locator('.ring').first().waitFor();
  await page.focus('.rings');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  assert.equal(await page.getByRole('button', { name: 'Take it as a new tree' }).isEnabled(), true);
  assert.equal(await page.locator('.ring.chosen').count(), 1);
  assert.match(await page.locator('main').innerText(), /Branch \d+ chosen/);
  await page.close();
});

test('reduced motion: no travel, a short fade only', async () => {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${base}/tree/1`);
  await page.waitForSelector('.arrive');
  const motion = await page.evaluate(() => {
    const a = getComputedStyle(document.querySelector('.arrive'));
    return { name: a.animationName, duration: a.animationDuration, transition: getComputedStyle(document.querySelector('.button')).transitionDuration };
  });
  assert.equal(motion.name, 'fade');
  assert.equal(motion.duration, '0.12s');
  assert.equal(motion.transition, '0s');
  await context.close();
});

test('phone: every control is at least 44 px tall and nothing runs off the side', async () => {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  for (const path of ['/', '/story', '/orchard', '/tree/1', '/plant', '/variety/1', '/about', '/how', '/journeys', '/garden', '/proof', '/questions', '/nowhere']) {
    await page.goto(`${base}${path}`);
    await page.waitForSelector('html[data-ready]');
    await page.waitForTimeout(300);
    const issues = await page.evaluate(() => {
      const out = [];
      for (const e of document.querySelectorAll('button, a.button, a.textlink, a.navlink, a.home-link, input[type=text], select, .choice, .varieties a, .plot a')) {
        const r = e.getBoundingClientRect();
        const min = e.matches('.textbutton') ? 0 : 44; // a button inside a sentence is exempt from the target size rule (WCAG 2.5.8)
        if (r.width && r.height < min) out.push(`${e.tagName}.${e.className} ${Math.round(r.height)}px`);
      }
      if (document.documentElement.scrollWidth > innerWidth) out.push(`scrollWidth ${document.documentElement.scrollWidth}`);
      return out;
    });
    assert.deepEqual(issues, [], `${path}: ${issues.join('; ')}`);
  }
  await page.close();
});

test('phone: the lines at the foot of a first screen sit below the buttons that stand in the ground band', async () => {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  for (const path of ['/', '/tree/1', '/tree/1?pick=1', '/plant', '/variety/1', '/nowhere']) {
    await page.goto(`${base}${path}`);
    await page.waitForSelector('html[data-ready]');
    const gap = await page.evaluate(() => {
      const actions = document.querySelector('.actions')?.getBoundingClientRect();
      const range = document.createRange();
      const lines = [...document.querySelectorAll('.strip p, .strip button')].flatMap((e) => (range.selectNodeContents(e), [...range.getClientRects()].map((r) => r.top)));
      const words = Math.max(...[...document.querySelectorAll('.screen [data-keep="text"]')].map((e) => e.getBoundingClientRect().bottom));
      return { actionsBottom: actions?.bottom ?? 0, firstLine: Math.min(...lines), stripTop: document.querySelector('.strip').getBoundingClientRect().top, actionsTop: actions?.top ?? 0, words, form: !!document.querySelector('.screen.form') };
    });
    assert.ok(gap.firstLine >= gap.actionsBottom - 1, `${path}: the foot starts at ${gap.firstLine}, buttons end at ${gap.actionsBottom}`);
    if (!gap.form) {
      assert.ok(gap.actionsTop >= gap.stripTop, `${path}: buttons start above the ground band`);
      assert.ok(gap.actionsTop - gap.words >= 24, `${path}: only ${gap.actionsTop - gap.words}px between the words and the buttons`);
    }
  }
  await page.close();
});
