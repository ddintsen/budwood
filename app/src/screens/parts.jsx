// The pieces the pages are made of: the opening on the blue-hour world, a band of words on the ground below it, and
// the pictures of trees (stills of the app's own 3D scene; a tree that has no still is drawn flat).
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useFit } from '../fit.js';
import { Link } from '../router.jsx';
import { treeMarkup } from '../rules.js';
import { PLATES, grownOf, altOf } from '../plates.js';

const FILES = import.meta.glob('../assets/plates/*.webp', { eager: true, query: '?url', import: 'default' });
const urlOf = (name) => FILES[`../assets/plates/${name}.webp`];

/** The box that holds a grown tree, with a little room around it. */
export const boxOf = (b, pad = 120) => `${b.minX - pad} ${b.minY - pad} ${b.maxX - b.minX + pad * 2} ${-b.minY + pad * 1.5}`;

/** A tree drawn flat, by the same rules and the same pieces as the realm's picture. */
export function Drawing({ grown, label, frame = grown, class: cls = 'drawing' }) {
  const markup = useMemo(() => treeMarkup(grown), [grown]);
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' };
  return (
    <svg class={cls} viewBox={boxOf(frame.bounds)} preserveAspectRatio="xMidYMax meet" focusable="false" {...a11y}>
      <g dangerouslySetInnerHTML={{ __html: markup }} />
    </svg>
  );
}

export function Plate({ id }) {
  const p = PLATES[id];
  if (p.size === 'hero') {
    const wide = urlOf(`${id}-wide`);
    if (!wide) return <Drawing class="plate flat" grown={grownOf(id)} label={altOf(id)} />;
    return (
      <picture class="plate">
        <source media="(max-width: 699px), (orientation: portrait)" srcSet={urlOf(`${id}-tall`)} width="720" height="1440" />
        <img src={wide} alt={altOf(id)} width="1920" height="1080" />
      </picture>
    );
  }
  const url = urlOf(`${id}-tile`);
  if (!url) return <Drawing class="tile flat" grown={grownOf(id)} frame={grownOf(p.frame ?? id)} label={altOf(id)} />;
  return <img class="tile" src={url} alt={altOf(id)} width="720" height="900" loading="lazy" decoding="async" />;
}

/** The name of the still of this very tree, where it is a founder as the stills show it: same seed and traits, fully grown. */
export function stillOf(tree, age) {
  const t = PLATES[`founder-${tree.id}`]?.tree;
  if (!t || tree.grafts.length || age !== t.age) return null;
  return String(tree.seed) === String(t.seed) && tree.habit === t.habit && tree.blossom === t.blossom && tree.leaf === t.leaf ? `founder-${tree.id}` : null;
}

/** A picture of a tree with the line that says which tree it is. */
export function Figure({ id, caption }) {
  return (
    <figure>
      <Plate id={id} />
      {caption !== false && <figcaption>{caption ?? PLATES[id].caption}</figcaption>}
    </figure>
  );
}

/** The headline in three steps: the opening words, the middle two, and the last word on its own. */
const steps = (title) => {
  const w = title.split(' ');
  return w.length < 4 ? w : [w.slice(0, -3).join(' '), w.slice(-3, -1).join(' '), w[w.length - 1]];
};

/** The orchard's own words on a half ring, a blossom turning under them (styles.css, .bow). */
const Seal = () => (
  <svg class="bow" viewBox="0 0 240 122" aria-hidden="true" focusable="false">
    <path id="bow-path" d="M26 122a94 94 0 0 1 188 0" fill="none" />
    <text>
      <textPath href="#bow-path" startOffset="50%" text-anchor="middle" textLength="262">
        Leave something that keeps growing
      </textPath>
    </text>
    <g class="bow-bloom" transform="translate(120 108)">
      <g class="bow-turn">
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={a} cy="-13" r="12" transform={`rotate(${a})`} />
        ))}
        <circle class="bow-eye" r="6.5" />
      </g>
    </g>
  </svg>
);

/**
 * The opening of a page: the headline and one line on open sky, over a tree the app's renderer drew. `list` marks a page
 * whose trees are its content: on a phone they follow the words at once. `note` is said where the picture needs it.
 */
export function Hero({ plate, title, lead, list = false, note, children }) {
  const head = useRef(null);
  useFit(head, title);
  // the foot of the first screen is the page's own contents, read from its section titles
  const [index, setIndex] = useState([]);
  useEffect(() => setIndex([...document.querySelectorAll('main h2[id]')].slice(0, 6).map((h) => ({ id: h.id, text: h.textContent }))), [title]);
  // one small line at the foot rolls through what the page holds; it stands still under the pointer
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (index.length < 2 || held || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = setInterval(() => setAt((n) => (n + 1) % index.length), 2600);
    return () => clearInterval(t);
  }, [index.length, held]);
  const go = (id) => {
    const h = document.getElementById(id);
    if (!h) return;
    h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
    h.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  return (
    <div class={`hero${title.split(' ').length === 2 ? ' split' : ''}${list ? ' list' : ''}`}>
      <Plate id={plate} />
      <div class="hero-words">
        <h1 ref={head}>
          {steps(title).map((line, i) => [<span key={i}>
              <i>{line}</i>
            </span>, ' '])}
        </h1>
        <div class="hero-under">
          {lead && <p class="lead">{lead}</p>}
        </div>
        {children}
      </div>
      <Seal />
      {note && <p class="caption">{note}</p>}
      {index.length > 0 && (
        <button class="hero-next" type="button" onClick={() => go(index[at % index.length].id)} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
          <span class="hero-drop" aria-hidden="true" />
          <span class="hero-roll">
            <span key={at}>{index[at % index.length].text}</span>
          </span>
        </button>
      )}
    </div>
  );
}

/** A title that opens its words on tap. */
export function More({ id, title, children }) {
  return (
    <details class="more-of">
      <summary>
        <h2 id={id}>{title}</h2>
      </summary>
      <div>{children}</div>
    </details>
  );
}

/** One section on the ground: its title (and, when it matters, whether it works yet) beside its words. */
export function Band({ id, title, status, wide = false, children }) {
  return (
    <section class={`band${wide ? ' wide-band' : ''}`} aria-labelledby={id}>
      <div class="band-head">
        <h2 id={id}>{title}</h2>
        {status && <p class="status">{status}</p>}
      </div>
      <div class="band-body">{children}</div>
    </section>
  );
}

export const LATER = 'Arrives when the contract is on Onyx';

/** A text link that stands where an action stands. */
export const TextLink = ({ href, children, ...rest }) => (
  <Link class="textlink" href={href} {...rest}>
    {children}
  </Link>
);

export const External = ({ href, children }) => (
  <a class="textlink" href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
);
