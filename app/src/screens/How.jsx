// Where the explanations live: how a tree grows, then each thing you can do, the longer ones opened on tap.
import { useEffect } from 'preact/hooks';
import { PREVIEW } from '../config.js';
import { Link } from '../router.jsx';
import { useTitle } from './common.jsx';
import { Band, Figure, Hero, LATER, More } from './parts.jsx';
import { Steps } from './nursery.jsx';

const NEXT = [
  ['take', 'Take a new tree', '', 'Cut any grown branch into a tree of your own. The same branch always grows the same tree, and it starts at the third generation.'],
  ['leave', 'Leave a cutting', '', 'Choose a branch of your tree and one of eight wishes. Leave it on the table for a stranger or set it aside for one address. One cutting per tree can lie out at a time, and you can withdraw it. Its link is what you share.'],
  ['accept', 'Accept a cutting', '', 'The new tree starts at the giver’s generation, never below the fourth or above the fifth, so it arrives fuller than a cut one. It records the giver’s tree and address and keeps the wishes of the gifts that led to it. To accept a second cutting from the table, someone must first accept one of yours.'],
  ['look', 'Look back, and show it', PREVIEW ? LATER : '', `Pruning keeps the record, so the orchard can be redrawn as it stood at any past block; the story page does it. ${PREVIEW ? 'Once the contract is on Onyx, any' : 'Any'} other Gno contract can show your first tree.`],
];

export function How() {
  useTitle('How it works');
  // a link to one of these (/how#leave) arrives with it open
  useEffect(() => {
    const at = location.hash && document.querySelector(location.hash);
    if (!at) return;
    const box = at.closest('details');
    if (box) box.open = true;
    requestAnimationFrame(() => at.scrollIntoView());
  }, []);
  return (
    <main id="main" class="page how" tabIndex={-1}>
      <Hero plate="how" title="How a tree grows and travels." lead="A tree is computed from its seed and the blocks since planting." />
      <div class="below">
        <Steps title="Four things a hand can do" local />
        <Band id="grows" title="It grows with the chain" wide>
          <p>Seven generations: it can take a graft after about half a minute and begins the seventh after about four hours.</p>
          <div class="figures three">
            <Figure id="gen-3" caption="Generation 3" />
            <Figure id="gen-5" caption="Generation 5" />
            <Figure id="gen-7" caption="Generation 7" />
          </div>
        </Band>

        <Band id="graft" title="Cut and graft" wide>
          <p>Choose a grown branch on another tree, then the branch on yours. The limb keeps the donor’s blossom. A tree carries up to four, and pruning takes off the newest.</p>
          <div class="figures two">
            <Figure id="donor" />
            <Figure id="grafted" caption="An example, not a tree in the orchard." />
          </div>
        </Band>

        <div class="asked">
          <More id="raise" title="Raise a seedling">
            <p>Choose a form, a blossom colour and a leaf, and give it a name of up to 24 characters. The tree shown while you choose is one of that kind; its exact shape is set when it is planted.</p>
          </More>
          {NEXT.map(([id, title, status, text]) => (
            <More key={id} id={id} title={title}>
              {status && <p class="status">{status}</p>}
              <p>{text}</p>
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
