// Questions: the word on the first screen, then ruled rows on the centre axis of the orchard under an overcast sky:
// the question, who asked it at the far end, and the answer when the row is opened.
import { Link } from '../router.jsx';
import { CONFIG, PREVIEW, REAL_MONEY } from '../config.js';
import { Scene } from '../scene/Scene.jsx';
import { SAMPLE_GROWN, SAMPLE_LABEL } from '../trees.js';
import { useTitle } from './common.jsx';
import { Icon } from '../ui.jsx';

const faucet = (
  <a href={CONFIG.faucet} target="_blank" rel="noreferrer">
    faucet.gno.land
  </a>
);

/* [id, question, answer, who asked] */
const QUESTIONS = [
  PREVIEW
    ? ['chain', 'Is anything on a blockchain yet?', `Not yet. This preview computes the orchard in your browser. The contract goes to ${REAL_MONEY ? '' : 'the '}${CONFIG.chainName} next.`, 'sceptics']
    : ['chain', 'Is this on a blockchain?', `Yes, ${REAL_MONEY ? 'Gno.land mainnet' : 'the Onyx testnet of Gno.land'}. Every tree and cutting is read from the contract, and every action is a transaction you sign.`, 'sceptics'],
  ['cost', PREVIEW ? 'What will it cost?' : 'What does it cost?', REAL_MONEY ? <>Real GNOT: a network fee for each action and, when something new is stored, a deposit. The contract itself takes no coins.</> : <>Test GNOT, which has no value: a network fee and, when something new is stored, a deposit. The faucet at {faucet} gives it.</>, 'careful people'],
  ['wallet', 'Which wallet do I need?', `Adena, a browser wallet for Gno.land. ${PREVIEW ? 'The preview uses a stand-in, so every step can be tried without it.' : 'You can walk the whole orchard without it.'}`, 'newcomers'],
  ['lose', 'If someone takes a branch from my tree, do I lose it?', 'No. A cutting copies the wood; your tree stays whole.', 'growers'],
  ['sell', 'Can trees or cuttings be sold?', 'No. There is no market, price or token.', 'traders'],
  ['eight', 'Why only eight wishes?', 'So there is nothing to moderate and a wish reads the same to everyone who receives it.', 'poets'],
  ['one', 'Why one seedling and six trees?', 'An address raises one seedling and may hold up to six trees. The orchard grows by hands, not by planting.', 'gardeners'],
  ['quick', 'What if someone accepts it before me?', 'A cutting on the table goes to the first who accepts it, and its link then says so.', 'the slow'],
  ['name', 'What can a tree be called?', 'Up to 24 letters, digits, spaces, hyphens and apostrophes. No one can rename or remove your tree.', 'new parents'],
  ['grow', 'How long does a tree take to grow?', 'It can take a graft after about half a minute, begins its seventh generation after about four hours and is fully grown after about a day.', 'the impatient'],
  ['flat', 'What if my device cannot show 3D?', 'Enable hardware acceleration and reload in a browser that supports WebGL 2.', 'old laptops'],
];

export function Questions() {
  useTitle('Questions');
  return (
    <>
      <Scene grown={SAMPLE_GROWN} shot="questions" label={SAMPLE_LABEL} />
      <main id="main" class="page chapter" tabIndex={-1}>
        <header class="open short">
          <h1 class="rise">Questions</h1>
        </header>
        <ul class="asks">
          {QUESTIONS.map(([id, q, a, who]) => (
            <li key={id}>
              <details>
                <summary>
                  <h2 id={`q-${id}`}>{q}</h2>
                  <span class="asks-who">(asked by {who})</span>
                  <Icon name="plus" />
                </summary>
                <p>{a}</p>
              </details>
            </li>
          ))}
        </ul>
        <div class="actions end">
          <Link class="button primary" href="/plant">
            Raise a seedling
          </Link>
        </div>
      </main>
    </>
  );
}
