// What every screen does while it reads, and when the read fails.
import { useEffect } from 'preact/hooks';
import { Scene } from '../scene/Scene.jsx';
import { Link } from '../router.jsx';
import { Strip } from '../ui.jsx';
import { PREVIEW } from '../config.js';
import { growTree, SAMPLE } from '../trees.js';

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

const silhouette = growTree(SAMPLE, 0).grown;

/** A bare ink tree where a real one is not yet known. */
export const Bare = ({ label = 'A bare tree' }) => <Scene grown={silhouette} silhouette label={label} />;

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

/** Draws a bare ink tree and one line while the orchard is read. */
export function Reading({ what }) {
  useTitle('Reading the orchard');
  return (
    <>
      <Bare label="A bare tree while the orchard is read" />
      <Screen aria-busy="true">
        <h1 data-keep="text">{what}</h1>
        <p data-keep="text">{PREVIEW ? 'Reading the preview orchard.' : 'Reading the orchard from Onyx.'}</p>
      </Screen>
    </>
  );
}

export function ReadFailed({ error, retry, title = 'The orchard did not load' }) {
  useTitle(title);
  return (
    <>
      <Bare label="A bare tree: the orchard could not be read" />
      <Screen>
        <h1 data-keep="text">{title}</h1>
        <p data-keep="text">{error?.message || 'The node did not answer.'}</p>
        <div class="actions" data-ground>
          <button class="button primary" type="button" onClick={retry} data-keep="box">
            Try again
          </button>
          <Link class="button secondary" href="/orchard" data-keep="box">
            See the orchard
          </Link>
        </div>
      </Screen>
    </>
  );
}
