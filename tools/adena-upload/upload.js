// Sends the two Budwood packages to Onyx through Adena (/vm.m_addpkg) and waits for each to be enabled.
const CHAIN_ID = 'onyx-1';
const RPC = 'https://rpc.onyx.testnets.gno.land:443';
const GNOWEB = 'https://onyx.testnets.gno.land';
const GAS_WANTED = 300_000_000;
const GAS_FEE = 600_000; // ugnot
// A ceiling, not a price: only the bytes actually stored are charged, at the moment the package is switched on.
// A realm of this size stores about twice its source, so 10 GNOT was too low and the approver left it parked.
const MAX_DEPOSIT = '30000000ugnot';
const NS = /^(g1[0-9a-z]{38}|nym-[a-z0-9-]+|[a-z][a-z0-9_]*)$/;

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let address = null;
const report = { network: CHAIN_ID };

function say(id, text, bad = false) {
  $(id).textContent = text;
  $(id).dataset.bad = String(bad);
}

/** Read-only chain query. Returns { data, error } with data decoded to text. */
async function query(path, data) {
  const res = await fetch(RPC, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'abci_query', params: { path, data: btoa(data), height: '0', prove: false } }),
  });
  const base = (await res.json())?.result?.response?.ResponseBase;
  if (!base) throw new Error('The Onyx node did not answer.');
  return { data: base.Data ? atob(base.Data) : '', error: base.Error ?? null };
}

const exists = async (path) => !(await query('vm/qfile', path)).error;

function wallet() {
  if (!window.adena) throw new Error('Adena was not found. Open this page in the browser where Adena is installed.');
  return window.adena;
}

function explain(res, fallback) {
  const known = { TRANSACTION_REJECTED: 'You cancelled it in Adena. Nothing was sent.', CONNECTION_REJECTED: 'You declined the connection in Adena.', WALLET_LOCKED: 'Unlock Adena, then try again.' };
  const detail = res?.data?.log || res?.data?.error?.message || res?.data?.error;
  return known[res?.type] ?? [res?.message ?? fallback, typeof detail === 'string' ? detail.slice(0, 600) : ''].filter(Boolean).join(' ');
}

const paths = () => {
  const ns = $('ns').value.trim();
  return NS.test(ns) ? { ns, growth: `gno.land/p/${ns}/growth`, orchard: `gno.land/r/${ns}/orchard` } : null;
};

/** What is already on the chain decides which button is open, so a closed page can be opened again and go on. */
async function refresh() {
  const p = paths();
  $('growth').disabled = $('orchard').disabled = true;
  if (!p) return say('growthStatus', 'That namespace does not look right.', true);
  $('growthPath').textContent = p.growth;
  $('orchardPath').textContent = p.orchard;
  if (!address) return;
  const [g, o] = [await exists(p.growth), await exists(p.orchard)];
  say('growthStatus', g ? 'Already on the chain.' : '');
  say('orchardStatus', o ? 'Already on the chain.' : g ? '' : 'The growth rules go first.');
  $('growth').disabled = g;
  $('orchard').disabled = !g || o;
  if (g && o) finish(p);
}

async function connect() {
  const adena = wallet();
  const est = await adena.AddEstablish('Budwood realm upload');
  if (est?.status === 'failure' && est.type !== 'ALREADY_CONNECTED') throw new Error(explain(est, 'Adena did not connect.'));
  let account = await adena.GetAccount();
  if (account?.status === 'failure') throw new Error(explain(account, 'Adena did not return an account.'));
  if (account.data?.chainId !== CHAIN_ID) {
    say('connectStatus', 'Switching Adena to Onyx…');
    let res = await adena.SwitchNetwork(CHAIN_ID);
    if (res?.status === 'failure' && res.type === 'UNADDED_NETWORK') {
      await adena.AddNetwork({ chainId: CHAIN_ID, chainName: 'Onyx testnet', rpcUrl: RPC });
      res = await adena.SwitchNetwork(CHAIN_ID);
    }
    if (res?.status === 'failure' && res.type !== 'REDUNDANT_CHANGE_REQUEST') throw new Error(explain(res, 'Switch Adena to Onyx, then connect again.'));
    account = await adena.GetAccount();
  }
  const got = account.data?.address;
  if (!/^g1[0-9a-z]{38}$/.test(got ?? '')) throw new Error('Adena did not return an address.');
  address = got;
  const balance = (await query(`bank/balances/${address}`, '')).data.replaceAll('"', '');
  const gnot = Number(/(\d+)ugnot/.exec(balance)?.[1] ?? 0) / 1e6;
  $('address').textContent = address;
  $('network').textContent = account.data.chainId;
  $('balance').textContent = `${gnot.toLocaleString('en', { maximumFractionDigits: 3 })} test GNOT`;
  $('account').hidden = false;
  if (!$('ns').value) $('ns').value = address;
  say('connectStatus', gnot < 35 ? 'Less than 35 test GNOT: get more at faucet.gno.land, then connect again.' : 'Connected.', gnot < 35);
  await refresh();
}

async function send(which) {
  const p = paths();
  if (!p) throw new Error('That namespace does not look right.');
  const res = await fetch(`/packages?ns=${encodeURIComponent(p.ns)}`);
  if (!res.ok) throw new Error(`Packing failed: ${await res.text()}`);
  const pack = (await res.json())[which];
  // the chain expects files sorted by name
  pack.files.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const status = `${which}Status`;
  say(status, 'Approve the upload in Adena…');
  const sent = await wallet().DoContract({
    messages: [{ type: '/vm.m_addpkg', value: { creator: address, send: '', max_deposit: MAX_DEPOSIT, package: pack } }],
    memo: `budwood ${which}`,
    gasWanted: GAS_WANTED,
    gasFee: GAS_FEE,
    networkInfo: { chainId: CHAIN_ID, rpcUrl: RPC },
  });
  if (sent?.status !== 'success') throw new Error(explain(sent, 'The upload failed.'));
  report[which] = { path: pack.path, hash: sent.data?.hash ?? '', height: String(sent.data?.height ?? ''), at: new Date().toISOString() };
  // Onyx stores a package first and enables it a little later
  const started = Date.now();
  while (Date.now() - started < 600_000) {
    say(status, `Sent. Waiting for the chain to enable it: ${Math.round((Date.now() - started) / 1000)} s`);
    if (await exists(pack.path).catch(() => false)) {
      say(status, `On the chain after ${Math.round((Date.now() - started) / 1000)} s.`);
      return;
    }
    await sleep(3000);
  }
  throw new Error('Sent, but not enabled after 10 minutes. Open this page again later.');
}

function finish(p) {
  report.address = address;
  report.realm = p.orchard;
  $('report').value = JSON.stringify(report, null, 2);
  $('gnoweb').href = `${GNOWEB}/${p.orchard.replace('gno.land/', '')}`;
  $('done').hidden = false;
}

function wire(button, status, action) {
  $(button).addEventListener('click', async () => {
    $(button).disabled = true;
    try {
      await action();
    } catch (error) {
      say(status, error?.message ?? String(error), true);
      $(button).disabled = false;
    }
  });
}
wire('connect', 'connectStatus', async () => {
  await connect();
  $('connect').disabled = false;
});
wire('growth', 'growthStatus', async () => {
  await send('growth');
  report.address = address;
  $('report').value = JSON.stringify(report, null, 2);
  $('orchard').disabled = false;
  say('orchardStatus', '');
});
wire('orchard', 'orchardStatus', async () => {
  await send('orchard');
  finish(paths());
});
$('ns').addEventListener('change', () => refresh().catch((error) => say('growthStatus', error.message, true)));
