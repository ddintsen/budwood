// How it works: the opening names the four things a person does here, and each is then told on the centre axis of the
// orchard, its acts as plain rows. The lens goes round the tree while the page is read (scene3d/shots.js, how).
import { useEffect } from 'preact/hooks';
import { CONFIG, PREVIEW } from '../config.js';
import { Link } from '../router.jsx';
import { Scene } from '../scene/Scene.jsx';
import { SAMPLE_GROWN, SAMPLE_LABEL } from '../trees.js';
import { useTitle } from './common.jsx';
import { LATER } from './parts.jsx';

/* the four parts: [the act a link to it arrives at, the word] */
const WORDS = [
  ['raise', 'Plant'],
  ['graft', 'Graft'],
  ['grows', 'Grow'],
  ['leave', 'Pass on'],
];

const Act = ({ id, title, status, children }) => (
  <article id={id} class="act">
    <h3>{title}</h3>
    <div>
      {status && <p class="status">{status}</p>}
      {children}
    </div>
  </article>
);

const Part = ({ id, word, children }) => (
  <section class="part" aria-labelledby={`${id}-h`}>
    <h2 id={`${id}-h`}>{word}</h2>
    <div class="acts">{children}</div>
  </section>
);

export function How() {
  useTitle('How it works');
  const go = (id, smooth = true) => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(id)?.scrollIntoView({ behavior: smooth && !calm ? 'smooth' : 'auto' });
  };
  // a link to one thing you can do (/how#leave) arrives at it
  useEffect(() => {
    if (location.hash) requestAnimationFrame(() => go(location.hash.slice(1), false));
  }, []);
  return (
    <>
      <Scene grown={SAMPLE_GROWN} shot="how" label={SAMPLE_LABEL} />
      <main id="main" class="page chapter" tabIndex={-1}>
        <header class="open">
          <h1 class="rise">How it works</h1>
          <p class="lead rise" style={{ '--i': 1 }}>
            A tree is computed from its seed and the blocks since planting. You plant one, graft onto it, watch it grow, and pass a cutting on to somebody else.
          </p>
          <div class="actions rise" style={{ '--i': 2 }}>
            <Link class="button primary" href="/plant">
              Raise a seedling
            </Link>
          </div>
          <nav class="open-index rise" style={{ '--i': 3 }} aria-label="On this page">
            {WORDS.map(([id, word]) => (
              <a key={id} href={`#${id}`} onClick={(e) => (e.preventDefault(), go(id))}>
                {word}
              </a>
            ))}
          </nav>
        </header>

        <Part id="raise" word="Plant">
          <Act id="raise" title="Raise a seedling">
            <p>Choose a form, a blossom colour and a leaf, and give it a name of up to 24 characters. The tree shown while you choose is one of that kind; its exact shape is set when it is planted.</p>
          </Act>
        </Part>

        <Part id="graft" word="Graft">
          <Act id="graft" title="Cut and graft">
            <p>Choose a grown branch on another tree, then the branch on yours. The limb keeps the donor’s blossom. A tree carries up to four, and pruning takes off the newest.</p>
          </Act>
          <Act id="take" title="Take a new tree">
            <p>Cut any grown branch into a tree of your own. The same branch always grows the same tree, and it starts at the third generation.</p>
          </Act>
        </Part>

        <Part id="grows" word="Grow">
          <Act id="grows" title="It grows with the chain">
            <p>Seven generations: it can take a graft after about half a minute and begins the seventh after about four hours.</p>
          </Act>
        </Part>

        <Part id="leave" word="Pass on">
          <Act id="leave" title="Leave a cutting">
            <p>Choose a branch of your tree and one of eight wishes. Leave it on the table for a stranger or set it aside for one address. One cutting per tree can lie out at a time, and you can withdraw it. Its link is what you share.</p>
          </Act>
          <Act id="accept" title="Accept a cutting">
            <p>The new tree starts at the giver’s generation, never below the fourth or above the fifth, so it arrives fuller than a cut one. It records the giver’s tree and address and keeps the wishes of the gifts that led to it. To accept a second cutting from the table, someone must first accept one of yours.</p>
          </Act>
          <Act id="look" title="Look back, and show it" status={PREVIEW ? LATER : ''}>
            <p>
              Pruning keeps the record, so the orchard can be redrawn as it stood at any past block. {PREVIEW ? `Once the contract is on ${CONFIG.short}, any` : 'Any'} other Gno contract can show your first tree.
            </p>
          </Act>
        </Part>
      </main>
    </>
  );
}
