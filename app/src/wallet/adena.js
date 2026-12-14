// Adena, through the API it puts on the page (window.adena). Call shapes follow the Adena wallet source:
// AddEstablish, GetAccount, SwitchNetwork, AddNetwork and DoContract with a /vm.m_call message.
import { CONFIG } from '../config.js';

export class WalletError extends Error {
  /** kind: none | locked | rejected | network | failed */
  constructor(kind, message) {
    super(message);
    this.name = 'WalletError';
    this.kind = kind;
  }
}

const KNOWN = {
  TRANSACTION_REJECTED: ['rejected', 'You closed the request in Adena. Nothing was sent.'],
  CONNECTION_REJECTED: ['rejected', 'You declined the connection in Adena.'],
  WALLET_LOCKED: ['locked', 'Adena is locked. Unlock it, then try again.'],
  NO_ACCOUNT: ['locked', 'Adena has no account yet. Create or import one in Adena, then try again.'],
};

/** Turns an Adena failure into a WalletError with words a person can use. */
export function explain(res, fallback) {
  const known = KNOWN[res?.type];
  if (known) return new WalletError(known[0], known[1]);
  const detail = res?.data?.log || res?.data?.error?.message || (typeof res?.data?.error === 'string' ? res.data.error : '');
  return new WalletError('failed', [res?.message || fallback, typeof detail === 'string' ? detail.slice(0, 300) : ''].filter(Boolean).join(' '));
}

const adena = () => {
  if (!globalThis.window?.adena) throw new WalletError('none', 'Adena was not found in this browser.');
  return window.adena;
};

export function createAdena({ chain }) {
  const account = async () => {
    const res = await adena().GetAccount();
    if (res?.status === 'failure') throw explain(res, 'Adena did not return an account.');
    const address = res?.data?.address;
    if (!/^g1[0-9a-z]{38}$/.test(address ?? '')) throw new WalletError('failed', 'Adena did not return an address.');
    return { address, chainId: res.data.chainId };
  };

  return {
    kind: 'adena',
    available: () => !!globalThis.window?.adena,
    restorable: () => true,
    account,
    async connect() {
      const est = await adena().AddEstablish('Budwood');
      if (est?.status === 'failure' && est.type !== 'ALREADY_CONNECTED') throw explain(est, 'Adena did not connect.');
      return account();
    },
    async switchNetwork() {
      const a = adena();
      let res = await a.SwitchNetwork(CONFIG.chainId);
      if (res?.status === 'failure' && res.type === 'UNADDED_NETWORK') {
        await a.AddNetwork({ chainId: CONFIG.chainId, chainName: CONFIG.chainName, rpcUrl: CONFIG.rpc });
        res = await a.SwitchNetwork(CONFIG.chainId);
      }
      if (res?.status === 'failure' && res.type !== 'REDUNDANT_CHANGE_REQUEST') throw explain(res, `Switch Adena to ${CONFIG.short} in its network list, then try again.`);
      return account();
    },
    /** One contract call: DoContract with a MsgCall. Returns the transaction hash once Adena has sent it. */
    async call({ address, func, args, gas, fee }) {
      const res = await adena().DoContract({
        messages: [{ type: '/vm.m_call', value: { caller: address, send: '', pkg_path: chain.realm, func, args } }],
        memo: '',
        gasWanted: gas,
        gasFee: fee,
        networkInfo: { chainId: CONFIG.chainId, rpcUrl: CONFIG.rpc },
      });
      if (res?.status !== 'success') throw explain(res, 'The call failed.');
      const hash = res.data?.hash;
      if (!hash) throw new WalletError('failed', 'Adena sent the call but gave no transaction hash.');
      return { hash };
    },
  };
}
