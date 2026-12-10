// Questions, copied from Daniel Spatzek's FAQ: one flat blue wall with a quiet pattern, the word very large at the top
// left, then ruled rows (a number, the question, and who asked it at the far end), and one framed picture hung so that
// the first rules cross it. A row opens to its answer.
import { Link } from '../router.jsx';
import { CONFIG, PREVIEW } from '../config.js';
import { useTitle } from './common.jsx';
import portrait from '../assets/plates/founder-4-tile.webp';

const faucet = (
  <a href={CONFIG.faucet} target="_blank" rel="noreferrer">
    faucet.gno.land
  </a>
);

/* [id, question, answer, who asked] */
const QUESTIONS = [
  PREVIEW
    ? ['chain', 'Is anything on a blockchain yet?', 'Not yet. This preview computes the orchard in your browser. The contract goes to the Onyx testnet next.', 'sceptics']
    : ['chain', 'Is this on a blockchain?', 'Yes, the Onyx testnet of Gno.land. Every tree and cutting is read from the contract, and every action is a transaction you sign.', 'sceptics'],
  ['cost', PREVIEW ? 'What will it cost?' : 'What does it cost?', <>Test GNOT, which has no value: a network fee and, when something new is stored, a deposit. The faucet at {faucet} gives it.</>, 'careful people'],
  ['wallet', 'Which wallet do I need?', `Adena, a browser wallet for Gno.land. ${PREVIEW ? 'The preview uses a stand-in, so every step can be tried without it.' : 'You can walk the whole orchard without it.'}`, 'newcomers'],
  ['lose', 'If someone takes a branch from my tree, do I lose it?', 'No. A cutting copies the wood; your tree stays whole.', 'growers'],
  ['sell', 'Can trees or cuttings be sold?', 'No. There is no market, price or token.', 'traders'],
  ['eight', 'Why only eight wishes?', 'So there is nothing to moderate and a wish reads the same to everyone who receives it.', 'poets'],
  ['one', 'Why one seedling and six trees?', 'An address raises one seedling and may hold up to six trees. The orchard grows by hands, not by planting.', 'gardeners'],
  ['quick', 'What if someone accepts it before me?', 'A cutting on the table goes to the first who accepts it, and its link then says so.', 'the slow'],
  ['name', 'What can a tree be called?', 'Up to 24 letters, digits, spaces, hyphens and apostrophes. No one can rename or remove your tree.', 'new parents'],
  ['grow', 'How long does a tree take to grow?', 'It can take a graft after about half a minute, begins its seventh generation after about four hours and is fully grown after about a day.', 'the impatient'],
  ['flat', 'What if my device cannot show 3D?', 'The same trees are drawn flat, and every action works.', 'old laptops'],
];

export function Questions() {
  useTitle('Questions');
  return (
    <main id="main" class="qa" tabIndex={-1}>
      <h1>FAQ</h1>
      <figure class="qa-frame">
        <img src={portrait} alt="One of the founder trees, in a dark wooden frame." width="720" height="900" />
      </figure>
      <ol class="qa-rows">
        {QUESTIONS.map(([id, q, a, who], i) => (
          <li key={id}>
            <details>
              <summary>
                <span class="qa-n" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}.
                </span>
                <h2 id={`q-${id}`}>{q}</h2>
                <span class="qa-who">(asked by {who})</span>
              </summary>
              <p>{a}</p>
            </details>
          </li>
        ))}
      </ol>
      <p class="qa-end">
        <Link href="/plant">Raise a seedling</Link>
      </p>
    </main>
  );
}
