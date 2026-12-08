// The preview chain: a copy of the realm's rules run in this browser, kept in its localStorage.
// It answers the same questions the node does (height, count, list, tree, spread, tx) so every screen
// is the same screen; what it is not is a chain, and the app says so wherever it shows it.
import { CONFIG } from '../config.js';
import { Orchard, RealmPanic } from './sim.js';

const KEY = 'budwood.preview.v2'; // v2: the realm with cuts, gifts and the table (v1 held the first model and is left alone)

function storageOf() {
  try {
    const s = globalThis.localStorage;
    s.getItem(KEY);
    return s;
  } catch {
    return null;
  }
}

export function createPreviewChain({ storage = storageOf(), now = () => Date.now(), advance = 0, blockMs = CONFIG.blockSeconds * 1000, settleMs = Math.min(CONFIG.blockSeconds * 1000, 2500) } = {}) {
  let t0 = now();
  let orchard = new Orchard(0);
  try {
    const saved = JSON.parse(storage?.getItem(KEY) ?? 'null');
    if (saved && Array.isArray(saved.trees) && Number.isFinite(saved.t0)) {
      t0 = saved.t0;
      orchard = new Orchard(0, { trees: saved.trees, offers: saved.offers, steps: saved.steps });
    }
  } catch {
    /* an unreadable save starts the preview over */
  }
  const save = () => {
    try {
      storage?.setItem(KEY, JSON.stringify({ t0, ...orchard.snapshot() }));
    } catch {
      /* the preview still works without saving */
    }
  };
  save();
  const height = () => Math.floor((now() - t0) / blockMs) + advance;
  const sent = new Map(); // hash -> { readyAt, height, error, data }
  let n = 0;

  return {
    mode: 'preview',
    realm: '',
    height: async () => height(),
    count: async () => orchard.count(),
    list: async (offset, count) => orchard.list(offset, count, height()),
    tree: async (id) => orchard.treeJSON(id, height()),
    spread: async (id) => orchard.spread(id),
    hands: async (id) => orchard.hands(id),
    line: async (id) => orchard.line(id, height()),
    offer: async (id) => orchard.offerJSON(id),
    table: async (offset, count) => orchard.table(offset, count, height()),
    variety: async (id, offset = 0, count = 24) => orchard.variety(id, offset, count, height()),
    grower: async (who) => orchard.grower(who),
    /** The call runs when the wallet approves; its result shows once a block has passed. */
    async apply(owner, func, args) {
      const h = height() + 1;
      const hash = `preview-${++n}`;
      let error = null;
      let data = '';
      try {
        const r = await orchard.call(owner, func, args, h);
        if (typeof r === 'number') data = `(${r} int)`;
        save();
      } catch (e) {
        if (!(e instanceof RealmPanic)) throw e;
        error = e.message;
      }
      sent.set(hash, { readyAt: now() + settleMs, height: h, error, data });
      return { hash };
    },
    async tx(hash) {
      const s = sent.get(hash);
      return s && now() >= s.readyAt ? { height: s.height, error: s.error, data: s.data } : null;
    },
    reset() {
      orchard = new Orchard(0);
      t0 = now();
      sent.clear();
      save();
    },
  };
}
