// The preview wallet: it stands where Adena stands while the realm is not on a chain, and it asks for
// approval in the page, the way Adena asks in its window. Its address is not a real address.
// ?standin=none|locked|wrongnetwork|reject|fail shows each state without a wallet to produce it.
import { CONFIG } from '../config.js';
import { createStore } from '../store.js';
import { WalletError } from './adena.js';

// Two stand-in accounts, so one visitor can leave a cutting from one and accept it from the other: a gift needs two hands.
export const PREVIEW_ADDRESS = 'preview-wallet';
export const PREVIEW_ADDRESS_B = 'preview-wallet-b';
export const previewName = (address) => (address === PREVIEW_ADDRESS_B ? 'Preview grower B' : address === PREVIEW_ADDRESS ? 'Preview grower A' : '');
/** What the page shows while the preview wallet waits for a click: { approve, reject } or null. */
export const approvals = createStore({ pending: null });

const FLAG = 'budwood.preview.connected';
const WHO = 'budwood.preview.account';
const which = () => {
  try {
    return sessionStorage.getItem(WHO) === 'b' ? PREVIEW_ADDRESS_B : PREVIEW_ADDRESS;
  } catch {
    return PREVIEW_ADDRESS;
  }
};
const remembered = () => {
  try {
    return sessionStorage.getItem(FLAG) === '1';
  } catch {
    return false;
  }
};

export function createPreviewWallet({ chain, standin = '' }) {
  let wrong = standin === 'wrongnetwork';
  let current = which();
  const account = async () => ({ address: current, chainId: wrong ? 'other-1' : CONFIG.chainId });
  return {
    kind: 'preview',
    available: () => standin !== 'none',
    restorable: remembered,
    account,
    async connect() {
      if (standin === 'locked') throw new WalletError('locked', 'The preview wallet is set to locked.');
      try {
        sessionStorage.setItem(FLAG, '1');
      } catch {
        /* a private window: the connection lasts until the page is reloaded */
      }
      return account();
    },
    async switchNetwork() {
      wrong = false;
      return account();
    },
    /** The other stand-in account (the preview only). */
    async switchAccount() {
      current = current === PREVIEW_ADDRESS ? PREVIEW_ADDRESS_B : PREVIEW_ADDRESS;
      try {
        sessionStorage.setItem(WHO, current === PREVIEW_ADDRESS_B ? 'b' : 'a');
      } catch {
        /* a private window: the choice lasts until the page is reloaded */
      }
      return account();
    },
    call({ func, args }) {
      return new Promise((resolve, reject) => {
        const close = () => approvals.set({ pending: null });
        approvals.set({
          pending: {
            approve: async () => {
              close();
              if (standin === 'reject') return reject(new WalletError('rejected', 'You closed the request. Nothing was sent.'));
              if (standin === 'fail') return reject(new WalletError('failed', 'The preview wallet is set to fail this call.'));
              try {
                resolve(await chain.apply(current, func, args));
              } catch (e) {
                reject(new WalletError('failed', e.message));
              }
            },
            reject: () => {
              close();
              reject(new WalletError('rejected', 'You closed the request. Nothing was sent.'));
            },
          },
        });
      });
    },
  };
}
