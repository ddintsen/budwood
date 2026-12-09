// The paper below the sky: what the orchard is, said with engraved plates and paper labels (DESIGN.md says how
// the page reads).
import { Link } from '../router.jsx';
import { WISHES } from '../wishes.js';
import { PLATES } from '../plates.js';
import { Plate, TextLink } from './parts.jsx';
import oldTree from '../assets/nursery/old-tree.webp';
import cut from '../assets/nursery/cut.webp';
import join from '../assets/nursery/join.webp';
import bind from '../assets/nursery/bind.webp';
import bloom from '../assets/nursery/bloom.webp';

/** A founder's picture set into a line of type. */
const Inline = ({ id }) => (
  <span class="inline-plate" aria-hidden="true">
    <Plate id={id} />
  </span>
);

/** One sentence, the size of the page, with pictures standing among the words. */
export function Statement() {
  return (
    <section class="statement" aria-labelledby="goes-on">
      <h2 id="goes-on">
        A cutting <Inline id="founder-4" /> you give away keeps growing <Inline id="founder-2" /> in someone else’s hands.
      </h2>
      <TextLink href="/story">See the story</TextLink>
    </section>
  );
}

/* where each label hangs on the engraved tree: across and down in percent, the string's length, the tilt */
const HANG = [
  [10, 50, 40, -5],
  [23, 56, 58, 3],
  [34, 37, 24, -3],
  [42, 59, 34, 4],
  [59, 58, 36, -4],
  [71, 39, 24, 3],
  [75, 59, 50, -3],
  [88, 48, 38, 5],
];

/** The old grafted tree with the eight wishes tied to it. */
export function WishTree() {
  return (
    <section class="wishtree" aria-labelledby="wishes">
      <h2 id="wishes">Every gift carries a wish</h2>
      <div class="wishtree-art">
        <img src={oldTree} width="1088" height="693" loading="lazy" decoding="async" alt="An engraving of an old fruit tree, its limbs grafted and bound with twine." />
        <ul class="wishtree-tags" aria-label="The eight wishes">
          {WISHES.map((w, i) => {
            const [x, y, line, tilt] = HANG[i];
            return (
              <li key={w} style={{ '--x': `${x}%`, '--y': `${y}%`, '--line': `${line}px`, '--tilt': `${tilt}deg`, '--t': `${5 + (i % 3)}s` }}>
                <span>{w}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

const STEPS = [
  { n: 'I', art: cut, w: 474, h: 395, title: 'Take a cutting', line: 'Choose a branch on any tree. That tree loses nothing.', to: '/how#take' },
  { n: 'II', art: join, w: 95, h: 393, title: 'Graft it', line: 'Bind it onto your own. The limb keeps its blossom.', to: '/how#graft' },
  { n: 'III', art: bind, w: 205, h: 384, title: 'Leave one', line: 'For a stranger, with one of the eight wishes.', to: '/how#leave' },
  { n: 'IV', art: bloom, w: 363, h: 389, title: 'It grows on', line: 'Block by block, while you are somewhere else.', to: '/how#grows' },
];

/** A plate on the page that explains itself opens its own words there; elsewhere it leads to that page. */
const open = (id) => () => {
  const box = document.getElementById(id)?.closest('details');
  if (box) box.open = true;
};

/** The four plates: how wood travels from one hand to the next. */
export function Steps({ title = 'How wood travels', local = false }) {
  return (
    <section class="steps" aria-labelledby="travels">
      <h2 id="travels">{title}</h2>
      <ol>
        {STEPS.map((s) => {
          const hash = s.to.slice(s.to.indexOf('#') + 1);
          const A = local ? 'a' : Link;
          return (
            <li key={s.n}>
              <A href={local ? `#${hash}` : s.to} onClick={local ? open(hash) : undefined}>
                <span class="step-art">
                  <img src={s.art} width={s.w} height={s.h} alt="" loading="lazy" decoding="async" />
                </span>
                <span class="step-n" aria-hidden="true">
                  {s.n}
                </span>
                <h3>{s.title}</h3>
                <p>{s.line}</p>
              </A>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** The founders in a row, to walk along. */
export function FounderRow() {
  return (
    <section class="founders" aria-labelledby="founders">
      <div class="founders-head">
        <h2 id="founders">Eight founders to cut from</h2>
        <TextLink href="/orchard">Walk the orchard</TextLink>
      </div>
      <ul>
        {Array.from({ length: 8 }, (_, i) => i + 1).map((id) => {
          const name = PLATES[`founder-${id}`].caption.split(',')[0];
          return (
            <li key={id}>
              <Link href={`/tree/${id}`}>
                <Plate id={`founder-${id}`} />
                <span class="founder-tag">{name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
