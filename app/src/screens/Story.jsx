// The story: six screens in ordinary scroll over one world (no pinning, no hijack). As a screen comes in, the one lens
// moves to it. Words stand on open sky; the night shows only the acts the preview's record holds, and the last screen
// only the trees the reader really has. Without 3D each screen is a flat still with the same words.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Link } from '../router.jsx';
import { chain } from '../boot.js';
import { PREVIEW } from '../config.js';
import { dataVersion, useStore } from '../store.js';
import { useBlock } from '../clock.js';
import { loseWorld, worldStore } from '../world.js';
import { walletStore } from '../wallet/wallet.js';
import { reduced } from '../scene/measure.js';
import { isMine, number } from '../trees.js';
import { ageAt, grow, GEN_START } from '../rules.js';
import { actsOf, orchardAt, readOrchard, rewindRange } from '../story/acts.js';
import { Drawing } from './parts.jsx';
import { useTitle } from './common.jsx';
import { WISHES, wishName } from '../wishes.js';
import { preload3D } from '../scene3d/preload.js';

const SCENE_LABELS = [
  'At blue hour a lit lantern stands on the grass before a grown blossoming tree.',
  'A lantern on the grass beside the grown tree. A light leaves the crown with a cutting.',
  'A lantern lights the way to a new tree that rises from the ground, generation by generation.',
  'A young tree with paper tags of wishes hanging from its twigs, a lantern on the grass.',
  `The orchard at night. Lights fly between the trees for the acts recorded ${PREVIEW ? 'in this preview' : 'in the orchard'}.`,
  'A lantern in the night orchard, under the lights that fly between the trees.',
];

const SEEN = 'budwood.story.seen';
const readSeen = () => {
  try {
    return JSON.parse(localStorage.getItem(SEEN) ?? 'null');
  } catch {
    return null;
  }
};
const writeSeen = (v) => {
  try {
    localStorage.setItem(SEEN, JSON.stringify(v));
  } catch {
    /* the story reads the same without it */
  }
};

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);

/** A line set in words that rise out of a mask one after another when the chapter comes into view (modern.css .rw). */
function Rise({ text, from = 0 }) {
  const words = text.split(' ');
  return words.map((w, i) => (
    <>
      <span class="rw" key={i}>
        <i style={{ '--i': from + i }}>{w}</i>
      </span>
      {i < words.length - 1 ? ' ' : ''}
    </>
  ));
}

/** Where the reader is, 0 (first screen) to 5 (last): a screen counts as it comes up over the one before. */
function progressOf(main) {
  const H = window.innerHeight;
  let s = 0;
  const chapters = main.querySelectorAll('.chapter');
  for (let i = 1; i < chapters.length; i++) {
    const k = clamp(1 - chapters[i].getBoundingClientRect().top / H);
    if (k <= 0) break;
    s = i - 1 + k;
  }
  return s;
}

function useActive(mainRef) {
  const [active, set] = useState(0);
  useEffect(() => {
    let frame = 0;
    const run = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => mainRef.current && set(Math.round(progressOf(mainRef.current))));
    };
    run();
    window.addEventListener('scroll', run, { passive: true });
    window.addEventListener('resize', run);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', run);
      window.removeEventListener('resize', run);
    };
  }, []);
  return active;
}

/** The orchard's record, read again when a transaction confirms. */
function useRecord() {
  const { n } = useStore(dataVersion);
  const [state, set] = useState({ status: 'loading', trees: [] });
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    readOrchard(chain).then(
      (r) => live && set({ status: 'ok', ...r }),
      (error) => live && set({ status: 'error', trees: [], error }),
    );
    return () => {
      live = false;
    };
  }, [n, tries]);
  return { ...state, retry: () => setTries((t) => t + 1) };
}

/** The world behind the words, once its code has arrived: the engine lends its lens to the story's director. */
function Stage({ mainRef, label, onStage, onFrame }) {
  const boxRef = useRef(null);
  const calls = useRef({});
  calls.current = { onStage, onFrame };
  useEffect(() => {
    let live = true;
    let handle = null;
    // the engine is built with its painted art: preload3D() waits for that too
    Promise.all([import('../scene3d/engine.js'), import('../scene3d/story.js'), preload3D()]).then(
      ([{ engineFor }, { makeStory }]) => {
        if (!live) return;
        try {
          const engine = engineFor('dusk');
          let director = null;
          const box = boxRef.current;
          const hooks = {
            size: () => [box.clientWidth, box.clientHeight],
            held: () => window.budwoodHeld,
            // how far down the page the reader is, in screens: the lens sways a little with it, so the scene is never still
            scroll: () => window.scrollY / window.innerHeight,
            // nothing is drawn once the closing words have covered the screen
            target() {
              const main = mainRef.current;
              if (!main || main.querySelector('.story-end').getBoundingClientRect().top <= 0) return null;
              return progressOf(main);
            },
            onFrame: (view, anchors) => handle && calls.current.onFrame(view, anchors.map((p) => handle.point(p))),
          };
          const host = { onReady: () => live && mainRef.current?.setAttribute('data-stage', 'ready'), onLost: loseWorld };
          handle = engine.direct(box, host, (pieces) => (director = makeStory(pieces, hooks)));
          calls.current.onStage(director);
        } catch (error) {
          console.warn('3D story unavailable', error);
          loseWorld();
        }
      },
      () => live && loseWorld(),
    );
    return () => {
      live = false;
      calls.current.onStage(null);
      handle?.release();
    };
  }, []);
  return <div ref={boxRef} class="story-stage" role="img" aria-label={label} />;
}

/** A point on the cord, which sags a little. */
const onCord = (w, t) => {
  const u = 1 - t;
  return [u * u * 7 + 2 * u * t * (w / 2) + t * t * (w - 7), u * u * 19 + 2 * u * t * 34 + t * t * 19];
};

/** A range laid as a raffia cord with a knot for its thumb. */
function Cord({ min, max, value, onInput, label, text, width = 232 }) {
  const [x, y] = onCord(width, max > min ? clamp((value - min) / (max - min)) : 1);
  const rope = `M7 19Q${width / 2} 34 ${width - 7} 19`;
  return (
    <label class="turn inline">
      <span class="cord" style={{ width: `${width}px` }}>
        <svg viewBox={`0 0 ${width} 44`} width={width} height="44" aria-hidden="true" focusable="false">
          <path class="fray" d={`M8 19q-6-3-9-8M8 19q-8 0-11 1M8 19q-5 4-8 11M${width - 8} 19q6-3 9-8M${width - 8} 19q8 0 11 1M${width - 8} 19q5 4 8 11`} />
          <path class="rope" d={rope} />
          <path class="lay" d={rope} />
          <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <circle class="knot" r="9" />
            <path class="wrap" d="M-7-4Q0 1 7-5M-8 2Q0 7 8 .5M-4 7.500Q1 3 6 6" />
          </g>
        </svg>
        <input type="range" min={min} max={max} step="1" value={value} aria-label={label} aria-valuetext={text} onInput={(e) => onInput(Number(e.currentTarget.value))} />
      </span>
      <span class="word">{text}</span>
    </label>
  );
}

/** The age of a tree at a block, its elongation in coarse steps so it is not rebuilt with every block. */
const stageOf = (t, height) => {
  const { age, elongation } = ageAt(Math.max(height - t.plantedAt, 0));
  return { age, elongation: Math.round(elongation / 250) * 250 };
};
const grownAs = (t, { age, elongation }) => grow({ seed: t.seed, habit: t.habit, blossom: t.blossom, leaf: t.leaf, age, elongation, grafts: t.grafts });

// the screens as flat pictures, rendered from the same 3D scene by scripts/pictures.mjs
const STILLS = import.meta.glob('../assets/stills/*.webp', { eager: true, query: '?url', import: 'default' });
const picture = (name) => STILLS[`../assets/stills/${name}.webp`];

/** Without 3D: one screen's still of the scene, keeper and all; only the visitor's own trees are drawn over it. */
function Still({ scene, shot = String(scene), trees = [] }) {
  const loading = scene ? 'lazy' : 'eager';
  return (
    <div class={`still still-${scene}`}>
      <picture>
        <source media="(max-width: 699px), (orientation: portrait)" srcset={picture(`narrow-${shot}`)} />
        <img src={picture(`wide-${shot}`)} alt={SCENE_LABELS[scene]} loading={loading} decoding="async" />
      </picture>
      {trees.length > 0 && (
        <div class="still-trees">
          {trees.map((t, i) => (
            <Drawing key={i} class="still-tree" grown={t.grown} frame={t.frame} />
          ))}
        </div>
      )}
    </div>
  );
}

function ActLine({ a }) {
  const tree = <Link href={`/tree/${a.tree}`}>{a.name}</Link>;
  return (
    <li>
      <span class="act-block">Block {number(a.block)}</span>
      <span>
        {a.kind === 'plant' ? (
          <>{tree} was planted</>
        ) : a.kind === 'cut' ? (
          <>
            {tree} was cut from <Link href={`/tree/${a.from}`}>{a.fromName}</Link>
          </>
        ) : a.kind === 'gift' ? (
          <>
            {tree} was left by <Link href={`/tree/${a.from}`}>{a.fromName}</Link> and accepted, with the wish “{wishName(a.wish)}”
          </>
        ) : (
          <>
            {tree} took a branch from <Link href={`/tree/${a.from}`}>{a.fromName}</Link>
          </>
        )}
      </span>
    </li>
  );
}

const names = (list) =>
  list.map((t, i) => (
    <span key={t.id}>
      {i === 0 ? '' : i === list.length - 1 ? ' and ' : ', '}
      <Link href={`/tree/${t.id}`}>{t.name}</Link>
    </span>
  ));

export function Story() {
  useTitle('Leave something that keeps growing');
  const { gl } = useStore(worldStore);
  const wallet = useStore(walletStore);
  const calm = useMemo(reduced, []);
  const mainRef = useRef(null);
  const [director, setDirector] = useState(null);
  const active = useActive(mainRef);
  const height = useBlock();
  const record = useRecord();

  // ---- scene 3: the new tree at the generation the reader holds it
  const [gen, setGen] = useState(calm ? 7 : 1);
  const held = useRef(false);
  useEffect(() => {
    if (calm || active !== 2 || held.current) return undefined;
    const id = setInterval(() => {
      setGen((g) => {
        if (g >= 7 || held.current) {
          held.current = true;
          clearInterval(id);
          return g;
        }
        return g + 1;
      });
    }, 900);
    return () => clearInterval(id);
  }, [active === 2]);
  useEffect(() => director?.setGeneration(gen), [director, gen]);

  // ---- scene 4: the wishes gather
  const [gathered, setGathered] = useState(false);
  useEffect(() => {
    if (active === 3) setGathered(true);
  }, [active]);

  // ---- scene 5: the recorded acts, and the orchard at the block the rewind stands on
  const allActs = useMemo(() => actsOf(record.trees), [record.trees]);
  const now = Math.max(height, record.height ?? 0);
  const [rewind, setRewind] = useState(null); // a block, or null for now
  const range = rewindRange(allActs, now);
  const at = rewind === null || !range ? now : clamp(rewind, range.min, range.max);
  const then = useMemo(() => orchardAt(record.trees, at), [record.trees, at]);
  const acts = useMemo(() => actsOf(then), [then]);
  const orchardKey = then
    .filter((t) => !t.founder)
    .map((t) => {
      const a = stageOf(t, at);
      return `${t.id}.${a.age}.${a.elongation}.${t.grafts.length}`;
    })
    .join();
  useEffect(() => {
    if (record.status === 'ok') director?.setRecord(then, acts);
  }, [director, record.status, orchardKey]);

  // ---- scene 6: only what the reader really has
  const yours = record.trees.filter((t) => !t.founder && (PREVIEW || isMine(t, wallet.address))).sort((a, b) => a.plantedAt - b.plantedAt || a.id - b.id);
  const carriersOf = (id) => record.trees.filter((t) => t.id !== id && t.grafts.some((g) => g.from === id));
  const hero = yours.find((t) => carriersOf(t.id).length) ?? yours[0] ?? null;
  const carriers = hero ? carriersOf(hero.id) : [];
  const stage = hero ? stageOf(hero, now) : null;
  const heroKey = hero ? `${hero.id}.${hero.seed}.${stage.age}.${stage.elongation}.${hero.grafts.length}` : '';
  const heroGrown = useMemo(() => (hero ? grownAs(hero, stage) : null), [heroKey]);
  useEffect(() => {
    director?.setHero(hero ? { id: hero.id, key: heroKey, grown: heroGrown } : null, carriers.length);
  }, [director, heroKey, carriers.length]);

  const [seen] = useState(readSeen);
  useEffect(() => {
    if (active === 5 && hero) writeSeen({ block: now, id: hero.id, seed: hero.seed, planted: hero.plantedAt });
  }, [active === 5, hero?.id]);
  const before = hero && seen && seen.id === hero.id && seen.seed === hero.seed && seen.planted === hero.plantedAt && seen.block < now ? { block: seen.block, age: ageAt(seen.block - hero.plantedAt).age } : null;

  const [replay, setReplay] = useState(null); // { block, gen, grown } while the tree is replayed from its planting
  const playing = useRef(0);
  useEffect(() => () => void (playing.current += 1), []);
  const runReplay = () => {
    const run = (playing.current += 1);
    // one step for each generation it has reached: the block that brought it, with the cuttings bound by then
    const steps = Array.from({ length: stage.age }, (_, i) => {
      const block = hero.plantedAt + GEN_START[i];
      const last = i === stage.age - 1;
      return { block, gen: i + 1, grown: last ? heroGrown : grownAs(orchardAt([hero], block)[0], { age: i + 1, elongation: 1000 }) };
    });
    const say = (i) => run === playing.current && setReplay(i < 0 ? null : steps[i]);
    if (director) return void director.startReplay(steps, say);
    steps.forEach((_, i) => setTimeout(() => say(i), i * 700));
    setTimeout(() => say(-1), steps.length * 700);
  };

  // ---- the strings of the wish tags, from the branches of the new tree to the tags
  const tagRefs = useRef([]);
  const twineRef = useRef(null);
  const hang = (view, anchors) => {
    const svg = twineRef.current;
    if (!svg) return;
    const show = view.narrow ? 0 : clamp(1 - Math.abs(view.s - 3) * 5);
    svg.style.opacity = String(show);
    if (!show) return;
    const holes = tagRefs.current.map((el, i) => {
      const r = el?.getBoundingClientRect();
      return r ? { i, x: r.left + 16, y: r.top + r.height / 2 } : null;
    });
    const paths = svg.children;
    for (const el of paths) el.removeAttribute('d');
    // each tag hangs from the nearest wood on screen above its hole, a different twig for each
    const taken = new Set();
    for (const t of holes) {
      if (!t) continue;
      let best = -1;
      let cost = Infinity;
      anchors.forEach(([x, y], k) => {
        const drop = t.y - y;
        if (taken.has(k) || y < 24 || drop < 26 || drop > 240) return;
        const c = Math.abs(x - t.x) * 1.6 + drop;
        if (c < cost) [best, cost] = [k, c];
      });
      if (best < 0) continue;
      anchors.forEach(([x, y], k) => Math.hypot(x - anchors[best][0], y - anchors[best][1]) < 34 && taken.add(k));
      const [x, y] = anchors[best];
      paths[t.i].setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)}C${x.toFixed(1)} ${((y + t.y) / 2).toFixed(1)} ${t.x.toFixed(1)} ${(t.y - 30).toFixed(1)} ${t.x.toFixed(1)} ${t.y.toFixed(1)}`);
    }
  };

  // a new screen opens at its top, whatever was read before it
  useLayoutEffect(() => window.scrollTo(0, 0), []);

  // a chapter's words come up when it is a third in view, and stay
  useEffect(() => {
    const chapters = [...mainRef.current.querySelectorAll('.chapter, .story-end')];
    if (calm || !('IntersectionObserver' in window)) {
      for (const c of chapters) c.setAttribute('data-in', '');
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) (e.target.setAttribute('data-in', ''), io.unobserve(e.target));
      },
      { threshold: 0.28 },
    );
    for (const c of chapters) io.observe(c);
    return () => io.disconnect();
  }, []);

  // without 3D: the trees people planted are drawn over the night's still; the founders are in the picture already
  const flatNight = gl ? [] : then.filter((t) => !t.founder).slice(0, 3).map((t) => ({ grown: grownAs(t, stageOf(t, at)) }));
  const flatHero = hero ? [{ grown: replay?.grown ?? heroGrown, frame: heroGrown }] : [];

  return (
    <main id="main" class="story" tabIndex={-1} ref={mainRef}>
      {gl && <Stage mainRef={mainRef} label={SCENE_LABELS[active]} onStage={setDirector} onFrame={hang} />}
      {gl && (
        <svg ref={twineRef} class="story-twine" aria-hidden="true" focusable="false">
          {WISHES.map((w) => (
            <path key={w} />
          ))}
        </svg>
      )}

      <section class="chapter ch-table" aria-labelledby="story-title">
        {!gl && <Still scene={0} />}
        <div class="words">
          <h1 id="story-title">
            <Rise text="Leave something that keeps growing." />
          </h1>
          <h2>A tag on the table.</h2>
          <p class="lead">At dusk a cutting waits on the table, with a tag tied to it. Someone left it for whoever came next.</p>
        </div>
      </section>

      <section class="chapter ch-cut" aria-labelledby="ch-cut">
        {!gl && <Still scene={1} />}
        <div class="words">
          <h2 id="ch-cut">
            <Rise text="The cut, and the carry." />
          </h2>
          <p class="lead">A cutting is a copy of living wood. The tree it came from loses nothing.</p>
        </div>
      </section>

      <section class="chapter ch-rise" aria-labelledby="ch-rise">
        {!gl && <Still scene={2} shot={`2-${gen}`} />}
        <div class="words">
          <h2 id="ch-rise">
            <Rise text="It rises, block by block." />
          </h2>
          <p class="lead">A tree is computed from a seed and the blocks since it was planted.</p>
          <div class="control">
            <Cord
              min={1}
              max={7}
              value={gen}
              label="Generation of the tree"
              text={`Generation ${gen} of 7`}
              onInput={(v) => {
                held.current = true;
                setGen(v);
              }}
            />
          </div>
          <p class="block-now">{gen === 1 ? 'As planted' : `Reached ${number(GEN_START[gen - 1])} blocks after planting`}</p>
          <p class="status">
            {record.status === 'error' ? 'The block height did not load.' : PREVIEW ? `Preview chain, computed in this browser, now at block ${number(now)}.` : `Onyx is now at block ${number(now)}.`}
          </p>
        </div>
      </section>

      <section class="chapter ch-leave" aria-labelledby="ch-leave">
        {!gl && <Still scene={3} />}
        <div class="words">
          <h2 id="ch-leave">
            <Rise text="Leave one for the next." />
          </h2>
          <p class="lead">Whoever receives a cutting can leave one in turn, with a wish. The wishes travel with the wood.</p>
          <p class="status">Leave a cutting from any tree of yours.</p>
        </div>
        <ul class={`hung-wishes${gathered ? ' gathered' : ''}`} aria-label="The eight wishes">
          {WISHES.map((w, i) => (
            <li key={w} ref={(el) => (tagRefs.current[i] = el)} style={{ '--i': i }}>
              {w}
            </li>
          ))}
        </ul>
      </section>

      <section class="chapter ch-night" aria-labelledby="ch-night">
        {!gl && <Still scene={4} trees={flatNight} />}
        <div class="words">
          <h2 id="ch-night">
            <Rise text="Every light is a hand." />
          </h2>
          <p class="lead">A firefly crossing between two trees is a graft. A light rising from one is a planting.</p>
          {record.status === 'loading' && <p class="quiet">Reading the orchard.</p>}
          {record.status === 'error' && (
            <p class="quiet">
              The orchard did not load.{' '}
              <button class="textbutton" type="button" onClick={record.retry}>
                Try again
              </button>
            </p>
          )}
          {record.status === 'ok' &&
            (acts.length ? (
              <ol class="acts" aria-label={PREVIEW ? 'Acts in the preview chain, newest first' : 'Acts in the orchard, newest first'}>
                {acts.slice(0, 5).map((a) => (
                  <ActLine key={`${a.kind}.${a.tree}.${a.block}.${a.from ?? ''}`} a={a} />
                ))}
              </ol>
            ) : (
              <p class="quiet">{allActs.length ? 'Nothing had been planted yet at this block.' : PREVIEW ? 'No one has planted or grafted in this preview yet.' : 'No one has planted or grafted yet.'}</p>
            ))}
          {acts.length > 5 && <p class="quiet">Earlier acts fly too.</p>}
          {range && (
            <div class="control">
              <Cord min={range.min} max={range.max} value={at} label="Rewind the orchard to a block" text={rewind === null ? 'Rewind' : `At block ${number(at)}`} onInput={(v) => setRewind(v >= range.max ? null : v)} />
            </div>
          )}
          <p class="invite">Make one and watch it fly</p>
          <div class="actions">
            <Link class="button primary" href="/tree/4?pick=1">
              Cut a branch
            </Link>
          </div>
        </div>
      </section>

      <section class="chapter ch-away" aria-labelledby="ch-away">
        {!gl && <Still scene={5} trees={flatHero} />}
        <div class="words">
          <h2 id="ch-away">
            <Rise text="While you were away." />
          </h2>
          {record.status !== 'ok' ? (
            <p class="quiet">{record.status === 'loading' ? 'Reading the orchard.' : 'The orchard did not load.'}</p>
          ) : hero ? (
            <>
              <p class="lead">{stage.age > 1 ? 'You did nothing. It grew.' : 'Just planted. It grows with every block.'}</p>
              <p class="fact">
                <Link href={`/tree/${hero.id}`}>{hero.name}</Link>, planted at block {number(hero.plantedAt)}: generation {stage.age} of 7 at block {number(now)}.
              </p>
              {before && before.age < stage.age && (
                <p class="fact">
                  When you were last here, at block {number(before.block)}, it stood at generation {before.age}.
                </p>
              )}
              {carriers.length > 0 && <p class="fact">Its wood also grows on {names(carriers)}.</p>}
              {yours.length > 1 && <p class="fact">Also yours: {names(yours.filter((t) => t.id !== hero.id).slice(0, 5))}.</p>}
              <div class="actions">
                <button class="button secondary" type="button" onClick={runReplay} disabled={!!replay}>
                  Replay from planting
                </button>
                <span class="replay-at" aria-live="polite">
                  {replay ? `Block ${number(replay.block)}, generation ${replay.gen}` : ''}
                </span>
              </div>
            </>
          ) : (
            <>
              <p class="lead">Nothing of yours grows here yet.</p>
              <p class="fact">Raise a seedling and come back: it will have grown without you.</p>
              <div class="actions">
                <Link class="textlink" href="/plant">
                  Raise a seedling
                </Link>
              </div>
            </>
          )}
          {hero && (
            <p class="status">
              Your trees and what grew from them are in <Link href="/garden">your garden</Link>.
            </p>
          )}
        </div>
      </section>

      <section class="story-end" aria-labelledby="story-end">
        <h2 id="story-end">
          <Rise text="Leave something that keeps growing." />
        </h2>
        <div class="actions">
          <Link class="button primary" href="/tree/4?pick=1">
            Cut a branch
          </Link>
          <Link class="button secondary" href="/how">
            How it works
          </Link>
        </div>
      </section>
    </main>
  );
}
