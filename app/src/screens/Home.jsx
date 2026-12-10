// The home page is one flight through the orchard. The scroll moves the lens (scene3d/shots.js, HOME) and the page
// only says which words stand on the picture at each stretch of it: the name on the first screen, then five chapters,
// the same five the diamonds at the left edge count. Nothing here is a picture: the cloud the lens passes through, the
// tree that grows while you scroll and the wish tree at the end are all the one live scene.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Scene } from '../scene/Scene.jsx';
import { Link } from '../router.jsx';
import { growTree, SAMPLE } from '../trees.js';
import { useTitle } from './common.jsx';
import { WISHES } from '../wishes.js';
import { wishTree } from '../wishtree.js';
import { BlockNow } from './parts.jsx';

const { grown } = growTree(SAMPLE, 0);

/** The chapters, in screens of scrolling: read from `from` to `to`; the rail brings the page to `at`. */
const CHAPTERS = [
  { id: 'graft', n: '01', name: 'Graft', from: 1.3, to: 2.66, at: 2 },
  { id: 'away', n: '02', name: 'While you were away', from: 3.34, to: 5.56, at: 4.5 },
  { id: 'orchard', n: '03', name: 'The orchard', from: 6.02, to: 7.36, at: 6.7 },
  { id: 'pass', n: '04', name: 'Pass it on', from: 7.66, to: 8.86, at: 8.3 },
  { id: 'wishes', n: '05', name: 'The eight wishes', from: 9.6, to: 99, at: 10.4 },
];
const HERO_END = 0.42;
const SWAP = 9.2; // in the cloud before the last chapter the wish tree takes the sample's place
const LENGTH = 12; // screens of flight: the last stop of the path. Over the last screen night falls (ui.jsx, Footer)
/** What is said while the tree grows, and from which screen each line stands. */
const GROWS = [
  ['Someone takes a cutting', 0],
  ['It is bound onto their tree', 4.1],
  ['They leave one for a stranger', 4.62],
  ['It grows on while you sleep', 5.12],
];
/** Where the eight wishes float round the crown of the wish tree: [x, height, depth] from the foot of the trunk. */
const ROUND = [
  [-6.3, 8.7, 0.6],
  [-2.4, 11.3, -1.4],
  [2.2, 11.5, 1.2],
  [6.0, 9.3, -0.8],
  [7.0, 6.0, 1.6],
  [-7.2, 5.4, -1.2],
  [5.4, 2.9, 2.2],
  [-5.6, 2.6, 2.4],
];
const NOTES = Object.assign(
  WISHES.map((text, i) => ({ text, at: ROUND[i], left: ROUND[i][0] < 0 })),
  { label: 'The eight wishes' },
);
const NONE = [];
const POEM = ['Every gift', 'carries a wish', 'for the stranger', 'who takes the cutting', 'and keeps it growing'];

const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const screens = () => window.scrollY / Math.max(1, window.innerHeight);

export function Home() {
  useTitle('');
  const [here, setHere] = useState({ on: 'hero', grows: 0, wish: false, mark: -1 });
  const name = useRef(null);

  useEffect(() => {
    const run = () => {
      const p = screens();
      const chapter = CHAPTERS.find((c) => p >= c.from && p < c.to);
      const on = p < HERO_END ? 'hero' : (chapter?.id ?? '');
      let grows = 0;
      GROWS.forEach(([, from], i) => p >= from && (grows = i));
      let mark = -1;
      CHAPTERS.forEach((c, i) => p >= c.from - 0.4 && (mark = i));
      const wish = p > SWAP;
      // under a chapter's words the picture is a little deeper; between chapters (in cloud) it is left clear
      document.documentElement.toggleAttribute('data-deep', on !== 'hero' && on !== '');
      document.documentElement.toggleAttribute('data-gap', on === '');
      setHere((h) => (h.on === on && h.grows === grows && h.wish === wish && h.mark === mark ? h : { on, grows, wish, mark }));
    };
    run();
    window.addEventListener('scroll', run, { passive: true });
    window.addEventListener('resize', run);
    return () => {
      document.documentElement.removeAttribute('data-deep');
      document.documentElement.removeAttribute('data-gap');
      window.removeEventListener('scroll', run);
      window.removeEventListener('resize', run);
    };
  }, []);

  // The name stands in the orchard, between the lens and the tree: as the lens walks in it comes at the lens, grows and
  // is passed, the way the lens of the reference passes its own name.
  const lens = (cam) => {
    const el = name.current;
    if (!el) return;
    const NEAR = 0.5; // the share of the way to the tree at which the name stands
    const s = (1 - NEAR) / Math.max(0.03, cam.dolly - NEAR);
    el.style.transform = `translate3d(0, ${(cam.lift * 46 * s).toFixed(1)}px, 0) scale(${Math.min(s, 40).toFixed(4)})`;
    el.style.opacity = Math.max(0, Math.min(1, (3.6 - s) / 1.6)).toFixed(3);
  };

  // a keyboard that reaches a link of a chapter that is out of sight is taken to it
  const bring = (at) => () => {
    if (Math.abs(screens() - at) > 0.6) window.scrollTo({ top: at * window.innerHeight, behavior: 'auto' });
  };
  const go = (at) => (e) => {
    e.preventDefault();
    window.scrollTo({ top: at * window.innerHeight, behavior: calm() ? 'auto' : 'smooth' });
  };

  const on = (id) => (here.on === id ? ' on' : '');

  return (
    <>
      <Scene
        grown={here.wish ? wishTree() : grown}
        animKey={here.wish ? 'wish' : 'sample'}
        shot="home"
        scrub={!here.wish}
        notes={here.on === 'wishes' ? NOTES : NONE}
        onLens={lens}
        label={
          here.wish
            ? 'An example tree: white blossom on dark wood, carrying four grafted limbs in crimson, violet, apricot and coral blossom, each bound with raffia.'
            : 'Sample tree: white blossom on dark wood, with one grafted limb in crimson blossom, bound with raffia. It stands in the orchard, a lit lantern at its foot.'
        }
      />
      <main id="main" class="flight-page" tabIndex={-1}>
        <nav class="rail" aria-label="On this page">
          <ol>
            {CHAPTERS.map((c, i) => (
              <li key={c.id}>
                <a href={`#${c.id}`} aria-label={c.name} aria-current={here.mark === i ? 'true' : undefined} onClick={go(c.at)} />
              </li>
            ))}
          </ol>
        </nav>
        <div class="fly" style={{ '--screens': LENGTH + 1 }}>
          <div class="fly-pin">
            <section class={`fx fx-hero${on('hero')}`} aria-label="Budwood">
              <h1 class="sr-only">Budwood. Leave something that keeps growing.</h1>
              <p class="hero-name" aria-hidden="true">
                <span ref={name}>Budwood</span>
              </p>
              <div class="hero-foot">
                <p class="hero-line">Eight trees were planted on the Gno.land chain, and nobody owns them. Take a cutting, or leave one for a stranger with a wish.</p>
                <p class="start" aria-hidden="true">
                  Scroll to start
                </p>
              </div>
            </section>

            <section class={`fx fx-word${on('graft')}`} id="graft" aria-labelledby="graft-title" onFocusIn={bring(2)}>
              <p class="fx-num" aria-hidden="true">
                01
              </p>
              <div class="fx-mid">
                <p class="fx-over">Cut a branch, bind it to your tree</p>
                <h2 id="graft-title">Graft</h2>
                <p class="fx-plain">The limb keeps the blossom it came with, and the chain remembers whose tree it came from.</p>
              </div>
              <div class="fx-foot">
                <Link class="button primary" href="/tree/4?pick=1">
                  Cut a branch
                </Link>
              </div>
            </section>

            <section class={`fx fx-grow${on('away')}`} id="away" aria-labelledby="away-title" onFocusIn={bring(4.5)}>
              <p class="fx-num" aria-hidden="true">
                02
              </p>
              <div class="fx-top">
                <h2 id="away-title" class="fx-over">
                  While you were away
                </h2>
                <p class="fx-plain">The orchard keeps its time in blocks of the chain. A tree grows with each one, for seven generations, whether you are here or not.</p>
                <BlockNow />
              </div>
              <ol class="fx-says" data-at={here.grows}>
                {GROWS.map(([line], i) => (
                  <li key={line} class={here.grows === i ? 'on' : undefined}>
                    {line}
                  </li>
                ))}
              </ol>
            </section>

            <section class={`fx fx-word${on('orchard')}`} id="orchard" aria-labelledby="orchard-title" onFocusIn={bring(6.7)}>
              <p class="fx-num" aria-hidden="true">
                03
              </p>
              <div class="fx-mid">
                <p class="fx-over">Every branch here came to its tree from somebody else</p>
                <h2 id="orchard-title">The orchard</h2>
                <p class="fx-plain">The whole orchard is one contract that anyone can read. A variety keeps its name wherever its wood grows.</p>
              </div>
              <div class="fx-foot">
                <Link class="button primary" href="/orchard">
                  Enter the orchard
                </Link>
              </div>
            </section>

            <section class={`fx fx-say fx-pass${on('pass')}`} id="pass" aria-labelledby="pass-title" onFocusIn={bring(8.3)}>
              <p class="fx-num" aria-hidden="true">
                04
              </p>
              <div class="fx-mid">
                <p class="fx-over">Pass it on</p>
                <h2 id="pass-title">
                  A cutting you give away keeps growing in someone else’s <i>hands</i>.
                </h2>
              </div>
              <div class="fx-foot">
                <Link class="button primary say-go" href="/how">
                  See how it works
                </Link>
              </div>
            </section>

            <section class={`fx fx-wish${on('wishes')}`} id="wishes" aria-labelledby="wishes-title" onFocusIn={bring(10.4)}>
              <p class="fx-num" aria-hidden="true">
                05
              </p>
              <div class="fx-stanza">
                <h2 id="wishes-title">
                  {POEM.map((line) => (
                    <span key={line}>{line} </span>
                  ))}
                </h2>
                <p>One of eight wishes goes with each. No token, no price, no market.</p>
                {/* a wide screen hangs them round the crown (the notes of the scene); a phone has no room beside the tree
                    and sets them under it; and they are read out here either way */}
                <ul class="wishes" aria-label="The eight wishes">
                  {WISHES.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
                <div class="actions">
                  <Link class="button primary" href="/orchard">
                    Explore the orchard
                  </Link>
                  <Link class="button secondary" href="/plant">
                    Raise a seedling
                  </Link>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
