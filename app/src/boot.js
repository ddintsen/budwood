// The one chain and the one wallet this page talks to.
import { CONFIG, PREVIEW } from './config.js';
import { createPreviewChain } from './chain/preview.js';
import { createRpcChain } from './chain/rpc.js';
import { createAdena } from './wallet/adena.js';
import { createPreviewWallet } from './wallet/preview-wallet.js';
import { setupWallet } from './wallet/wallet.js';
import { setBlockMs, syncClock } from './clock.js';
import { dataVersion } from './store.js';

const params = new URLSearchParams(globalThis.location?.search ?? '');
const num = (name) => {
  const n = Number(params.get(name));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

// In the preview, ?blockms= makes a block pass faster and ?advance= starts later in time, to look at a
// tree at an age without waiting. ?standin= sets the preview wallet to show one wallet state.
const raw = PREVIEW
  ? createPreviewChain({ advance: num('advance'), ...(num('blockms') ? { blockMs: num('blockms'), settleMs: Math.min(num('blockms'), 800) } : {}) })
  : createRpcChain({ rpc: CONFIG.rpc, realm: CONFIG.realm });

/** The screens draw a tree from the cuttings that are on it now: `grafts` holds those, `record` every one ever bound (the pruned ones carry `prunedAt`). */
const shaped = (t) => ({ ...t, record: t.grafts, grafts: t.grafts.filter((g) => !g.prunedAt) });
export const chain = {
  ...raw,
  tree: async (id) => shaped(await raw.tree(id)),
  list: async (offset, count) => {
    const page = await raw.list(offset, count);
    return { ...page, trees: page.trees.map(shaped) };
  },
};
if (PREVIEW && num('blockms')) setBlockMs(num('blockms'));
export const adapter = PREVIEW ? createPreviewWallet({ chain: raw, standin: params.get('standin') || '' }) : createAdena({ chain });
setupWallet(adapter, chain);

/** Reads the block height and keeps the clock close to it. */
export async function syncHeight() {
  try {
    syncClock(await chain.height());
    return true;
  } catch {
    return false;
  }
}

export function startOver() {
  chain.reset?.();
  syncHeight().then(() => dataVersion.set((s) => ({ n: s.n + 1 })));
}
