// The parts of every inner page, copied from the references (docs/design/REFERENCES.md R36 to R41): a picture of the orchard
// fixed behind the page with a veil that deepens as it scrolls; a cover with one huge thin title (Riotters, mesh3d);
// tall cards that run sideways (Brandon Yasin).
import { useEffect, useRef, useState } from 'preact/hooks';
import { Plate } from './parts.jsx';
import { Scene } from '../scene/Scene.jsx';
import { growTree, SAMPLE } from '../trees.js';
import { Link } from '../router.jsx';

const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

const { grown: ORCHARD } = growTree(SAMPLE, 0);

/**
 * The orchard behind the page: the picture of it until the live scene has drawn, then the scene itself, fixed, with the
 * lens flying along the page as you scroll (EverSwap's camera). A veil of blue deepens as the page goes on.
 */
export function Backdrop({ plate }) {
  return (
    <>
      <div class="backdrop" aria-hidden="true">
        <Plate id={plate} />
      </div>
      <Scene grown={ORCHARD} stage bare flight={[1.4, 5.6]} label="The orchard in daylight: a blossoming tree among the founder trees." />
      <div class="veil" aria-hidden="true" />
    </>
  );
}

/** The opening: the name of the page, huge and thin, low on the picture; one line under it and a cue to scroll. */
export function Cover({ plate, title, lead, children }) {
  return (
    <>
      <Backdrop plate={plate} />
      <div class="cover">
        <h1 data-long={title.length > 14 ? '' : undefined}>{title}</h1>
        <div class="cover-foot">
          {lead && <p class="lead">{lead}</p>}
          {children}
          <span class="cue" aria-hidden="true">
            Scroll
          </span>
        </div>
      </div>
    </>
  );
}

/**
 * Tall cards in a row that the scroll walks sideways while the page holds (Brandon Yasin's cases / archive / about).
 * Without the pin (a phone, reduced motion) the row is an ordinary swipe.
 */
export function Cards({ label, kind = '', children, ...rest }) {
  const box = useRef(null);
  const track = useRef(null);
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    const mq = matchMedia('(min-width: 900px) and (min-height: 540px)');
    let reach = 0;
    const measure = () => {
      if (!box.current || !track.current) return; // left the page between two events
      const pin = mq.matches && !calm();
      setPinned(pin);
      if (!pin) return;
      reach = Math.max(0, track.current.scrollWidth - window.innerWidth + 2 * parseFloat(getComputedStyle(track.current).paddingLeft));
      box.current.style.height = `${window.innerHeight + reach}px`;
      run();
    };
    const run = () => {
      if (!reach || !box.current || !track.current) return;
      const p = clamp(-box.current.getBoundingClientRect().top / Math.max(1, box.current.offsetHeight - window.innerHeight), 0, 1);
      track.current.style.setProperty('--x', `${(-p * reach).toFixed(1)}px`);
      box.current.style.setProperty('--p', p.toFixed(3));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track.current);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', run, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', run);
    };
  }, []);
  return (
    <section class="cards" ref={box} data-pinned={pinned ? '' : undefined} {...rest}>
      <div class="cards-stage">
        <ul class={`cards-track${kind ? ` ${kind}` : ''}`} ref={track} aria-label={label}>
          {children}
        </ul>
        <div class="cards-bar" aria-hidden="true">
          <i />
        </div>
      </div>
    </section>
  );
}

/** One tall card: the name at the top left, its number at the top right, the picture, a line under it. */
export function Card({ n, name, meta, children, to, label }) {
  return (
    <li class="card plot">
      <Link href={to} aria-label={label}>
        <span class="card-top">
          <span class="name">{name}</span>
          {n && (
            <span class="card-n" aria-hidden="true">
              {String(n).padStart(2, '0')}
            </span>
          )}
        </span>
        <span class="card-art">{children}</span>
        {meta && <span class="meta">{meta}</span>}
      </Link>
    </li>
  );
}
