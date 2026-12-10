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

const FILM_NOTE = 'About two and a half minutes, read by a synthetic voice. The scenes that plant and graft are filmed in the preview, and say so on the screen. Music: “Daybreak” by Kevin MacLeod (incompetech.com), CC BY 4.0.';

// What is planned, in the order it is meant to be built. None of it exists yet, and the page says so.
const NEXT = [
  ['Seasons', 'The orchard already keeps its time in blocks. Next the block clock turns the seasons: blossom, fruit, leaf fall, rest. The same tree looks different each time you come back.'],
  ['New varieties', 'A tree that carries two blossoms can set seed: a new variety the contract works out from both lines and names after both growers. Still no token and no price.'],
  ['The orchard reads the chain', 'The same world becomes a living picture of Gno.land: a block is a day, a busy hour is wind in the crowns, a new contract is a seedling at the orchard’s edge, and the packages it builds on are limbs grafted onto its tree. You walk through what the chain is doing instead of reading a table.'],
  ['Groves for others', 'A project, a community or an event plants a grove of its own: its members’ trees and the cuttings they passed to each other, drawn by the contract.'],
];
const NEXT_NOTE = 'Plans, in the order we mean to build them. None of this is on chain yet.';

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
        <section class="band" id="next" aria-labelledby="ab-next">
          <h2 id="ab-next">What grows next</h2>
          <ul class="rows">
            {NEXT.map(([step, words]) => (
              <li key={step}>
                <b>{step}</b>
                <span>{words}</span>
              </li>
            ))}
          </ul>
          <p class="band-note">{NEXT_NOTE}</p>
          <p class="band-note">
            The same plans by quarter:{' '}
            <a href="https://github.com/ddintsen/budwood/blob/main/ROADMAP.md" target="_blank" rel="noopener noreferrer">the roadmap</a>. Updates:{' '}
            <a href="https://dorahacks.io/buidl/53997/milestones" target="_blank" rel="noopener noreferrer">milestones on DoraHacks</a>.
          </p>
        </section>
      </main>
    </>
  );
}
