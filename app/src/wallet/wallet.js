// The wallet and the transaction as states the sheet can show, one at a time.
// wallet.phase: idle | none | connecting | locked | wrongNetwork | ready
// tx.phase:     idle | signing | pending | confirmed | rejected | failed
import { CONFIG, GAS, feeFor } from '../config.js';
import { createStore, dataVersion, motionStore } from '../store.js';
import { WalletError } from './adena.js';

export const walletStore = createStore({ phase: 'idle', address: '', chainId: '', message: '' });
export const txStore = createStore({ phase: 'idle', kind: '', label: '', hash: '', reason: '', treeId: 0, resultId: 0, fee: 0, height: 0 });
export const sheetStore = createStore({ open: false });

let adapter = null;
let chain = null;
let intent = null; // what the person is trying to do: { kind, label, func, args }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function setupWallet(nextAdapter, nextChain) {
  adapter = nextAdapter;
  chain = nextChain;
  walletStore.set({ phase: adapter.available() ? 'idle' : 'none', address: '', chainId: '', message: '' });
  txStore.set({ phase: 'idle' });
  sheetStore.set({ open: false });
  intent = null;
}
export const walletKind = () => adapter?.kind;
export const getIntent = () => intent;

function accept({ address, chainId }) {
  if (chainId !== CONFIG.chainId) {
    walletStore.set({ phase: 'wrongNetwork', address, chainId, message: '' });
    return false;
  }
  walletStore.set({ phase: 'ready', address, chainId, message: '' });
  return true;
}

function failWallet(e) {
  const phase = e.kind === 'locked' ? 'locked' : e.kind === 'none' ? 'none' : 'idle';
  walletStore.set({ phase, message: e.kind === 'rejected' || e.kind === 'locked' || e.kind === 'none' ? e.message : e.message || 'The wallet did not answer.' });
}

async function proceed() {
  if (intent && txStore.get().phase === 'idle') await sign();
}

export async function connect() {
  sheetStore.set({ open: true });
  if (!adapter.available()) {
    walletStore.set({ phase: 'none', message: '' });
    return false;
  }
  walletStore.set({ phase: 'connecting', message: '' });
  try {
    const ok = accept(await adapter.connect());
    if (ok) await proceed();
    return ok;
  } catch (e) {
    failWallet(e instanceof WalletError ? e : new WalletError('failed', 'The wallet did not answer.'));
    return false;
  }
}

/** On a new page load: take up the connection the wallet already has with this site, without a popup. */
export async function restoreWallet() {
  if (!adapter.available() || !adapter.restorable?.()) return;
  try {
    accept(await adapter.account());
  } catch {
    /* not connected yet: the first action asks */
  }
}

/** The preview wallet only: the other stand-in account. */
export async function switchPreviewAccount() {
  if (!adapter?.switchAccount) return false;
  const ok = accept(await adapter.switchAccount());
  dataVersion.set((s) => ({ n: s.n + 1 }));
  return ok;
}
export const canSwitchAccount = () => !!adapter?.switchAccount;

export async function switchNetwork() {
  walletStore.set({ message: '' });
  try {
    const ok = accept(await adapter.switchNetwork());
    if (ok) await proceed();
    return ok;
  } catch (e) {
    walletStore.set({ phase: 'wrongNetwork', message: e instanceof WalletError ? e.message : 'The wallet did not switch.' });
    return false;
  }
}

/** Start something that needs a signature: connects first when it has to. */
export async function submit(next) {
  intent = next;
  txStore.set({ phase: 'idle', hash: '', reason: '', treeId: 0, resultId: 0 });
  sheetStore.set({ open: true });
  if (walletStore.get().phase === 'ready') return sign();
  if (adapter.available()) return connect();
  walletStore.set({ phase: 'none' });
}

async function waitFor(hash) {
  const started = Date.now();
  while (Date.now() - started < 120_000) {
    const found = await chain.tx(hash).catch(() => null);
    if (found) return found;
    await sleep(2000);
  }
  throw new WalletError('failed', 'The transaction was not in a block after two minutes. Look it up by its hash on gnoweb before you try again.');
}

export async function sign() {
  const { kind, label, func, args } = intent;
  txStore.set({ phase: 'signing', kind, label, hash: '', reason: '', treeId: 0, resultId: 0, fee: feeFor(func), height: 0 });
  try {
    const here = await adapter.account();
    if (!accept(here)) {
      txStore.set({ phase: 'idle' });
      return;
    }
    const { hash } = await adapter.call({ address: here.address, func, args, gas: GAS[func], fee: feeFor(func) });
    txStore.set({ phase: 'pending', hash });
    const result = await waitFor(hash);
    if (result.error) {
      txStore.set({ phase: 'failed', reason: result.error, height: result.height });
    } else {
      const id = /^\((\d+) int\)$/.exec(result.data ?? '');
      const made = id ? Number(id[1]) : 0; // a tree for plant, take and accept; the cutting offer's number for offer
      txStore.set({ phase: 'confirmed', treeId: kind === 'offer' ? 0 : made, resultId: made, height: result.height });
      if ((kind === 'plant' || kind === 'take' || kind === 'accept') && id) motionStore.set({ kind: 'plant', tree: made }); // the new tree rises; the thread from the cut branch is a later moment
      if (kind === 'graft') motionStore.set({ kind: 'graft', tree: Number(args[0]) });
    }
    dataVersion.set((s) => ({ n: s.n + 1 }));
  } catch (e) {
    if (e instanceof WalletError && e.kind === 'rejected') txStore.set({ phase: 'rejected', reason: e.message });
    else if (e instanceof WalletError && (e.kind === 'locked' || e.kind === 'none')) {
      txStore.set({ phase: 'idle' });
      failWallet(e);
    } else txStore.set({ phase: 'failed', reason: e?.message || 'The call failed.' });
  }
}

/** Closes the sheet. A request that is waiting for a signature or a block keeps the sheet open. */
export function closeSheet() {
  const { phase } = txStore.get();
  if (phase === 'signing' || phase === 'pending') return false;
  intent = null;
  txStore.set({ phase: 'idle', reason: '', hash: '' });
  sheetStore.set({ open: false });
  return true;
}

export const retry = () => (intent ? sign() : undefined);
