import { Link } from '../router.jsx';
import { CONFIG, PREVIEW } from '../config.js';
import { useTitle } from './common.jsx';
import { More } from './parts.jsx';
import { Cover } from './world.jsx';

const faucet = (
  <a href={CONFIG.faucet} target="_blank" rel="noreferrer">
    faucet.gno.land
  </a>
);

const QUESTIONS = [
  PREVIEW
    ? ['chain', 'Is anything on a blockchain yet?', 'Not yet. This preview computes the orchard in your browser. The contract goes to the Onyx testnet next.']
    : ['chain', 'Is this on a blockchain?', 'Yes, the Onyx testnet of Gno.land. Every tree and cutting is read from the contract, and every action is a transaction you sign.'],
  ['cost', PREVIEW ? 'What will it cost?' : 'What does it cost?', <>Test GNOT, which has no value: a network fee and, when something new is stored, a deposit. The faucet at {faucet} gives it.</>],
  ['wallet', 'Which wallet do I need?', `Adena, a browser wallet for Gno.land. ${PREVIEW ? 'The preview uses a stand-in, so every step can be tried without it.' : 'You can walk the whole orchard without it.'}`],
  ['lose', 'If someone takes a branch from my tree, do I lose it?', 'No. A cutting copies the wood; your tree stays whole.'],
  ['sell', 'Can trees or cuttings be sold?', 'No. There is no market, price or token.'],
  ['eight', 'Why only eight wishes?', 'So there is nothing to moderate and a wish reads the same to everyone who receives it.'],
  ['one', 'Why one seedling and six trees?', 'An address raises one seedling and may hold up to six trees. The orchard grows by hands, not by planting.'],
  ['quick', 'What if someone accepts it before me?', 'A cutting on the table goes to the first who accepts it, and its link then says so.'],
  ['name', 'What can a tree be called?', 'Up to 24 letters, digits, spaces, hyphens and apostrophes. No one can rename or remove your tree.'],
  ['grow', 'How long does a tree take to grow?', 'It can take a graft after about half a minute, begins its seventh generation after about four hours and is fully grown after about a day.'],
  ['flat', 'What if my device cannot show 3D?', 'The same trees are drawn flat, and every action works.'],
];

export function Questions() {
  useTitle('Questions');
  return (
    <main id="main" class="page world questions" tabIndex={-1}>
      <Cover plate="questions" title="Questions." />
      <div class="world-below">
        <div class="asked">
          {QUESTIONS.map(([id, q, a], i) => (
            <More key={id} id={`q-${id}`} title={q} n={i + 1}>
              <p>{a}</p>
            </More>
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
