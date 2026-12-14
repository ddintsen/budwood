// What every screen does while it reads, and when the read fails.
import { useEffect } from 'preact/hooks';
import { Link } from '../router.jsx';
import { CONFIG, PREVIEW } from '../config.js';
import { Scene } from '../scene/Scene.jsx';
import { SAMPLE_GROWN, SAMPLE_LABEL } from '../trees.js';

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Budwood` : 'Budwood';
  }, [title]);
}

/** A screen with nothing to show: the orchard, the plain words and the way on. */
export function Empty({ title, line, children }) {
  // it may take the place of a longer screen (the planting form, once the seedling is raised): it starts at its top
  useEffect(() => {
    if (globalThis.scrollY > 0) globalThis.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  return (
    <>
      <Scene grown={SAMPLE_GROWN} shot="lost" label={SAMPLE_LABEL} />
      <main id="main" class="page chapter" tabIndex={-1}>
        <header class="open">
          <h1 class="rise">{title}</h1>
          <p class="lead rise" style={{ '--i': 1 }}>
            {line}
          </p>
          <div class="actions rise" style={{ '--i': 2 }}>
            {children}
          </div>
        </header>
      </main>
    </>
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
      <p>{PREVIEW ? 'Reading the preview orchard.' : `Reading the orchard from ${CONFIG.short}.`}</p>
    </main>
  );
}

export function ReadFailed({ error, retry, title = 'The orchard did not load' }) {
  useTitle(title);
  return (
    <Empty title={title} line={error?.message || 'The node did not answer.'}>
      <button class="button primary" type="button" onClick={retry}>
        Try again
      </button>
      <Link class="button secondary" href="/orchard">
        See the orchard
      </Link>
    </Empty>
  );
}
