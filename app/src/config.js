// Where the app reads and signs. With no realm path set at build time the app runs as a preview:
// the orchard is computed in the browser by a copy of the realm's rules, and nothing is on a chain.
const env = import.meta.env ?? {};

// Mainnet unless the build says VITE_GNO_NETWORK=onyx (the tests do).
export const REAL_MONEY = env.VITE_GNO_NETWORK !== 'onyx';
const NETWORK = REAL_MONEY
  ? {
      chainId: 'gnoland-1',
      chainName: 'Gno.land mainnet',
      short: 'mainnet', // "Switch to mainnet", "Reading the orchard from mainnet"
      node: 'Gno.land', // "the Gno.land node", "Gno.land block"
      on: 'On ', // before chainName in running words
      rpc: 'https://rpc.gno.land',
      gnoweb: 'https://gno.land',
      faucet: '', // real GNOT: there is none
      blockSeconds: 3.5, // measured on mainnet over 5000 blocks
    }
  : {
      chainId: 'onyx-1',
      chainName: 'Onyx testnet',
      short: 'Onyx',
      node: 'Onyx',
      on: 'On the ',
      rpc: 'https://rpc.onyx.testnets.gno.land',
      gnoweb: 'https://onyx.testnets.gno.land',
      faucet: 'https://faucet.gno.land',
      blockSeconds: 3.6, // measured on Onyx over 1000 blocks
    };

export const CONFIG = {
  ...NETWORK,
  rpc: env.VITE_RPC_URL || NETWORK.rpc,
  hackathon: 'https://dorahacks.io/hackathon/gnome-tavern/detail',
  buidl: env.VITE_BUIDL_URL || '',
  source: 'https://github.com/ddintsen/budwood',
  uploadTx: env.VITE_UPLOAD_TX || '', // hash of the transaction that uploaded the realm
  realm: env.VITE_REALM_PATH || '', // for example gno.land/r/<namespace>/orchard
};

export const PREVIEW = CONFIG.realm === '';
/** The realm on gnoweb, and its path short enough to read: an address namespace is cut in the middle. */
export const realmURL = () => `${CONFIG.gnoweb}/${CONFIG.realm.replace('gno.land/', '')}`;
export const shortRealm = () => CONFIG.realm.replace(/(g1[0-9a-z]{4})[0-9a-z]{30}([0-9a-z]{4})/, '$1…$2');

// Gas for each call, set above what gno test measured (realm/README.md, Gas): Plant 0.003B, Take 0.05B to 0.13B,
// Offer 0.07B, Accept 0.003B, Withdraw 0.001B, Graft 0.07B to 0.15B, Prune 0.001B. The chain's own figures are still to be
// measured (row R6). Gas price on Onyx: 1 ugnot per 1000 gas, so the fee is gas / 1000.
export const GAS = {
  Plant: 20_000_000,
  Take: 250_000_000,
  Offer: 200_000_000,
  Accept: 50_000_000,
  Withdraw: 30_000_000,
  Graft: 300_000_000,
  Prune: 20_000_000,
};
export const feeFor = (func) => GAS[func] / 1000; // ugnot
export const gnot = (ugnot) => `${(ugnot / 1e6).toLocaleString('en', { maximumFractionDigits: 3 })} GNOT`;
