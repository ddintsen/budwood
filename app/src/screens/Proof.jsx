// What is real today, said plainly: one ledger for the preview build, one for the build that reads the realm.
import { CONFIG, PREVIEW, realmURL } from '../config.js';
import { useTitle } from './common.jsx';
import { External } from './parts.jsx';
import { Cover } from './world.jsx';
import { toHost } from '../base.js';

const LEDGER = PREVIEW ? [
  ['The orchard you see', 'Computed in this browser by a copy of the contract’s rules. The wallet is a stand-in and sends no transaction.'],
  ['Contract', 'Written in Gno with tests. Not yet on Onyx.'],
  ['Wallet', 'Built to sign each action with Adena on Onyx. Not yet run against the live chain.'],
  ['Growth rules', 'Gno and JavaScript, held to the same test vectors.'],
  ['Source', <External href={CONFIG.source}>The repository on GitHub</External>],
] : [
  ['The orchard you see', 'Read from the contract. No server and no database of our own.'],
  ['Contract', 'On Onyx since 8 December 2026. It takes no coins and has no administrator.'],
  ['Wallet', 'Adena signs each action.'],
  ['Growth rules', 'Gno and JavaScript, held to the same test vectors.'],
  ['Source', <External href={CONFIG.source}>The repository on GitHub</External>],
];

export function Proof() {
  useTitle('Proof');
  return (
    <main id="main" class="page world proof" tabIndex={-1}>
      <Cover plate="proof" title="What is real today." lead={PREVIEW ? 'Nothing on this site is read from a chain yet.' : 'The orchard on this site is read from the Onyx testnet.'} />
      <div class="world-below">
        <dl class="ledger">
          {LEDGER.map(([item, state], i) => (
            <div key={item}>
              <dt>
                <b aria-hidden="true">{String(i + 1).padStart(2, '0')}</b>
                {item}
              </dt>
              <dd>{state}</dd>
            </div>
          ))}
        </dl>
        <section class="check" aria-labelledby="check">
          <h2 id="check">{PREVIEW ? 'How you will check it' : 'Check it yourself'}</h2>
          <div class="check-body">
            {PREVIEW ? (
              <p>Once the contract is uploaded, this page will give its address on gnoweb, where its source is readable and it draws the same trees, and the hash of the first real actions.</p>
            ) : (
              <>
                <p class="proved">
                  Realm <span class="path">{CONFIG.realm}</span>
                </p>
                {CONFIG.uploadTx && (
                  <p class="proved">
                    Upload transaction <span class="path">{CONFIG.uploadTx}</span>
                  </p>
                )}
              </>
            )}
            <div class="actions">
              {!PREVIEW && <a class="textlink" href={toHost('/entry.html')}>How to check it</a>}
              {!PREVIEW && <External href={realmURL()}>Open the orchard on gnoweb</External>}
              {!PREVIEW && <External href={`${realmURL()}$source`}>Read its source</External>}
              <External href={CONFIG.hackathon}>The hackathon page on DoraHacks</External>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
