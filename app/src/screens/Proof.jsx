// What is real today, said plainly. Nothing is read from a chain yet.
import { CONFIG } from '../config.js';
import { useTitle } from './common.jsx';
import { Band, External, Hero } from './parts.jsx';

const LEDGER = [
  ['The orchard you see', 'Computed in this browser by a copy of the contract’s rules. The wallet is a stand-in and sends no transaction.'],
  ['Growth rules', 'A Gno package and a JavaScript copy, held to the same test vectors.'],
  ['Contract', 'Written in Gno with tests: plant, take, leave, accept, withdraw, graft, prune, and pages it draws itself. Not yet on Onyx.'],
  ['Wallet', 'The app is built to sign each action with Adena on Onyx. Not yet run against the live chain.'],
  ['Source', 'The repository will be public before the hackathon submission.'],
];

export function Proof() {
  useTitle('Proof');
  return (
    <main id="main" class="page" tabIndex={-1}>
      <Hero plate="proof" title="What is real today." lead="Nothing on this site is read from a chain yet." />
      <div class="below">
        <dl class="ledger">
          {LEDGER.map(([item, state]) => (
            <div key={item}>
              <dt>{item}</dt>
              <dd>{state}</dd>
            </div>
          ))}
        </dl>
        <Band id="check" title="How you will check it">
          <p>Once the contract is uploaded, this page will give its address on gnoweb, where its source is readable and it draws the same trees, and the hash of the first real actions.</p>
          <div class="actions">
            <External href={CONFIG.hackathon}>The hackathon page on DoraHacks</External>
            <External href="https://gno.land">gno.land</External>
          </div>
        </Band>
      </div>
    </main>
  );
}
