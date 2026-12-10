// How it works, copied from Shed (docs/design/COPY-MAP.md): a flat deep ground, a small tag and one serif paragraph,
// then four giant words one over another; the word under the pointer fills from below and its picture shows beside it.
// Under the list each word is explained, set the same way.
import { useEffect, useState } from 'preact/hooks';
import { PREVIEW } from '../config.js';
import { Link } from '../router.jsx';
import { useTitle } from './common.jsx';
import { LATER } from './parts.jsx';
import young from '../assets/plates/young-tile.webp';
import grafted from '../assets/plates/grafted-tile.webp';
import donor from '../assets/plates/donor-tile.webp';
import gen3 from '../assets/plates/gen-3-tile.webp';
import gen5 from '../assets/plates/gen-5-tile.webp';
import gen7 from '../assets/plates/gen-7-tile.webp';
import night from '../assets/nursery/night-tall.webp';

/* the four words: [where it leads, the word, its picture] */
const WORDS = [
  ['raise', 'Plant', young],
  ['graft', 'Graft', grafted],
  ['grows', 'Grow', gen7],
  ['leave', 'Pass on', night],
];

const Pictures = ({ list }) => (
  <div class="hw-pictures">
    {list.map(([src, caption]) => (
      <figure key={caption}>
        <img src={src} alt="" width="480" height="600" loading="lazy" decoding="async" />
        <figcaption>{caption}</figcaption>
      </figure>
    ))}
  </div>
);

const Act = ({ id, title, status, children }) => (
  <article id={id} class="hw-act">
    <h3>{title}</h3>
    {status && <p class="hw-status">{status}</p>}
    {children}
  </article>
);

export function How() {
  useTitle('How it works');
  const [on, setOn] = useState(1);
  const go = (id, smooth = true) => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(id)?.scrollIntoView({ behavior: smooth && !calm ? 'smooth' : 'auto' });
  };
  // a link to one thing you can do (/how#leave) arrives at it
  useEffect(() => {
    if (location.hash) requestAnimationFrame(() => go(location.hash.slice(1), false));
  }, []);
  return (
    <main id="main" class="hw" tabIndex={-1}>
      <div class="hw-top">
        <div class="hw-intro">
          <h1 class="hw-tag">How it works</h1>
          <p>A tree is computed from its seed and the blocks since planting. You plant one, graft onto it, watch it grow, and pass a cutting on to somebody else.</p>
          <Link class="hw-go" href="/plant">
            Raise a seedling
          </Link>
        </div>
        <div class="hw-index">
          <ul>
            {WORDS.map(([id, word], i) => (
              <li key={id}>
                <a href={`#${id}`} class={on === i ? 'on' : undefined} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onClick={(e) => (e.preventDefault(), go(id))}>
                  {word}
                </a>
              </li>
            ))}
          </ul>
          <div class="hw-slot" aria-hidden="true">
            {WORDS.map(([id, , src], i) => (
              <img key={id} src={src} alt="" class={on === i ? 'on' : undefined} width="436" height="525" decoding="async" />
            ))}
          </div>
        </div>
      </div>

      <section class="hw-part" aria-labelledby="raise-h">
        <h2 id="raise-h" class="hw-tag">
          Plant
        </h2>
        <div>
          <Act id="raise" title="Raise a seedling">
            <p>Choose a form, a blossom colour and a leaf, and give it a name of up to 24 characters. The tree shown while you choose is one of that kind; its exact shape is set when it is planted.</p>
          </Act>
        </div>
      </section>

      <section class="hw-part" aria-labelledby="graft-h">
        <h2 id="graft-h" class="hw-tag">
          Graft
        </h2>
        <div>
          <Act id="graft" title="Cut and graft">
            <p>Choose a grown branch on another tree, then the branch on yours. The limb keeps the donor’s blossom. A tree carries up to four, and pruning takes off the newest.</p>
            <Pictures
              list={[
                [donor, 'The donor'],
                [grafted, 'An example, not a tree in the orchard.'],
              ]}
            />
          </Act>
          <Act id="take" title="Take a new tree">
            <p>Cut any grown branch into a tree of your own. The same branch always grows the same tree, and it starts at the third generation.</p>
          </Act>
        </div>
      </section>

      <section class="hw-part" aria-labelledby="grows-h">
        <h2 id="grows-h" class="hw-tag">
          Grow
        </h2>
        <div>
          <Act id="grows" title="It grows with the chain">
            <p>Seven generations: it can take a graft after about half a minute and begins the seventh after about four hours.</p>
            <Pictures
              list={[
                [gen3, 'Generation 3'],
                [gen5, 'Generation 5'],
                [gen7, 'Generation 7'],
              ]}
            />
          </Act>
        </div>
      </section>

      <section class="hw-part" aria-labelledby="leave-h">
        <h2 id="leave-h" class="hw-tag">
          Pass on
        </h2>
        <div>
          <Act id="leave" title="Leave a cutting">
            <p>Choose a branch of your tree and one of eight wishes. Leave it on the table for a stranger or set it aside for one address. One cutting per tree can lie out at a time, and you can withdraw it. Its link is what you share.</p>
          </Act>
          <Act id="accept" title="Accept a cutting">
            <p>The new tree starts at the giver’s generation, never below the fourth or above the fifth, so it arrives fuller than a cut one. It records the giver’s tree and address and keeps the wishes of the gifts that led to it. To accept a second cutting from the table, someone must first accept one of yours.</p>
          </Act>
          <Act id="look" title="Look back, and show it" status={PREVIEW ? LATER : ''}>
            <p>
              Pruning keeps the record, so the orchard can be redrawn as it stood at any past block; the story page does it. {PREVIEW ? 'Once the contract is on Onyx, any' : 'Any'} other Gno contract can show your first tree.
            </p>
          </Act>
        </div>
      </section>
    </main>
  );
}
