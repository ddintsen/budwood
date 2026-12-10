// The first screen's still: the same orchard, rendered beforehand (scripts/poster.mjs) and laid exactly where the
// live scene will stand, so it is the first picture a visitor sees and the live one takes its place without a step.
// The tag hangs on it from the start; the live scene, once mounted, hangs its own in the same place.
import { useLayoutEffect, useRef } from 'preact/hooks';
import { groundBand, measure } from './measure.js';
import { STILL, stageFor, stageTag, stillKind } from './place.js';
import { TagCard } from './TagCard.jsx';
import wide from '../assets/stills/poster-wide.webp';
import tall from '../assets/stills/poster-tall.webp';
import phone from '../assets/stills/poster-phone.webp';
import { here } from '../base.js';

const URLS = { wide, tall, phone };

export function Still({ tags, onShown }) {
  const ref = useRef(null);
  const cards = useRef([]);
  const strings = useRef([]);
  const shown = useRef(false);
  const sides = useRef([]);
  useLayoutEffect(() => {
    const el = ref.current;
    let frame = 0;
    const place = () => {
      const env = measure(groundBand());
      const set = stageFor(env);
      const kind = stillKind(env);
      const still = STILL[kind];
      el.style.backgroundImage = `url(${URLS[kind]})`;
      el.style.backgroundSize = `${still.W * set.s}px ${still.H * set.s}px`;
      el.style.backgroundPosition = `${set.px - still.px * set.s}px ${set.py - still.py * set.s}px`;
      // a window wider than the still (a low wide one, wider than 8:3) would show bare sky beside it: the picture goes
      // on to each side as its own mirror image, which meets it without a seam (owner, 10 Dec 2026: «баг»)
      const wide = still.W * set.s;
      const left = set.px - still.px * set.s;
      sides.current.forEach((side, i) => {
        if (!side) return;
        const at = i ? left + wide : left - wide;
        const seen = i ? at < env.W : left > 0;
        side.style.cssText = seen ? `left: ${at}px; top: ${set.py - still.py * set.s}px; width: ${wide}px; height: ${still.H * set.s}px; background-image: url(${URLS[kind]})` : 'display: none';
      });
      // the words on the table are placed from the stage: from the first picture on, not only once the 3D is here
      for (const [name, value] of [['--stage-x', `${set.px}px`], ['--stage-y', `${set.py}px`], ['--stage-s', String(set.s)]]) document.documentElement.style.setProperty(name, value);
      cards.current.forEach((card, i) => {
        if (!card) return;
        const hang = stageTag(set, i, card.offsetHeight || 60);
        card.style.cssText = `left: ${hang.left}px; top: ${hang.top}px`;
        strings.current[i]?.setAttribute('d', hang.d);
      });
      if (shown.current) return;
      shown.current = true;
      const picture = new Image();
      picture.src = URLS[kind];
      // decoded, then two frames for it to reach the screen
      const done = () => requestAnimationFrame(() => requestAnimationFrame(() => onShown?.()));
      picture.decode().then(done, done);
    };
    const again = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    // a frame later: the headline above is fitted to the width after this child has mounted, and again as its
    // typeface arrives, which moves the room the tree has
    again();
    window.addEventListener('resize', again);
    document.fonts?.ready.then(again);
    document.fonts?.addEventListener?.('loadingdone', again);
    const words = typeof ResizeObserver === 'function' ? new ResizeObserver(again) : null;
    for (const e of document.querySelectorAll('main, [data-keep]')) words?.observe(e);
    return () => {
      cancelAnimationFrame(frame);
      words?.disconnect();
      document.fonts?.removeEventListener?.('loadingdone', again);
      window.removeEventListener('resize', again);
      // gone to another page before the 3D came: its numbers must not stay behind
      if (here() !== '/') for (const name of ['--stage-x', '--stage-y', '--stage-s']) document.documentElement.style.removeProperty(name);
    };
  }, []);
  return (
    <>
      <div ref={ref} class="poster" aria-hidden="true">
        <i ref={(e) => (sides.current[0] = e)} />
        <i ref={(e) => (sides.current[1] = e)} />
      </div>
      {tags && (
        <>
          {tags.map((t, i) => (
            <TagCard key={t.name + i} tag={t} hold={(el) => (cards.current[i] = el)} class="tag hung" style="visibility: hidden" />
          ))}
          <svg class="twine" aria-hidden="true" focusable="false">
            {tags.map((t, i) => (
              <path key={t.name + i} ref={(el) => (strings.current[i] = el)} />
            ))}
          </svg>
        </>
      )}
    </>
  );
}
