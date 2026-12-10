// The preview build, end to end in a browser: plant, graft, prune with the preview wallet, and every wallet state.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { build, serve, open, watch, sheet } from './helpers.mjs';

const OUT = process.env.BUDWOOD_E2E_OUT ? `${process.env.BUDWOOD_E2E_OUT}/preview` : new URL('../dist-e2e/preview', import.meta.url).pathname.slice(1);
const PORT = 4613;
const base = `http://127.0.0.1:${PORT}`;
let server;
let browser;
let context;

test.before(async () => {
  build(OUT);
  server = await serve(OUT, PORT);
  ({ browser, context } = await open());
});
test.after(async () => {
  await browser?.close();
  server?.close();
});

async function fresh(path) {
  const page = await context.newPage();
  const log = watch(page);
  await page.goto(`${base}${path}`);
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${base}${path}`);
  await page.waitForSelector('html[data-ready]');
  return { page, log };
}

test('the home page tells the truth about itself in its footer', async () => {
  const { page, log } = await fresh('/');
  assert.match(await page.locator('h1').innerText(), /Leave something\s+that keeps\s+growing\./);
  const foot = (await page.locator('footer').innerText()).replace(/\s+/g, ' ');
  assert.match(foot, /Gnome Tavern hackathon entry on DoraHacks/);
  assert.match(foot, /Preview build: computed in this browser, not on a chain\./);
  assert.doesNotMatch(await page.locator('body').innerText(), /on chain/i);
  assert.deepEqual(log, []);
  await page.close();
});

test('the home page is one flight: five stops, five marks on the rail, the eight wishes as focusable dots', async () => {
  const { page, log } = await fresh('/');
  assert.equal(await page.locator('.fly .fx').count(), 5);
  assert.equal(await page.locator('.fly h2').count(), 4, 'the clouds, the gate, the pictures, the sentence');
  assert.equal(await page.locator('nav.rail a').count(), 5);
  assert.equal(await page.locator('.whyte-dots li').count(), 8);
  assert.equal(await page.locator('.whyte-dots li[tabindex="0"]').count(), 8, 'each wish can be reached by keyboard and by tap');
  assert.equal(await page.locator('a.frame[href^="/how"]').count(), 4, 'every picture leads to its words');
  // a keyboard that reaches a link further along the flight is carried there
  await page.locator('.say-go').focus();
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.fx-say')).opacity) > 0.9, null, { timeout: 5000 });
  assert.deepEqual(log, []);
  await page.close();
});

test('plant, wait for a cutting, graft from a founder, prune: every state on the way', async () => {
  const { page, log } = await fresh('/plant?blockms=120');
  await page.fill('#tree-name', 'Test tree');
  await page.getByRole('tab', { name: 'Blossom' }).click();
  await page.getByRole('radio', { name: 'Violet' }).check();
  await page.getByRole('button', { name: 'Plant', exact: true }).click();
  // not connected yet: the wallet connects first and the request goes on by itself
  await sheet(page).getByRole('heading', { name: 'Approve in the preview wallet' }).waitFor();
  assert.match(await sheet(page).innerText(), /Approve in the preview wallet/);
  assert.match(await sheet(page).innerText(), /Plant Test tree/);
  await sheet(page).getByRole('button', { name: 'Approve' }).click();
  await sheet(page).getByText('Done', { exact: true }).waitFor();
  await sheet(page).getByRole('link', { name: 'Open your tree' }).click();
  await page.waitForURL(/\/tree\/9$/);
  await page.locator('h1', { hasText: 'Test tree' }).waitFor(); // the page reads the chain first
  assert.equal(await page.locator('h1').textContent(), 'Test tree'); // set in capitals on the page
  assert.match(await page.locator('main').innerText(), /Your tree/);

  // a sapling cannot graft: it reaches generation 3 after eight blocks (about a second at this speed)
  await page.waitForFunction(() => /Generation [3-7] of 7/.test(document.querySelector('main').innerText), null, { timeout: 15000 });
  await page.getByRole('link', { name: 'Find a cutting' }).click();
  await page.waitForURL(/\/orchard\?for=9$/);
  await page.getByRole('link', { name: /Coral founder/ }).click();
  await page.waitForURL(/\/tree\/8\?for=9$/);
  await page.locator('.ring').first().waitFor();
  const branches = await page.locator('.ring').count();
  assert.ok(branches > 10, `a grown founder offers ${branches} branches`);
  assert.equal(await page.getByRole('button', { name: 'Graft it onto my tree' }).isDisabled(), true);
  await page.locator('.ring .hit').nth(Math.floor(branches / 2)).click();
  await page.getByRole('button', { name: 'Graft it onto my tree' }).click();
  await page.waitForURL(/\/graft\?donor=8&branch=\d+&onto=9$/);
  await page.locator('.ring').first().waitFor();
  assert.equal(await page.getByRole('button', { name: 'Graft', exact: true }).isDisabled(), true);
  await page.locator('.ring .hit').first().click();
  await page.getByRole('button', { name: 'Graft', exact: true }).click();
  assert.match(await sheet(page).innerText(), /Graft branch \d+ of Coral founder onto Test tree/);
  await sheet(page).getByRole('button', { name: 'Approve' }).click();
  await sheet(page).getByText('Done', { exact: true }).waitFor();
  await sheet(page).getByRole('link', { name: 'Open your tree' }).click();
  await page.waitForURL(/\/tree\/9$/);
  await page.locator('.tag').waitFor();
  assert.match(await page.locator('.tag').first().innerText(), /Coral graft\s+From Coral founder, tree 8, bound in generation \d/);
  assert.match(await page.locator('main').innerText(), /carries 1 cutting/);

  // the variety page of the donor lists the tree that carries its cutting, as a stop on its path
  await page.goto(`${base}/variety/8`);
  await page.getByRole('link', { name: 'Test tree' }).waitFor();
  assert.match(await page.locator('main').innerText(), /grows on 1 tree and 1 grafted limb/);
  assert.equal(await page.locator('.path li').count(), 2);
  assert.match(await page.locator('.path li').nth(1).innerText(), /Tree 9, where a limb of tree 8 was bound at block \d+\./);

  // the journeys count it, and the garden says where your wood came from
  await page.goto(`${base}/journeys`);
  await page.locator('.varieties li').nth(8).waitFor();
  assert.match(await page.locator('.varieties li').nth(7).innerText(), /Coral founder[\s\S]*On 1 tree and 1 grafted limb\./i);
  const untravelled = await page.locator('.varieties li').nth(8).innerText();
  assert.match(untravelled, /^Test tree/);
  assert.doesNotMatch(untravelled, /\bon \d/i, 'wood that has not travelled says nothing about where it went');
  await page.goto(`${base}/garden`);
  await page.locator('.mine li').waitFor();
  assert.match(await page.locator('.mine li').innerText(), /Test tree[\s\S]*Generation \d of 7\.[\s\S]*Carries wood from Coral founder\./);

  // prune
  await page.goto(`${base}/tree/9`);
  await page.getByRole('button', { name: 'Prune the newest cutting' }).click();
  await sheet(page).getByRole('button', { name: 'Approve' }).click();
  await sheet(page).getByText('Done', { exact: true }).waitFor();
  await sheet(page).getByRole('button', { name: 'Close' }).click();
  await page.waitForFunction(() => !document.querySelector('.tag'));
  assert.deepEqual(log, []);
  await page.close();
});

test('a gift between two growers: leave with a wish, accept by link, the table rule, your line while you were away', async () => {
  const { page, log } = await fresh('/plant?blockms=100');
  const approve = async (title) => {
    await sheet(page).getByRole('heading', { name: 'Approve in the preview wallet' }).waitFor();
    if (title) assert.match(await sheet(page).innerText(), title);
    await sheet(page).getByRole('button', { name: 'Approve' }).click();
    await sheet(page).getByText('Done', { exact: true }).waitFor();
  };
  // grower A raises a seedling and waits for it to be old enough to give a cutting
  await page.fill('#tree-name', 'Giver');
  await page.getByRole('button', { name: 'Plant', exact: true }).click();
  await approve(/Plant Giver/);
  await sheet(page).getByRole('link', { name: 'Open your tree' }).click();
  await page.waitForURL(/\/tree\/9$/);
  await page.waitForFunction(() => /Generation [3-7] of 7/.test(document.querySelector('main').innerText), null, { timeout: 15000 });
  // one seedling per address: planting again is closed
  await page.goto(`${base}/plant?blockms=100`);
  await page.getByRole('heading', { name: 'You have raised your seedling' }).waitFor();
  // the first visit to the garden writes down where the orchard stood
  await page.goto(`${base}/garden?blockms=100`);
  await page.getByText(/This is your first look here/).waitFor();

  // A leaves a cutting on the table, with a wish
  await page.goto(`${base}/tree/9?blockms=100`);
  await page.getByRole('button', { name: 'Leave a cutting' }).click();
  await page.locator('.ring .hit').nth(2).click();
  assert.equal(await page.getByRole('button', { name: 'Leave the cutting' }).isDisabled(), true, 'a wish is needed');
  await page.getByRole('radio', { name: 'Courage' }).check();
  await page.getByRole('radio', { name: 'One address' }).check();
  await page.fill('#leave-to', 'not an address');
  await page.getByRole('button', { name: 'Leave the cutting' }).click();
  assert.match(await page.locator('#leave-help').innerText(), /not an address/);
  assert.equal(await sheet(page).count(), 0, 'a bad address never reaches the wallet');
  await page.getByRole('radio', { name: 'Whoever comes next' }).check();
  await page.getByRole('button', { name: 'Leave the cutting' }).click();
  await approve(/Leave branch \d+ of Giver on the table, with the wish “courage”/);
  await sheet(page).getByRole('link', { name: 'Open the cutting' }).click();
  await page.waitForURL(/\/cutting\/1$/);
  assert.match(await page.locator('main').innerText(), /A cutting of Giver[\s\S]*Left by preview-wallet[\s\S]*for whoever comes next[\s\S]*“courage”/);
  assert.equal(await page.getByRole('button', { name: 'Withdraw the cutting' }).count(), 1);
  assert.equal(await page.getByRole('button', { name: 'Copy the link' }).count(), 1);
  // the table lists it
  await page.goto(`${base}/orchard?blockms=100`);
  await page.locator('.on-table .plot').waitFor();
  assert.match(await page.locator('.on-table').innerText(), /1 cutting lies here[\s\S]*Giver[\s\S]*courage/);

  // switch to grower B and accept it from its link
  const switchTo = async (who) => {
    await page.locator('header [data-wallet]').click();
    await sheet(page).getByRole('button', { name: new RegExp(`Switch to Preview grower ${who}`) }).click();
    await page.keyboard.press('Escape');
    await page.waitForFunction((w) => document.querySelector('header [data-wallet]').innerText.includes(`Preview grower ${w}`), who);
  };
  await switchTo('B');
  await page.goto(`${base}/cutting/1?blockms=100`);
  await page.getByRole('button', { name: 'Accept the cutting' }).click();
  await approve(/Accept branch \d+ of Giver, with the wish “courage”/);
  await sheet(page).getByRole('link', { name: 'Open your tree' }).click();
  await page.waitForURL(/\/tree\/10$/);
  assert.match(await page.locator('main').innerText(), /Your tree[\s\S]*A gift from preview-wallet[\s\S]*“courage”/);
  await page.goto(`${base}/cutting/1?blockms=100`);
  await page.getByText(/ccepted at block/).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Accept the cutting' }).count(), 0);

  // A leaves a second cutting, and reads its line: while it was away, B took the first
  await switchTo('A');
  await page.goto(`${base}/tree/9?blockms=100`);
  await page.getByRole('button', { name: 'Leave a cutting' }).click();
  await page.locator('.ring .hit').nth(3).click();
  await page.getByRole('radio', { name: 'Patience' }).check();
  await page.getByRole('button', { name: 'Leave the cutting' }).click();
  await approve();
  await sheet(page).getByRole('link', { name: 'Open the cutting' }).click();
  await page.waitForURL(/\/cutting\/2$/);
  await page.goto(`${base}/garden?blockms=100`);
  await page.locator('#away').waitFor();
  assert.match(await page.locator('.gd-away').innerText(), /While you were away[\s\S]*accepted your cutting of Giver, with the wish “courage”/);
  assert.match(await page.locator('.mine li').first().innerText(), /One tree has grown from it as cuttings/);

  // the table rule: B has taken its one, so the second cutting stays closed to B until one of B's is accepted
  await switchTo('B');
  await page.goto(`${base}/cutting/2?blockms=100`);
  await page.getByText(/Take one, leave one/).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Accept the cutting' }).isDisabled(), true);

  // the variety shows the gift in its path
  await page.goto(`${base}/variety/9?blockms=100`);
  await page.locator('.path li').nth(1).waitFor();
  assert.match(await page.locator('.path li').nth(1).innerText(), /Tree 10, left by preview-wallet and accepted, cut from tree 9[\s\S]*“courage”/);
  assert.deepEqual(log, []);
  await page.close();
});

test('the header connects the wallet and shows what is connected', async () => {
  const { page } = await fresh('/');
  await page.getByRole('button', { name: 'Connect wallet' }).click();
  await sheet(page).getByRole('heading', { name: 'Connected' }).waitFor();
  assert.match(await sheet(page).innerText(), /Preview grower A\. A stand-in, not a real address/);
  await page.keyboard.press('Escape');
  assert.equal(await sheet(page).count(), 0);
  assert.match(await page.locator('header [data-wallet]').innerText(), /Preview grower A/);
  await page.close();
});

test('the realm refuses what it must refuse, and the sheet says why', async () => {
  const { page } = await fresh('/plant');
  await page.fill('#tree-name', 'Bad<name>');
  await page.getByRole('button', { name: 'Plant', exact: true }).click();
  assert.match(await page.locator('#name-help').innerText(), /letters, digits, spaces, hyphens and apostrophes/);
  assert.equal(await sheet(page).count(), 0, 'a name the realm would refuse never reaches the wallet');
  await page.close();
});

for (const [standin, title] of [
  ['none', 'Install Adena'],
  ['locked', 'Unlock the preview wallet'],
  ['wrongnetwork', 'Switch Adena to Onyx'],
  ['reject', 'You closed the request'],
  ['fail', 'The call failed'],
]) {
  test(`wallet state: ${standin}`, async () => {
    const { page, log } = await fresh(`/plant?standin=${standin}`);
    await page.fill('#tree-name', 'Ward tree');
    await page.getByRole('button', { name: 'Plant', exact: true }).click();
    if (standin !== 'none') {
      if (standin === 'wrongnetwork') {
        await sheet(page).getByRole('heading', { name: title }).waitFor();
        await sheet(page).getByRole('button', { name: 'Switch to Onyx' }).click();
        await sheet(page).getByRole('button', { name: 'Approve' }).waitFor();
        await page.close();
        return;
      }
      if (standin !== 'locked') await sheet(page).getByRole('button', { name: 'Approve' }).click();
    }
    await sheet(page).getByRole('heading', { name: title }).waitFor();
    assert.equal(await sheet(page).getAttribute('data-fail'), standin === 'fail' ? 'true' : 'false');
    assert.deepEqual(log, []);
    await page.close();
  });
}

// ---- every page of the site, wide and phone: once with the 3D world and its stills, once drawn flat
// the foot of each page is not a second menu: it names the next chapter and gives one way on to it
const NEXT = {
  '/': 'How it works', '/story': 'How it works', '/how': 'The orchard', '/orchard': 'Plant your tree', '/tree/4': 'Plant your tree', '/tree/4?pick=1': 'Plant your tree',
  '/plant': 'Your garden', '/graft': 'Your garden', '/garden': 'Journeys', '/journeys': 'About Budwood', '/variety/4': 'About Budwood', '/about': 'What is real',
  '/proof': 'Questions', '/questions': 'The orchard', '/nowhere': 'The orchard',
};
const ROUTES = [
  ['/', 'Budwood'],
  ['/story', 'Leave something that keeps growing · Budwood'],
  ['/about', 'About · Budwood'],
  ['/how', 'How it works · Budwood'],
  ['/journeys', 'Journeys · Budwood'],
  ['/variety/4', 'Crimson founder, its journey · Budwood'],
  ['/garden', 'Your garden · Budwood'],
  ['/proof', 'Proof · Budwood'],
  ['/questions', 'Questions · Budwood'],
  ['/orchard', 'The orchard · Budwood'],
  ['/tree/4', 'Crimson founder · Budwood'],
  ['/tree/4?pick=1', 'Crimson founder · Budwood'],
  ['/plant', 'Plant your tree · Budwood'],
  ['/graft', 'Graft a cutting · Budwood'],
  ['/nowhere', 'Not found · Budwood'],
];

for (const world of ['3d', 'flat']) {
  for (const [width, height] of [
    [1440, 900],
    [375, 812],
  ]) {
    test(`every page at ${width}, ${world}: its title, a clean console, nothing off the side, the footer`, async (t) => {
      const own = world === '3d' ? await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }) : null;
      const ctx = await (own ?? browser).newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
      // also after a failure: a browser left open keeps the run from ever ending
      t.after(async () => {
        await ctx.close();
        await own?.close();
      });
      for (const [path, title] of ROUTES) {
        const page = await ctx.newPage();
        const log = watch(page);
        const url = world === 'flat' ? `${path}${path.includes('?') ? '&' : '?'}flat=1` : path;
        await page.goto(`${base}${url}`);
        await page.waitForSelector('html[data-ready]');
        await page.waitForFunction((t) => document.title === t, title, { timeout: 10000 }).catch(() => {});
        assert.equal(await page.title(), title, path);
        assert.equal(await page.locator('h1').count(), 1, `${path}: one headline`);
        if (path === '/journeys') await page.locator('.varieties li').first().waitFor();
        if (path === '/orchard') await page.locator('.plot').first().waitFor();
        if (world === '3d') await page.evaluate(() => Promise.all([...document.images].filter((i) => i.loading !== 'lazy').map((i) => i.decode())));
        await page.waitForTimeout(world === '3d' ? 700 : 250);
        const seen = await page.evaluate(() => ({
          gl: document.documentElement.classList.contains('gl'),
          canvas: !!document.querySelector('canvas'),
          side: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          links: document.querySelectorAll('footer nav a').length,
          next: [...document.querySelectorAll('footer .fg-title')].map((e) => e.textContent),
          // a page that is only its scene says these at the foot of the picture, every other page in the footer
          foot: [...document.querySelectorAll('.strip, footer')].map((e) => e.innerText).join('\n'),
        }));
        // one look with or without 3D: the blue hour; without it no canvas is made
        assert.equal(seen.gl, true, path);
        if (world === 'flat') assert.equal(seen.canvas, false, path);
        assert.ok(seen.side <= 0, `${path}: ${seen.side}px of sideways scroll`);
        assert.deepEqual([seen.next, seen.links], [[NEXT[path]], 1], path);
        // a phone says the same in fewer words
        const entry = width < 700 ? /Gnome Tavern entry/ : /Gnome Tavern hackathon entry on DoraHacks/;
        for (const line of [/Preview(?: build)?: /, /Start over/, entry]) assert.match(seen.foot, line, path);
        assert.deepEqual(log, [], path);
        await page.close();
      }
    });
  }
}

test('wide: the header opens the menu of covers, which marks the page you are on and leads to the others', async () => {
  const { page, log } = await fresh('/how');
  await page.locator('header .menu-open').click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await menu.waitFor();
  assert.deepEqual(await menu.locator('nav a').evaluateAll((list) => list.map((a) => a.getAttribute('aria-label'))), ['Orchard', 'Plant', 'My garden', 'Journeys', 'How it works', 'About', 'Proof', 'Questions']);
  assert.equal(await menu.locator('nav a[aria-current="page"]').getAttribute('aria-label'), 'How it works');
  await menu.getByRole('link', { name: 'Proof', exact: true }).click();
  await page.waitForURL(/\/proof$/);
  await menu.waitFor({ state: 'hidden' });
  await page.locator('header .menu-open').click();
  assert.equal(await menu.locator('nav a[aria-current="page"]').getAttribute('aria-label'), 'Proof');
  assert.deepEqual(log, []);
  await page.close();
});

test('phone: "Menu" opens the menu as a modal, holds the focus; Escape, the close button and Back give it back', async () => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const page = await ctx.newPage();
  const log = watch(page);
  await page.goto(`${base}/about`);
  await page.waitForSelector('html[data-ready]');
  const opener = page.getByRole('button', { name: 'Menu', exact: true });
  const focused = () => page.evaluate(() => ({ inside: !!document.activeElement.closest('dialog.mn'), body: document.activeElement === document.body, opener: document.activeElement.classList.contains('menu-open') }));

  await opener.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await menu.waitFor();
  assert.equal(await page.evaluate(() => document.querySelector('dialog.mn').matches(':modal')), true, 'the page behind is inert');
  assert.equal((await focused()).inside, true, 'focus goes in');
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press('Tab');
    const f = await focused();
    assert.ok(f.inside || f.body, 'focus never reaches the page behind');
  }
  assert.equal(await menu.locator('nav a[aria-current="page"]').getAttribute('aria-label'), 'About');
  const small = await menu.locator('a:visible, button:visible').evaluateAll((list) => list.filter((e) => e.getBoundingClientRect().height < 44).map((e) => e.textContent));
  assert.deepEqual(small, []);
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'hidden' });
  assert.equal((await focused()).opener, true, 'Escape gives the focus back');

  await opener.click();
  await menu.getByRole('button', { name: 'Close the menu' }).click();
  await menu.waitFor({ state: 'hidden' });
  assert.equal((await focused()).opener, true, 'the close button gives the focus back');

  // the phone's Back closes the menu and stays on the page
  await opener.click();
  await page.waitForFunction(() => history.state?.over === true);
  await page.goBack();
  await menu.waitFor({ state: 'hidden' });
  assert.match(page.url(), /\/about$/);

  await opener.click();
  await menu.getByRole('link', { name: 'Journeys' }).click();
  await page.waitForURL(/\/journeys$/);
  await menu.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => document.activeElement?.id === 'main', null, { timeout: 3000 });
  // and from there Back leads to the page before, not to the menu
  await page.goBack();
  await page.waitForURL(/\/about$/);
  assert.deepEqual(log, []);
  await ctx.close();
});

const GPU = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'];

/** Scrolls the story to one of its six screens. */
const screen = (page, i) => page.evaluate((k) => scrollTo({ top: document.querySelectorAll('.chapter')[k].getBoundingClientRect().top + scrollY, behavior: 'instant' }), i);

for (const [width, height] of [
  [1440, 900],
  [375, 812],
]) {
  test(`the story at ${width}: one scene in 3D with reduced motion, six screens, the generations by keyboard, a clean console`, async (t) => {
    const gpu = await chromium.launch({ channel: 'chrome', headless: true, args: GPU });
    t.after(() => gpu.close());
    const ctx = await gpu.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const log = watch(page);
    await page.goto(`${base}/story`);
    await page.waitForSelector('main[data-stage=ready]', { timeout: 40000 });
    assert.equal(await page.title(), 'Leave something that keeps growing · Budwood');
    assert.equal(await page.locator('.chapter').count(), 6);
    assert.equal(await page.locator('canvas').count(), 1, 'one canvas, the keeper inside it');
    assert.equal(await page.locator('main img').count(), 0, 'no picture laid over the scene');
    assert.equal(await page.locator('.hung-wishes li').count(), 8);
    assert.equal(await page.locator('.hung-wishes li').first().evaluate((e) => getComputedStyle(e).animationName), 'none');
    await screen(page, 2);
    const range = page.locator('.ch-rise input[type=range]');
    await range.focus();
    assert.equal(await range.inputValue(), '7', 'reduced motion shows the grown tree');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.locator('.ch-rise').getByText('Generation 5 of 7').waitFor();
    assert.match(await page.locator('.ch-rise').innerText(), /Reached 100 blocks after planting[\s\S]*Preview chain, computed in this browser, now at block [\d,]+\./);
    for (let i = 0; i < 6; i++) {
      await screen(page, i);
      await page.waitForTimeout(500);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `screen ${i}: sideways scroll`);
    }
    // nobody has planted in a fresh preview: no act is claimed, and nothing of the visitor's is shown
    assert.equal(await page.locator('.acts li').count(), 0);
    assert.match(await page.locator('.ch-night').innerText(), /No one has planted or grafted in this preview yet./);
    assert.match(await page.locator('.ch-away').innerText(), /Nothing of yours grows here yet./);
    assert.equal(await page.locator('.story-end .primary').getAttribute('href'), '/tree/4?pick=1');
    assert.deepEqual(log, []);
  });

  test(`the story at ${width} without 3D: a still of the scene on every screen, the same words`, async () => {
    const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const log = watch(page);
    await page.goto(`${base}/story?flat=1`);
    await page.waitForSelector('html[data-ready]');
    assert.equal(await page.locator('canvas').count(), 0);
    assert.equal(await page.locator('.chapter .still img').count(), 6);
    for (let i = 0; i < 6; i++) {
      await screen(page, i);
      await page.waitForFunction((k) => document.querySelectorAll('.chapter .still img')[k].naturalWidth > 0, i, { timeout: 10000 });
    }
    const kind = width < 700 ? 'narrow' : 'wide';
    await screen(page, 2);
    await page.locator('.ch-rise input[type=range]').focus();
    await page.keyboard.press('Home');
    await page.waitForFunction((k) => document.querySelector('.ch-rise .still img').currentSrc.includes(`${k}-2-1`), kind);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(log, []);
    await ctx.close();
  });
}

test('the story keeps its record: a planting shows as an act, and the tree is the visitor’s on the last screen', async () => {
  const { page, log } = await fresh('/plant?blockms=120&flat=1');
  await page.fill('#tree-name', 'Story tree');
  await page.getByRole('button', { name: 'Plant', exact: true }).click();
  await sheet(page).getByRole('button', { name: 'Approve' }).click();
  await sheet(page).getByText('Done', { exact: true }).waitFor();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !history.state?.over); // the sheet's own step back has arrived
  await page.goto(`${base}/story?blockms=120&flat=1`);
  await page.waitForSelector('html[data-ready]');
  await page.locator('.ch-night .acts li').first().waitFor();
  assert.match(await page.locator('.ch-night .acts li').first().innerText(), /Block [\d,]+[\s\S]*Story tree was planted/);
  assert.match(await page.locator('.ch-away').innerText(), /Story tree, planted at block [\d,]+/);
  assert.deepEqual(log, []);
  await page.close();
});

test('phone: the menu leads to the orchard, a tree can be picked at once, and Back ends the picking', async () => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const page = await ctx.newPage();
  const log = watch(page);
  await page.goto(`${base}/about?flat=1`);
  await page.waitForSelector('html[data-ready]');
  // no bar is fixed to the foot of a phone: the header's menu is the way round
  assert.equal(await page.getByRole('navigation', { name: 'Sections' }).count(), 0);
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: 'Orchard', exact: true }).click();
  await page.locator('.plot').first().waitFor();
  const first = await page.locator('.plot').first().boundingBox();
  assert.ok(first.y + first.height <= 812, `the first tree is wholly in sight: it ends at ${first.y + first.height}`);

  await page.locator('.plot a').first().click();
  await page.waitForURL(/\/tree\/8$/);
  await page.getByRole('button', { name: 'Take a cutting' }).click();
  await page.locator('.ring').first().waitFor();
  await page.goBack();
  await page.getByRole('button', { name: 'Take a cutting' }).waitFor();
  assert.match(page.url(), /\/tree\/8$/);
  assert.equal(await page.locator('.ring').count(), 0);

  // a sheet closes with Back too
  await page.locator('header [data-wallet]').click();
  await sheet(page).waitFor();
  await page.goBack();
  await sheet(page).waitFor({ state: 'detached' });
  assert.match(page.url(), /\/tree\/8$/);
  await page.goBack();
  await page.waitForURL(/\/orchard$/);
  assert.deepEqual(log, []);
  await ctx.close();
});

test('the app can be installed: the manifest opens on the orchard and its icons are there', async () => {
  const { page } = await fresh('/');
  const href = await page.getAttribute('link[rel="manifest"]', 'href');
  const manifest = await page.evaluate((u) => fetch(u).then((r) => r.json()), href);
  assert.equal(manifest.start_url, '/orchard');
  assert.equal(manifest.display, 'standalone');
  for (const icon of manifest.icons) assert.equal(await page.evaluate((u) => fetch(u).then((r) => r.headers.get('content-type')), icon.src), 'image/png', icon.src);
  await page.close();
});

