import { Link } from '../router.jsx';
import { CONFIG } from '../config.js';
import { useTitle } from './common.jsx';
import { Hero } from './parts.jsx';

const faucet = (
  <a href={CONFIG.faucet} target="_blank" rel="noreferrer">
    faucet.gno.land
  </a>
);

const QUESTIONS = [
  ['chain', 'Is anything on a blockchain yet?', 'Not yet. This preview computes the orchard in your browser. The contract goes to the Onyx testnet next.'],
  ['cost', 'What will it cost?', <>On the Onyx testnet each action is paid in test GNOT, which has no value: a network fee and, when something new is stored, a deposit. The faucet at {faucet} gives test GNOT.</>],
  ['wallet', 'Which wallet do I need?', 'Adena, a browser wallet for Gno.land. The preview uses a stand-in, so every step can be tried without it.'],
  ['lose', 'If someone takes a branch from my tree, do I lose it?', 'No. A cutting copies the wood; your tree stays whole.'],
  ['sell', 'Can trees or cuttings be sold?', 'No. There is no market, price or token.'],
  ['eight', 'Why only eight wishes?', 'So there is nothing to moderate and a wish reads the same to everyone who receives it. Every cutting left for someone carries one.'],
  ['one', 'Why one seedling and six trees?', 'An address raises one seedling and may hold up to six trees. After that wood comes by cuttings and gifts, so the orchard grows by hands, not by planting.'],
  ['quick', 'What if someone accepts it before me?', 'A cutting on the table goes to the first who accepts it, and its link then says so. Take one, leave one: to accept from the table again, one of your own cuttings must first be accepted.'],
  ['name', 'What can a tree be called?', 'Up to 24 letters, digits, spaces, hyphens and apostrophes. No one can rename or remove your tree.'],
  ['grow', 'How long does a tree take to grow?', 'Seven generations. At Onyx speed it can take a graft after about half a minute, begins its seventh generation after about four hours and is fully grown after about a day.'],
  ['flat', 'What if my device cannot show 3D?', 'The same trees are drawn flat, and every action works.'],
];

export function Questions() {
  useTitle('Questions');
  return (
    <main id="main" class="page" tabIndex={-1}>
      <Hero plate="questions" title="Questions." />
      <div class="below">
        <div class="answers">
          {QUESTIONS.map(([id, q, a]) => (
            <section key={id} aria-labelledby={`q-${id}`}>
              <h2 id={`q-${id}`}>{q}</h2>
              <p>{a}</p>
            </section>
          ))}
          <div class="actions">
            <Link class="button primary" href="/plant">
              Raise a seedling
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
