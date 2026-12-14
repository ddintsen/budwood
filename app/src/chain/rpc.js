// The orchard read from a Gno.land node: the realm's own query functions through vm/qeval.
import { ChainReadError, parseQeval, reasonOf, toBase64, fromBase64, hashParam } from './wire.js';
import { CONFIG } from '../config.js';

export function createRpcChain({ rpc, realm, fetchImpl = (...a) => fetch(...a) }) {
  async function call(method, params) {
    let res;
    try {
      res = await fetchImpl(rpc, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
    } catch {
      throw new ChainReadError(`The ${CONFIG.node} node could not be reached.`);
    }
    if (!res.ok) throw new ChainReadError(`The ${CONFIG.node} node answered ${res.status}.`);
    return res.json();
  }

  async function qeval(expr) {
    const j = await call('abci_query', { path: 'vm/qeval', data: toBase64(`${realm}.${expr}`), height: '0', prove: false });
    const base = j?.result?.response?.ResponseBase;
    if (!base) throw new ChainReadError(`The ${CONFIG.node} node did not answer the query.`);
    if (base.Error) throw new ChainReadError(reasonOf(base));
    return parseQeval(fromBase64(base.Data ?? ''));
  }

  return {
    mode: 'rpc',
    realm,
    async height() {
      const j = await call('status', {});
      const h = Number(j?.result?.sync_info?.latest_block_height);
      if (!Number.isFinite(h)) throw new ChainReadError(`The ${CONFIG.node} node did not give a block height.`);
      return h;
    },
    count: () => qeval('Count()'),
    list: async (offset, count) => JSON.parse(await qeval(`List(${offset | 0}, ${count | 0})`)),
    tree: async (id) => JSON.parse(await qeval(`TreeJSON(${id | 0})`)),
    spread: async (id) => JSON.parse(await qeval(`Spread(${id | 0})`)),
    hands: async (id) => JSON.parse(await qeval(`Hands(${id | 0})`)),
    line: async (id) => JSON.parse(await qeval(`Line(${id | 0})`)),
    offer: async (id) => JSON.parse(await qeval(`OfferJSON(${id | 0})`)),
    table: async (offset, count) => JSON.parse(await qeval(`Table(${offset | 0}, ${count | 0})`)),
    variety: async (id, offset = 0, count = 24) => JSON.parse(await qeval(`Variety(${id | 0}, ${offset | 0}, ${count | 0})`)),
    grower: async (who) => JSON.parse(await qeval(`Grower(${JSON.stringify(String(who))})`)),
    /** A transaction by hash: null while it is not in a block yet. */
    async tx(hash) {
      const j = await call('tx', { hash: hashParam(hash) });
      if (j?.error) {
        if (/not found|not exist/i.test(JSON.stringify(j.error))) return null;
        throw new ChainReadError(`The ${CONFIG.node} node could not look the transaction up.`);
      }
      const r = j?.result;
      if (!r) return null;
      const base = r.tx_result?.ResponseBase ?? r.deliver_tx?.ResponseBase ?? {};
      const data = base.Data ? fromBase64(base.Data) : '';
      return { height: Number(r.height), error: base.Error ? reasonOf(base) : null, data };
    },
  };
}
