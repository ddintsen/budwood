// What is real today, said plainly, copied from Signal-A's recognitions page: a nearly empty white screen, a hairline,
// a small label at the left and a table of ruled lines at the right: what it is in capitals, how it stands beside it.
import { CONFIG, PREVIEW, realmURL } from '../config.js';
import { useInk, useTitle } from './common.jsx';
import { toHost } from '../base.js';

const LEDGER = PREVIEW
  ? [
      ['The orchard you see', 'Computed in this browser by a copy of the contract’s rules. The wallet is a stand-in and sends no transaction.'],
      ['Contract', 'Written in Gno with tests. Not yet on Onyx.'],
      ['Wallet', 'Built to sign each action with Adena on Onyx. Not yet run against the live chain.'],
      ['Growth rules', 'Gno and JavaScript, held to the same test vectors.'],
    ]
  : [
      ['The orchard you see', 'Read from the contract. No server and no database of our own.'],
      ['Contract', 'On Onyx since 8 December 2026. It takes no coins and has no administrator.'],
      ['Wallet', 'Adena signs each action.'],
      ['Growth rules', 'Gno and JavaScript, held to the same test vectors.'],
    ];

const short = (text) => (text.length > 26 ? `${text.slice(0, 14)}…${text.slice(-8)}` : text);

/** The places where each claim can be checked. */
const CHECKS = [
  ...(PREVIEW
    ? []
    : [
        ['Realm on gnoweb', short(CONFIG.realm), realmURL(), CONFIG.realm],
        ['Its source', 'Read the contract', `${realmURL()}$source`],
        ...(CONFIG.uploadTx ? [['Upload transaction', short(CONFIG.uploadTx), null, CONFIG.uploadTx]] : []),
        ['How to check it', 'Step by step', toHost('/entry.html')],
      ]),
  ['The repository', 'GitHub', CONFIG.source],
  ['The hackathon page', 'DoraHacks', CONFIG.hackathon],
];

function Table({ id, label, children }) {
  return (
    <section class="pf-block" aria-labelledby={id}>
      <h2 id={id}>{label}</h2>
      <ul>{children}</ul>
    </section>
  );
}

export function Proof() {
  useTitle('Proof');
  useInk();
  return (
    <main id="main" class="pf" tabIndex={-1}>
      <div class="pf-first">
        <h1>What is real today.</h1>
        <p>{PREVIEW ? 'Nothing on this site is read from a chain yet.' : 'The orchard on this site is read from the Onyx testnet.'}</p>
      </div>
      <Table id="pf-state" label="How it stands">
        {LEDGER.map(([item, state]) => (
          <li key={item}>
            <b>{item}</b>
            <span>{state}</span>
          </li>
        ))}
      </Table>
      <Table id="pf-check" label={PREVIEW ? 'How you will check it' : 'Check it yourself'}>
        {PREVIEW && (
          <li>
            <b>On gnoweb</b>
            <span>Once the contract is uploaded, this page will give its address, where its source is readable, and the hash of the first real actions.</span>
          </li>
        )}
        {CHECKS.map(([item, words, href, full]) => (
          <li key={item}>
            <b>{item}</b>
            {href ? (
              <a href={href} title={full} {...(/^https?:/.test(href) ? { target: '_blank', rel: 'noreferrer' } : {})}>
                {words}
              </a>
            ) : (
              <span class="pf-hash" title={full}>
                {full}
              </span>
            )}
          </li>
        ))}
      </Table>
    </main>
  );
}
