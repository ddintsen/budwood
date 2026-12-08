import { Link } from '../router.jsx';
import { useTitle } from './common.jsx';
import { Band, Figure, Hero, LATER, WORKS } from './parts.jsx';

const NEXT = [
  ['take', 'Take a new tree', WORKS, 'Cut any grown branch into a tree of your own. The same branch always grows the same tree, and it starts at the third generation.'],
  ['leave', 'Leave a cutting', WORKS, 'Choose a branch of your tree and one wish. Leave it on the table for a stranger or set it aside for one address. One cutting per tree can lie out at a time, and you can withdraw it. Its link is what you share.'],
  ['accept', 'Accept a cutting', WORKS, 'The new tree starts at the giver’s generation, never below the fourth or above the fifth, so it arrives fuller than a cut one. It records the giver’s tree and address and keeps the wishes of the gifts that led to it. To accept a second cutting from the table, someone must first accept one of yours.'],
  ['look', 'Look back, and show it', LATER, 'Pruning keeps the record, so the orchard can be redrawn as it stood at any past block; the story page does it. Once the contract is on Onyx, any other Gno contract can show your first tree.'],
];

export function How() {
  useTitle('How it works');
  return (
    <main id="main" class="page" tabIndex={-1}>
      <Hero plate="how" title="How a tree grows and travels." lead="A tree is computed from its seed and the blocks since planting." />
      <div class="below">
        <Band id="grows" title="It grows with the chain" wide>
          <p>Seven generations. On Onyx a block takes about 3.6 seconds, so the third generation, the first that can take a graft, comes after 8 blocks (about half a minute), the fifth after 100 blocks (about 6 minutes) and the seventh after 4,000 blocks (about 4 hours).</p>
          <div class="figures three">
            <Figure id="gen-3" />
            <Figure id="gen-5" />
            <Figure id="gen-7" />
          </div>
        </Band>

        <Band id="raise" title="Raise a seedling" status={WORKS}>
          <p>Choose a form, a blossom colour and a leaf, and give it a name of up to 24 characters.</p>
          <div class="actions">
            <Link class="button primary" href="/plant">
              Raise a seedling
            </Link>
          </div>
        </Band>

        <Band id="graft" title="Cut and graft" status={WORKS} wide>
          <p>Choose a grown branch on another tree, then the branch on yours to bind it to. A tree carries up to four grafts. The limb keeps the donor’s blossom, and a tag at the binding says where it came from. Pruning takes off the newest graft.</p>
          <div class="figures two">
            <Figure id="donor" />
            <Figure id="grafted" />
          </div>
          <div class="actions">
            <Link class="button primary" href="/tree/4?pick=1">
              Cut a branch
            </Link>
          </div>
        </Band>

        <div class="later">
          {NEXT.map(([id, title, status, text]) => (
            <section key={id} aria-labelledby={id}>
              <h2 id={id}>{title}</h2>
              <p class="status">{status}</p>
              <p>{text}</p>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
