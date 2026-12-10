// The wish tree, copied from Immersive Garden's David Whyte Experience: a large watercolour tree cut out on a pale
// ground with a soft shadow under it, a stanza set to the left whose last lines are still coming into focus, small
// dots with short names floating around it, "Scroll to explore" bottom left, a ring bottom right.
import { useEffect, useRef } from 'preact/hooks';
import { Link } from '../router.jsx';
import { WISHES } from '../wishes.js';
import tree from '../assets/flight/wish-tree.webp';

/* where each wish floats: [across, down] on a wide screen, then on a phone, in percent */
const PLACES = [
  [30, 17, 6, 14],
  [49, 15, 54, 15],
  [71, 20, 29, 20],
  [84, 37, 62, 25],
  [61, 46, 7, 28],
  [78, 59, 40, 33],
  [57, 74, 60, 38],
  [72, 83, 10, 39],
];
const POEM = ['Every gift', 'carries a wish', 'for the stranger', 'who takes the cutting', 'and keeps it growing'];

export function WishTree() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const quiet = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (quiet) return undefined;
    // the page comes into focus as it rises: --in goes from 0 (just below) to 1 (filling the screen)
    const run = () => {
      const r = el.getBoundingClientRect();
      const k = Math.min(1, Math.max(0, (window.innerHeight - r.top) / window.innerHeight));
      el.style.setProperty('--in', k.toFixed(3));
    };
    const lean = (e) => {
      el.style.setProperty('--lx', (e.clientX / window.innerWidth - 0.5).toFixed(3));
      el.style.setProperty('--ly', (e.clientY / window.innerHeight - 0.5).toFixed(3));
    };
    run();
    window.addEventListener('scroll', run, { passive: true });
    el.addEventListener('pointermove', lean, { passive: true });
    return () => {
      window.removeEventListener('scroll', run);
      el.removeEventListener('pointermove', lean);
    };
  }, []);
  return (
    <section class="whyte" id="wishes-block" ref={ref} aria-labelledby="wishes">
      <div class="whyte-tree">
        <img src={tree} width="1536" height="1024" loading="lazy" decoding="async" alt="A watercolour of an old fruit tree with five grafted limbs, each blossoming in its own colour and bound with twine." />
      </div>
      <h2 id="wishes">
        {POEM.map((line, i) => (
          <span key={line} style={{ '--i': i }}>
            {line}{' '}
          </span>
        ))}
      </h2>
      <p class="whyte-from">(one of eight wishes goes with each)</p>
      <ul class="whyte-dots" aria-label="The eight wishes">
        {WISHES.map((w, i) => {
          const [x, y, px, py] = PLACES[i];
          return (
            <li key={w} tabIndex={0} style={{ '--x': `${x}%`, '--y': `${y}%`, '--px': `${px}%`, '--py': `${py}%`, '--i': i }}>
              {w}
            </li>
          );
        })}
      </ul>
      <Link class="whyte-explore" href="/orchard">
        Explore the orchard
      </Link>
      <Link class="whyte-ring" href="/plant" aria-label="Raise a seedling" />
    </section>
  );
}
