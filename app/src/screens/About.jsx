// About: one sentence to a screen, on the centre axis of the orchard, each with its one way on. The lens walks in
// from high over the meadow to the tree while the page is read (scene3d/shots.js, about).
import { useEffect, useRef, useState } from 'preact/hooks';
import { toHost } from '../base.js';
import { PREVIEW } from '../config.js';
import { Link } from '../router.jsx';
import { Scene } from '../scene/Scene.jsx';
import { SAMPLE_GROWN, SAMPLE_LABEL } from '../trees.js';
import { useTitle } from './common.jsx';

/** The story film (scripts/film): the poster and one pill until it is asked for, then the film with its own controls. */
function Film() {
  const video = useRef(null);
  const [on, setOn] = useState(false);
  const play = () => {
    setOn(true);
    video.current?.play().catch(() => {});
  };
  return (
    <section class="say film" id="film" aria-labelledby="ab-film">
      <h2 id="ab-film">
        The story of the orchard, <em>as a film</em>
      </h2>
      <div class="reel">
        <video ref={video} controls={on} preload="none" playsInline poster={toHost('/media/budwood-story.jpg')} aria-label="Budwood, the story film" onEnded={() => setOn(false)}>
          <source src={toHost('/media/budwood-story.mp4')} type="video/mp4" />
          <track kind="captions" src={toHost('/media/budwood-story.vtt')} srcLang="en" label="English" />
        </video>
        {!on && (
          <button class="button primary" type="button" onClick={play}>
            Play the film
          </button>
        )}
      </div>
      <p class="reel-note">{FILM_NOTE}</p>
    </section>
  );
}

const FILM_NOTE = 'About two and a half minutes, read by a synthetic voice. The scenes that plant and graft are filmed in the preview, and say so on the screen.';

export function About() {
  useTitle('About');
  // a link to the film (/about#film) arrives at it
  useEffect(() => {
    if (location.hash === '#film') requestAnimationFrame(() => document.getElementById('film')?.scrollIntoView());
  }, []);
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
        <Film />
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
