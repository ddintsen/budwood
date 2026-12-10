// What every screen does while it reads, and when the read fails.
import { useEffect } from 'preact/hooks';
import { Link } from '../router.jsx';
import { Strip } from '../ui.jsx';
import { PREVIEW } from '../config.js';

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Budwood` : 'Budwood';
  }, [title]);
}

/** The page under the header is pale: the header is set in ink. */
export function useInk() {
  useEffect(() => {
    document.documentElement.setAttribute('data-ink', '');
    return () => document.documentElement.removeAttribute('data-ink');
  }, []);
}

/**
 * A screen that is a scene: its words stand on the first screen beside the tree, the true line about the tree is at the
 * foot of that screen, and anything more follows below on the ground.
 */
export function Screen({ children, below = null, sample = false, class: cls = '', ...rest }) {
  return (
    <main id="main" class="scene-page" tabIndex={-1} {...rest}>
      <div class={`screen${cls ? ` ${cls}` : ''}`}>{children}</div>
      <Strip sample={sample} />
      {below && <div class="below">{below}</div>}
    </main>
  );
}

/** The header is set in ink only while the pale part of a page lies under it. */
export function useInkOver(selector) {
  useEffect(() => {
    let mine = false;
    const run = () => {
      const r = document.querySelector(selector)?.getBoundingClientRect();
      if (!r && !mine) return;
      mine = !!r && r.top < 70 && r.bottom > 70;
      document.documentElement.toggleAttribute('data-ink', mine);
    };
    run();
    window.addEventListener('scroll', run, { passive: true });
    window.addEventListener('resize', run);
    return () => {
      window.removeEventListener('scroll', run);
      window.removeEventListener('resize', run);
      if (mine) document.documentElement.removeAttribute('data-ink');
    };
  }, [selector]);
}

/**
 * A screen with nothing to show: the fact of it runs huge across the orchard, then the plain words and the way on.
 */
export function Empty({ word, title, line, children }) {
  useInk();
  const run = `${word} // `.repeat(4);
  return (
    <main id="main" class="em" tabIndex={-1}>
      <div class="em-stage" aria-hidden="true">
        <p class="em-word">
          <span>{run}</span>
          <span>{run}</span>
        </p>
      </div>
      <h1>{title}</h1>
      <p class="em-line">{line}</p>
      <div class="actions">{children}</div>
    </main>
  );
}

/* the lace of the first load's ring (index.html), drawn again: three circles of small overlapping arcs */
const circle = (r, n, k) =>
  Array.from({ length: n }, (_, i) => {
    const at = (j) => `${(100 + r * Math.cos((j / n) * 2 * Math.PI)).toFixed(1)} ${(100 + r * Math.sin((j / n) * 2 * Math.PI)).toFixed(1)}`;
    return `M${at(i)}A${k} ${k} 0 0 1 ${at(i + 1)}`;
  }).join('');
const LACE = circle(87, 38, 8.4) + circle(78.4, 38, 7.8) + circle(69.5, 38, 7);

/** The ring and one line while the orchard is read. */
export function Reading({ what }) {
  useTitle('Reading the orchard');
  return (
    <main id="main" class="wait" tabIndex={-1} aria-busy="true">
      <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <path class="wait-lace" d={LACE} />
        <circle class="wait-arc" cx="100" cy="100" r="56" />
      </svg>
      <h1>{what}</h1>
      <p>{PREVIEW ? 'Reading the preview orchard.' : 'Reading the orchard from Onyx.'}</p>
    </main>
  );
}

export function ReadFailed({ error, retry, title = 'The orchard did not load' }) {
  useTitle(title);
  return (
    <Empty word="NO ANSWER" title={title} line={error?.message || 'The node did not answer.'}>
      <button class="button primary" type="button" onClick={retry}>
        Try again
      </button>
      <Link class="button secondary" href="/orchard">
        See the orchard
      </Link>
    </Empty>
  );
}
