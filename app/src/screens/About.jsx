// About: one sentence to a screen, on the centre axis of the orchard, each with its one way on. The lens walks in
// from high over the meadow to the tree while the page is read (scene3d/shots.js, about).
import { PREVIEW } from '../config.js';
import { Link } from '../router.jsx';
import { Scene } from '../scene/Scene.jsx';
import { SAMPLE_GROWN, SAMPLE_LABEL } from '../trees.js';
import { useTitle } from './common.jsx';

export function About() {
  useTitle('About');
  return (
    <>
      <Scene grown={SAMPLE_GROWN} shot="about" label={SAMPLE_LABEL} />
      <main id="main" class="page chapter" tabIndex={-1}>
        <header class="open long">
          <h1 class="rise">
            Budwood is the wood a grower <em>cuts buds</em> from, so one tree can <em>live on</em> in many other hands.
          </h1>
          <div class="actions rise" style={{ '--i': 1 }}>
            <Link class="button primary" href="/how">
              How it works
            </Link>
          </div>
        </header>
        <section class="say big" aria-labelledby="ab-living">
          <h2 id="ab-living">
            One <em>living</em> orchard
          </h2>
          <Link class="button primary" href="/orchard">
            See the orchard
          </Link>
        </section>
        <section class="say">
          <h2>
            A seed starts over. A cutting <em>carries on</em>: the same wood, somewhere new, under the same name.
          </h2>
          <Link class="button secondary" href="/how">
            How it works
          </Link>
        </section>
        <section class="say">
          <h2>
            {PREVIEW ? 'Once on chain, the contract keeps' : 'The chain keeps'} <em>who took from whom</em>, and when. Nobody, its author included, can quietly rewrite it.
          </h2>
          <Link class="button secondary" href="/proof">
            Check the proof
          </Link>
        </section>
        <section class="say">
          <h2>
            No token, no price, no market. <em>Nothing to win</em> and no ranking, on Gno.land, where the source is there to read.
          </h2>
          <Link class="button secondary" href="/questions">
            Ask a question
          </Link>
        </section>
      </main>
    </>
  );
}
