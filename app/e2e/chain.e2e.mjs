// The chain build, end to end in a browser, against a stand-in for the Onyx node and for Adena.
// The page runs the code it runs for real: it reads the realm through vm/qeval, builds MsgCall messages,
// hands them to window.adena.DoContract, and looks the transaction up by its hash. The stand-in node is
// the JavaScript copy of the realm (src/chain/sim.js), so what it answers has the realm's shape and rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build, serve, open, watch, sheet } from './helpers.mjs';
import { Orchard, RealmPanic, cuttingIds, stockIds } from '../src/chain/sim.js';

const OUT = `${process.env.BUDWOOD_E2E_OUT ?? 'dist-e2e'}/chain`;
const PORT = 4614;
const base = `http://127.0.0.1:${PORT}`;
const REALM = 'gno.land/r/test/orchard';
const RPC = 'https://rpc.onyx.testnets.gno.land/**';
const ADDRESS = 'g1qpzry9x8gf2tvdw0s3jn54khce6mua7lqpzry9';
const OTHER = 'g1dddddddddddddddddddddddddddddddddddddd'; // someone else, a valid address
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST' };

let server;
let browser;

test.before(async () => {
  build(OUT, { VITE_REALM_PATH: REALM });
  server = await serve(OUT, PORT);
  ({ browser } = await open());
});
test.after(async () => {
  await browser?.close();
  server?.close();
});

/** A node and a wallet for one test. */
async function world({ wallet = true } = {}) {
  const w = {
    height: 100000,
    orchard: new Orchard(100000),
    queries: [],
    calls: [],
    txs: new Map(),
    network: 'onyx-1',
    established: false,
    rejectNext: false,
    failWith: '',
    down: false,
  };
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.route(RPC, async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (w.down) return route.abort('connectionrefused');
    const { method, params, id } = JSON.parse(req.postData());
    let result;
    if (method === 'status') result = { sync_info: { latest_block_height: String(w.height) } };
    else if (method === 'abci_query') {
      const expr = Buffer.from(params.data, 'base64').toString();
      w.queries.push(expr);
      const m = /^(.+)\.(\w+)\((.*)\)$/.exec(expr);
      const nums = m[3] ? m[3].split(',').map((n) => Number(n)) : [];
      let base = {};
      try {
        const o = w.orchard;
        const who = m[3].replace(/"/g, '');
        const value = {
          List: () => o.list(nums[0], nums[1], w.height),
          TreeJSON: () => o.treeJSON(nums[0], w.height),
          Spread: () => o.spread(nums[0]),
          Count: () => o.count(),
          Table: () => o.table(nums[0], nums[1], w.height),
          Hands: () => o.hands(nums[0]),
          Line: () => o.line(nums[0], w.height),
          OfferJSON: () => o.offerJSON(nums[0]),
          Variety: () => o.variety(nums[0], nums[1], nums[2], w.height),
          Grower: () => o.grower(who),
        }[m[2]]();
        const text = typeof value === 'number' ? `(${value} int)` : `(${JSON.stringify(JSON.stringify(value))} string)`;
        base = { Data: Buffer.from(text).toString('base64'), Error: null };
      } catch (e) {
        base = { Error: { '@type': '/vm.AbortError' }, Log: `panic: ${e.message}` };
      }
      result = { response: { ResponseBase: base } };
    } else if (method === 'tx') {
      const t = w.txs.get(params.hash);
      if (!t) return route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify({ jsonrpc: '2.0', id, error: { message: 'tx not found' } }) });
      result = { height: String(t.height), tx_result: { ResponseBase: { Error: t.error ? { '@type': '/vm.AbortError' } : null, Log: t.error ? `panic: ${t.error}` : '', Data: Buffer.from(t.data).toString('base64') } } };
    }
    return route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify({ jsonrpc: '2.0', id, result }) });
  });

  if (wallet) {
    await context.exposeFunction('__adena', async (name, arg) => {
      switch (name) {
        case 'AddEstablish':
          w.established = true;
          return { status: 'success', type: 'CONNECTION_SUCCESS' };
        case 'GetAccount':
          return w.established ? { status: 'success', data: { address: ADDRESS, chainId: w.network } } : { status: 'failure', type: 'NOT_CONNECTED' };
        case 'SwitchNetwork':
          w.network = arg;
          return { status: 'success', type: 'SWITCH_NETWORK_SUCCESS' };
        case 'AddNetwork':
          return { status: 'success' };
        case 'DoContract': {
          w.calls.push(arg);
          if (w.rejectNext) {
            w.rejectNext = false;
            return { status: 'failure', type: 'TRANSACTION_REJECTED', message: 'rejected' };
          }
          const { func, args } = arg.messages[0].value;
          w.height += 1;
          const hash = Buffer.from(String(w.calls.length).padStart(32, 'h')).toString('base64');
          let error = w.failWith;
          let data = '';
          if (!error) {
            try {
              const r = await w.orchard.call(ADDRESS, func, args, w.height);
              if (typeof r === 'number') data = `(${r} int)`;
            } catch (e) {
              if (!(e instanceof RealmPanic)) throw e;
              error = e.message;
            }
          }
          w.failWith = '';
          w.txs.set(hash, { height: w.height, error, data });
          return { status: 'success', type: 'CONTRACT_SUCCESS', data: { hash } };
        }
        default:
          return { status: 'failure', type: 'UNKNOWN', message: name };
      }
    });
    await context.addInitScript(() => {
      window.adena = new Proxy({}, { get: (_, name) => (arg) => window.__adena(name, arg) });
    });
  }
  const page = await context.newPage();
  const log = watch(page);
  const advance = async (blocks) => {
    w.height += blocks;
    await page.reload();
    await page.waitForSelector('html[data-ready]');
  };
  return { w, context, page, log, advance };
}

test('reads the orchard from the realm and says where it comes from', async () => {
  const { w, context, page, log } = await world();
  await page.goto(`${base}/orchard`);
  await page.waitForSelector('.plot');
  assert.equal(await page.locator('.plot').count(), 8);
  const text = await page.locator('body').innerText();
  assert.match(text, /8 trees\. Open one to take a cutting\./);
  assert.match(await page.locator('footer').innerText(), /On the Onyx testnet: gno\.land\/r\//);
  assert.equal(await page.locator('footer p a[title]').getAttribute('title'), REALM, 'the foot links the realm it reads');
  assert.doesNotMatch(text, /Preview/);
  assert.ok(w.queries.includes(`${REALM}.List(0, 24)`), w.queries.join(' | '));
  await page.getByRole('link', { name: /White founder/ }).click();
  await page.waitForURL(/\/tree\/1$/);
  await page.getByRole('heading', { name: 'White founder' }).waitFor();
  assert.ok(w.queries.includes(`${REALM}.TreeJSON(1)`));
  assert.deepEqual(log, []);
  await context.close();
});

test('a node that cannot be reached shows a state, and the retry reads again', async () => {
  const { w, context, page } = await world();
  w.down = true;
  await page.goto(`${base}/orchard`);
  await page.getByRole('heading', { name: 'The orchard did not load' }).waitFor();
  assert.match(await page.locator('main').innerText(), /could not be reached/);
  w.down = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.waitForSelector('.plot');
  await context.close();
});

test('a tree that does not exist says so', async () => {
  const { context, page } = await world();
  await page.goto(`${base}/tree/4242`);
  await page.getByRole('heading', { name: 'There is no tree 4242' }).waitFor();
  await context.close();
});

test('plant through Adena: the call, the states, the tree it makes', async () => {
  const { w, context, page, log } = await world();
  await page.goto(`${base}/plant`);
  await page.fill('#tree-name', 'Chain tree');
  await page.getByRole('radio', { name: 'Upright' }).check({ force: true });
  await page.getByRole('tab', { name: 'Blossom' }).click();
  await page.getByRole('radio', { name: 'Violet' }).check({ force: true });
  await page.getByRole('button', { name: 'Plant', exact: true }).click();
  await sheet(page).getByText('Done', { exact: true }).waitFor({ timeout: 20000 });
  assert.equal(w.calls.length, 1);
  const call = w.calls[0];
  assert.deepEqual(call.messages, [{ type: '/vm.m_call', value: { caller: ADDRESS, send: '', pkg_path: REALM, func: 'Plant', args: ['Chain tree', '0', '6', '1'] } }]);
  assert.equal(call.gasWanted, 20_000_000);
  assert.equal(call.gasFee, 20_000);
  assert.deepEqual(call.networkInfo, { chainId: 'onyx-1', rpcUrl: 'https://rpc.onyx.testnets.gno.land' });
  assert.match(await sheet(page).innerText(), /Transaction \S+, block 100001/);
  await sheet(page).getByRole('link', { name: 'Open your tree' }).click();
  await page.waitForURL(/\/tree\/9$/);
  await page.getByRole('heading', { name: 'Chain tree' }).waitFor();
  assert.match(await page.locator('main').innerText(), /Your tree/);
  assert.deepEqual(log, []);
  await context.close();
});

test('graft through Adena: a cutting from a founder onto your tree, then prune', async () => {
  const { w, context, page, advance } = await world();
  await page.goto(`${base}/plant`);
  await page.fill('#tree-name', 'Grafted');
  await page.getByRole('button', { name: 'Plant', exact: true }).click();
  await sheet(page).getByText('Done', { exact: true }).waitFor({ timeout: 20000 });
  await sheet(page).getByRole('button', { name: 'Close' }).click();
  await page.waitForFunction(() => !history.state?.over); // closing the panel steps back: wait for it before going on
  await advance(600); // generation 5
  const donor = w.orchard.get(2);
  const branch = cuttingIds(donor.seed, donor.habit, 7)[4];
  await page.goto(`${base}/graft?donor=2&branch=${branch}`);
  await page.locator('.ring').first().waitFor();
  assert.match(await page.locator('main').innerText(), /A blush cutting from Blush founder\./);
  const mine = w.orchard.get(9);
  const ids = stockIds(mine.seed, mine.habit, 4, []);
  assert.equal(await page.locator('.ring').count(), ids.length, 'a ring on every branch the realm would accept, no other');
  await page.locator('.ring .hit').first().click();
  await page.getByRole('button', { name: 'Graft', exact: true }).click();
  await sheet(page).getByText('Done', { exact: true }).waitFor({ timeout: 20000 });
  const call = w.calls.at(-1);
  assert.equal(call.messages[0].value.func, 'Graft');
  assert.deepEqual(call.messages[0].value.args.slice(2), ['2', String(branch)]);
  assert.equal(call.messages[0].value.args[0], '9');
  assert.equal(call.gasWanted, 300_000_000);
  assert.equal(call.gasFee, 300_000);
  assert.equal(w.orchard.get(9).grafts.length, 1);
  await sheet(page).getByRole('link', { name: 'Open your tree' }).click();
  await page.locator('.tag').waitFor();
  assert.match(await page.locator('.tag').first().innerText(), /Blush graft\s+From Blush founder, tree 2/);
  await page.getByRole('button', { name: 'Prune the newest cutting' }).click();
  await sheet(page).getByText('Done', { exact: true }).waitFor({ timeout: 20000 });
  assert.equal(w.calls.at(-1).messages[0].value.func, 'Prune');
  assert.equal(w.orchard.get(9).grafts.filter((g) => !g.pruned).length, 0, 'pruned: no limb stands, the record keeps it');
  await context.close();
});

test('wallet states against the stand-in wallet: wrong network, rejected, failed, not installed', async () => {
  const { w, context, page } = await world();
  w.network = 'portal-loop';
  await page.goto(`${base}/plant`);
  await page.fill('#tree-name', 'States');
  await page.getByRole('button', { name: 'Plant', exact: true }).click();
  await sheet(page).getByRole('heading', { name: 'Switch Adena to Onyx' }).waitFor();
  assert.match(await sheet(page).innerText(), /Adena is on portal-loop/);
  await sheet(page).getByRole('button', { name: 'Switch to Onyx' }).click();
  await sheet(page).getByText('Done', { exact: true }).waitFor({ timeout: 20000 });
  assert.equal(w.network, 'onyx-1');
  await sheet(page).getByRole('button', { name: 'Close' }).click();
  await page.waitForFunction(() => !history.state?.over); // closing the panel steps back: wait for it before going on

  // an address raises one seedling, so the next states are shown with a cutting taken from a founder
  const takeFromFounder = async () => {
    await page.goto(`${base}/tree/1?pick=1`);
    // on a dense crown rings overlap: the last one is painted on top, so nothing lies over it
    await page.locator('.ring .hit').last().click();
    await page.getByRole('button', { name: 'Take it as a new tree' }).click();
  };
  w.rejectNext = true;
  await takeFromFounder();
  await sheet(page).getByRole('heading', { name: 'You closed the request' }).waitFor();
  assert.equal(w.orchard.count(), 9, 'nothing was taken');
  await sheet(page).getByRole('button', { name: 'Try again' }).click();
  await sheet(page).getByText('Done', { exact: true }).waitFor({ timeout: 20000 });
  assert.equal(w.orchard.count(), 10);
  await sheet(page).getByRole('button', { name: 'Close' }).click();
  await page.waitForFunction(() => !history.state?.over); // closing the panel steps back: wait for it before going on

  w.failWith = 'one address holds at most 6 trees';
  await takeFromFounder();
  await sheet(page).getByRole('heading', { name: 'The chain said no' }).waitFor({ timeout: 20000 });
  assert.match(await sheet(page).innerText(), /one address holds at most 6 trees/);
  assert.equal(await sheet(page).getAttribute('data-fail'), 'true');
  await context.close();

  const bare = await world({ wallet: false });
  await bare.page.goto(`${base}/plant`);
  await bare.page.fill('#tree-name', 'Nobody');
  await bare.page.getByRole('button', { name: 'Plant', exact: true }).click();
  await sheet(bare.page).getByRole('heading', { name: 'Install Adena' }).waitFor();
  assert.equal(await sheet(bare.page).getByRole('link', { name: /Get Adena/ }).getAttribute('href'), 'https://www.adena.app/');
  await bare.context.close();
});

test('leave and accept through Adena: the calls and their arguments, the table, the rule', async () => {
  const { w, context, page, log, advance } = await world();
  // someone else raised a seedling and left it on the table; time passes so it can give a cutting
  await w.orchard.plant(OTHER, 'Elder', 1, 2, 3, w.height);
  w.height += 4100;
  const elder = w.orchard.get(9);
  const branch = cuttingIds(elder.seed, elder.habit, 6)[2];
  w.orchard.offer(OTHER, 9, branch, '', 5, w.height);
  w.height += 1;
  await page.goto(`${base}/orchard`);
  await page.locator('.on-table .plot').waitFor();
  assert.match(await page.locator('.on-table').innerText(), /1 cutting lies here[\s\S]*Elder[\s\S]*courage/);
  await page.locator('.on-table .plot a').click();
  await page.waitForURL(/\/cutting\/1$/);
  await page.getByRole('heading', { name: /A cutting of Elder/ }).waitFor();
  assert.match(await page.locator('main').innerText(), /A cutting of Elder[\s\S]*for whoever comes next[\s\S]*courage/);
  await page.getByRole('button', { name: /Connect Adena to accept/ }).click();
  await page.getByRole('button', { name: 'Accept the cutting' }).waitFor();
  await page.getByRole('button', { name: 'Accept the cutting' }).click();
  await sheet(page).getByText('Done', { exact: true }).waitFor({ timeout: 20000 });
  const call = w.calls.at(-1);
  assert.deepEqual(call.messages[0].value, { caller: ADDRESS, send: '', pkg_path: REALM, func: 'Accept', args: ['1'] });
  assert.equal(call.gasWanted, 50_000_000);
  const mine = w.orchard.trees.at(-1);
  assert.equal(mine.owner, ADDRESS);
  assert.equal(mine.giver, OTHER);
  assert.equal(mine.wish, 5);
  await sheet(page).getByRole('link', { name: 'Open your tree' }).click();
  await page.waitForURL(/\/tree\/10$/);
  await page.getByText(/A gift from/).first().waitFor();
  assert.match(await page.locator('main').innerText(), /Your tree[\s\S]*A gift from g1ddddd[\s\S]*the wish “courage”/);
  // the cutting now says it is gone
  await page.goto(`${base}/cutting/1`);
  await page.getByText(/ccepted at block/).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Accept the cutting' }).count(), 0);

  // the table rule: take one, leave one. A second cutting on the table cannot be accepted yet.
  w.orchard.offer(OTHER, 9, cuttingIds(elder.seed, elder.habit, 6)[3], '', 2, w.height);
  w.height += 1;
  await page.goto(`${base}/cutting/2`);
  await page.getByText(/Take one, leave one/).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Accept the cutting' }).isDisabled(), true);

  // leaving one of your own: the call carries the branch, an empty address for the table, and the wish
  await page.goto(`${base}/tree/10`);
  await page.getByRole('button', { name: 'Leave a cutting' }).click();
  await page.locator('.ring .hit').first().click();
  assert.equal(await page.getByRole('button', { name: 'Leave the cutting' }).isDisabled(), true, 'a wish is needed');
  await page.getByRole('radio', { name: 'Patience' }).check({ force: true });
  await page.getByRole('button', { name: 'Leave the cutting' }).click();
  await sheet(page).getByText('Done', { exact: true }).waitFor({ timeout: 20000 });
  const offer = w.calls.at(-1).messages[0].value;
  assert.equal(offer.func, 'Offer');
  assert.equal(offer.args[0], '10');
  assert.equal(offer.args[2], '');
  assert.equal(offer.args[3], '6');
  assert.equal(w.calls.at(-1).gasWanted, 200_000_000);
  await sheet(page).getByRole('link', { name: 'Open the cutting' }).click();
  await page.waitForURL(/\/cutting\/3$/);
  await page.getByRole('button', { name: 'Withdraw the cutting' }).click();
  await sheet(page).getByText('Done', { exact: true }).waitFor({ timeout: 20000 });
  assert.equal(w.calls.at(-1).messages[0].value.func, 'Withdraw');
  assert.equal(w.orchard.getOffer(3).state, 'withdrawn');
  assert.deepEqual(log, []);
  await context.close();
});
