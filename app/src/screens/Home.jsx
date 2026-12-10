// The home page is one camera flight over a fixed 3D orchard: the scroll drives the lens, and each stop is a copy of one
// master (docs/design/COPY-MAP.md): EverSwap, then Atmos, the Symphony of Vines, Seasats and The Sea We Breathe.
// After the flight comes the painted wish tree (wishtree.jsx), and the footer of the site closes the page.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Scene } from '../scene/Scene.jsx';
import { Link } from '../router.jsx';
import { growTree, SAMPLE, number } from '../trees.js';
import { useAsync } from '../store.js';
import { chain } from '../boot.js';
import { useTitle } from './common.jsx';
import { WishTree } from './wishtree.jsx';
import cloud1 from '../assets/flight/cloud-1.webp';
import cloud2 from '../assets/flight/cloud-2.webp';
import cloud3 from '../assets/flight/cloud-3.webp';
import gate from '../assets/flight/gate.webp';
import young from '../assets/plates/young-tile.webp';
import grafted from '../assets/plates/grafted-tile.webp';
import sapling from '../assets/plates/gen-3-tile.webp';
import night from '../assets/nursery/night-wide.webp';

const { grown } = growTree(SAMPLE, 0);

/** The stops of the flight, in screens of scrolling: the stretch over which each one lives. */
const STOPS = { hero: [0, 1.15], sky: [0.55, 2.65], gate: [1.75, 4.05], away: [3.65, 6.25], say: [5.7, 7.2] };
/** The four moves from stop to stop. Each is the lens travelling, never one picture fading into another:
 * into the cloud, down out of it to the gate, through the gate, and the head tilting up to the sky. */
const MOVES = [
  [0.25, 1.15],
  [1.75, 2.65],
  [3.1, 4.05],
  [5.7, 6.55],
];
/** Where the rail takes you, in screens. */
const MARKS = [
  ['The first screen', 0],
  ['Graft', 1.45],
  ['The gate of grafts', 2.95],
  ['While you were away', 4.8],
  ['The eight wishes', null],
];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const soft = (t) => t * t * (3 - 2 * t);
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Atmos: banks of cloud that come at the lens. [picture, across, down, where in depth it starts] */
const CLOUDS = [
  [cloud1, -36, 20, 0.04],
  [cloud2, 40, -20, 0.18],
  [cloud3, -16, 40, 0.33],
  [cloud1, 34, 30, 0.47],
  [cloud2, -46, 14, 0.6],
  [cloud3, 26, 34, 0.74],
  [cloud1, 34, -36, 0.88],
];

/* Seasats: pictures hung in the world at different depths. x and y from the middle, z how far off */
const FRAMES = [
  { src: young, label: 'Someone takes a cutting', to: '/how#take', x: '36vw', y: '-1vh', z: -1280, w: '34vw' },
  { src: grafted, label: 'It is bound onto their tree', to: '/how#graft', x: '-30vw', y: '-2vh', z: -1947, w: '30vw' },
  { src: sapling, label: 'They leave one for a stranger', to: '/how#leave', x: '29vw', y: '-6vh', z: -2780, w: '30vw' },
  { src: night, label: 'It grows on while you sleep', to: '/how#grows', x: '-27vw', y: '1vh', z: -4300, w: '36vw', wide: true },
];

/** Dust in the beam of the gate. Runs only while the gate is on the screen. */
function dust(canvas) {
  const g = canvas.getContext('2d');
  if (!g) return { run() {}, stop() {} };
  const motes = Array.from({ length: 90 }, (_, i) => ({ x: (i * 0.6180339) % 1, y: (i * 0.4142135) % 1, r: 0.6 + ((i * 7) % 11) / 7, v: 0.006 + ((i * 13) % 17) / 1400 }));
  let frame = 0;
  const draw = (t) => {
    const w = (canvas.width = canvas.clientWidth);
    const h = (canvas.height = canvas.clientHeight);
    for (const m of motes) {
      const y = (m.y - (t / 1000) * m.v + 10) % 1;
      const x = m.x + Math.sin(t / 2600 + m.y * 20) * 0.012;
      const near = 1 - Math.min(1, Math.hypot(x - 0.52, y - 0.5) * 2.1);
      g.fillStyle = `rgba(255, 233, 196, ${(near * 0.75).toFixed(3)})`;
      g.beginPath();
      g.arc(x * w, y * h, m.r, 0, 7);
      g.fill();
    }
    frame = requestAnimationFrame(draw);
  };
  return {
    run() {
      if (!frame) frame = requestAnimationFrame(draw);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}

function Flight() {
  const box = useRef(null);
  const motes = useRef(null);
  useEffect(() => {
    const el = box.current;
    if (calm()) {
      el.setAttribute('data-still', '');
      return undefined;
    }
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    motes.current.append(canvas);
    const air = dust(canvas);
    const pin = el.querySelector('.fly-pin');
    const stops = [...el.querySelectorAll('.fx')];
    const clouds = [...el.querySelectorAll('.clouds .cloud')];
    const frames = [...el.querySelectorAll('.frame')];
    const gate = el.querySelector('.gate-set');
    const airs = [...el.querySelectorAll('.gate-air')];
    const run = () => {
      const vh = window.innerHeight;
      const p = -el.getBoundingClientRect().top / vh;
      const [u1, u2, u3, u4] = MOVES.map(([a, b]) => soft(clamp((p - a) / (b - a))));
      const open = clamp(u3 * 1.9); // the leaves of the gate are wide open before the lens is half way
      const put = (name, v) => el.style.setProperty(name, v.toFixed(4));
      put('--u1', u1);
      put('--u2', u2);
      put('--u3', u3);
      put('--u4', u4);
      put('--open', open);
      put('--in', clamp((u1 - 0.55) / 0.45));
      put('--veil', soft(clamp(1.15 - Math.abs(u1 - 0.55) / 0.34))); // thickest as the sky takes the first screen's place
      // a stop is either there or it is not: what changes is where the lens is
      const shown = { hero: u1 < 0.66, sky: u1 >= 0.55 && u2 < 1, gate: u2 > 0 && u3 < 1, away: u3 > 0 && u4 < 1, say: u4 > 0 };
      const here = u1 < 0.55 ? 'hero' : u2 < 0.5 ? 'sky' : u3 < 0.5 ? 'gate' : u4 < 0.5 ? 'away' : 'say';
      const at = {};
      for (const s of stops) {
        const name = s.dataset.stop;
        const [a, b] = STOPS[name];
        at[name] = clamp((p - a) / (b - a));
        // the place beyond the gate is not seen through the closed iron: it comes up as the leaves part
        s.style.setProperty('--o', !shown[name] ? '0' : name === 'away' ? clamp((u3 - 0.22) / 0.3).toFixed(3) : '1');
        s.style.setProperty('--t', at[name].toFixed(3));
        s.classList.toggle('on', name === here);
        s.classList.toggle('off', !shown[name]);
      }
      if (shown.sky || (u1 > 0 && u1 < 1)) {
        clouds.forEach((c, i) => {
          const [, x, y, from] = CLOUDS[i];
          const z = (from + at.sky * 1.5) % 1; // 0 far, 1 past the lens
          const size = 0.28 + z * z * 3.1;
          c.style.transform = `translate(-50%, -50%) translate(${(x * size).toFixed(2)}vw, ${(y * size).toFixed(2)}vh) scale(${size.toFixed(3)})`;
          c.style.opacity = (0.84 * Math.min(1, z / 0.2) * Math.min(1, (1 - z) / 0.22)).toFixed(3);
        });
      }
      if (shown.away) {
        frames.forEach((f, i) => {
          const z = FRAMES[i].z + at.away * 3200;
          f.style.setProperty('--z', `${z.toFixed(0)}px`);
          f.style.setProperty('--k', ((1000 - Math.min(z, 600)) / 1000).toFixed(3)); // undoes the depth for the label
          f.style.opacity = (clamp((z + 3000) / 700) * clamp((460 - z) / 260)).toFixed(3);
          f.style.pointerEvents = z > -900 && z < 300 ? 'auto' : 'none';
        });
      }
      // as the leaves open, the light of the gate parts too: a soft glow of the next place widens in the doorway
      let doorway = '';
      if (shown.gate && open > 0) {
        const r = gate.getBoundingClientRect();
        const o = pin.getBoundingClientRect();
        const x = (r.left - o.left + r.width * 0.64).toFixed(1);
        const y = (r.top - o.top + r.height * 0.56).toFixed(1);
        const rx = (r.width * (0.04 + 0.62 * open * open)).toFixed(1);
        const ry = (r.height * (0.3 + 0.75 * open)).toFixed(1);
        doorway = `radial-gradient(${rx}px ${ry}px at ${x}px ${y}px, rgba(0,0,0,${(1 - Math.min(1, open * 2.5)).toFixed(3)}) 35%, #000 100%)`;
      }
      for (const layer of airs) {
        layer.style.maskImage = doorway;
        layer.style.webkitMaskImage = doorway;
      }
      // the world behind turns to the old brown light of the gate, then to the dusk beyond it
      const g = u2 * (1 - clamp(u3 * 1.4));
      const dusk = u3 * (1 - u4);
      const tone = [];
      if (g > 0.01) tone.push(`sepia(${(0.96 * g).toFixed(2)}) hue-rotate(${(-9 * g).toFixed(1)}deg) saturate(${(1 + 0.12 * g).toFixed(2)}) brightness(${(1 - 0.38 * g).toFixed(2)}) contrast(${(1 + 0.1 * g).toFixed(2)})`);
      if (dusk > 0.01) tone.push(`saturate(${(1 - 0.62 * dusk).toFixed(2)}) brightness(${(1 - 0.14 * dusk).toFixed(2)})`);
      const world = document.querySelector('.scene');
      if (world) world.style.filter = tone.join(' ');
      if (shown.gate) air.run();
      else air.stop();
    };
    run();
    window.addEventListener('scroll', run, { passive: true });
    window.addEventListener('resize', run);
    return () => {
      air.stop();
      canvas.remove();
      document.querySelector('.scene')?.style.removeProperty('filter');
      window.removeEventListener('scroll', run);
      window.removeEventListener('resize', run);
    };
  }, []);

  // a keyboard that reaches a link in a stop that is out of sight is taken to it
  const bring = (screens) => () => {
    const el = box.current;
    if (el.hasAttribute('data-still')) return;
    const top = window.scrollY + el.getBoundingClientRect().top;
    if (Math.abs((window.scrollY - top) / window.innerHeight - screens) > 0.5) window.scrollTo({ top: top + screens * window.innerHeight, behavior: 'auto' });
  };

  const list = useAsync(() => chain.list(0, 1), []);
  const table = useAsync(() => chain.table(0, 1), []);

  return (
    <div class="fly" ref={box}>
      <div class="fly-pin">
        {/* 1. EverSwap: the name huge across the middle, in front of the tree; one line at the top, one cue under the name */}
        <section class="fx fx-hero on" data-stop="hero" aria-label="Budwood">
          <h1>Leave something that keeps growing.</h1>
          <p class="hero-name" aria-hidden="true">
            Budwood
          </p>
          <p class="start" aria-hidden="true">
            Scroll to start
          </p>
        </section>

        {/* 2. Atmos: flying through banks of cloud; the name of the chapter, a ring of words turning beside it, one pill */}
        <section class="fx fx-sky" data-stop="sky" aria-labelledby="graft-sky" onFocusIn={bring(1.45)}>
          <div class="wash" />
          <div class="clouds" aria-hidden="true">
            {CLOUDS.map(([src], i) => (
              <img key={i} class="cloud" src={src} alt="" width="1100" height="620" loading="lazy" decoding="async" />
            ))}
          </div>
          <div class="sky-title">
            <h2 id="graft-sky">Graft</h2>
            <svg class="orbit" viewBox="0 0 200 200" aria-hidden="true">
              <path id="orbit-path" d="M100 100m-80 0a80 80 0 1 1 160 0a80 80 0 1 1-160 0" fill="none" />
              <text>
                <textPath href="#orbit-path" textLength="496" lengthAdjust="spacing">
                  CUT A BRANCH · BIND IT TO YOUR TREE ·
                </textPath>
              </text>
            </svg>
          </div>
          <Link class="sky-go" href="/tree/4?pick=1">
            Cut a branch
          </Link>
        </section>

        {/* 3. The Symphony of Vines: dusk the colour of an old print, a garden gate in silhouette, dust in the beam; the lens goes through the iron */}
        <section class="fx fx-gate" data-stop="gate" aria-labelledby="gate-title" onFocusIn={bring(2.85)}>
          <div class="gate-air">
            <div class="gate-light" />
          </div>
          {/* one drawing, cut in three: the wall with its post, and the two leaves that swing open */}
          <div class="gate-set" aria-hidden="true">
            {['wall', 'left', 'right'].map((part) => (
              <img key={part} class={`gate-iron gate-${part}`} src={gate} alt="" width="1536" height="1024" loading="lazy" decoding="async" />
            ))}
          </div>
          <div class="gate-air">
            <div class="gate-rays" />
            <div class="motes" ref={motes} />
            <div class="gate-grain" />
          </div>
          <div class="gate-words">
            <h2 id="gate-title">
              <small>The </small>orchard of grafts
            </h2>
            <p>Walk in. Every branch here came to its tree from somebody else.</p>
            <Link class="gate-go" href="/orchard">
              Enter the orchard
            </Link>
          </div>
        </section>

        {/* 4. Seasats: pictures with small labels hung at different depths; the lens glides past them. No plates. */}
        <section class="fx fx-away" data-stop="away" aria-labelledby="away-title" onFocusIn={bring(4.8)}>
          <div class="away-grade" />
          <svg class="away-path" viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="away-earth" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#e8d9c4" stop-opacity="0.1" />
                <stop offset="0.3" stop-color="#bfae98" stop-opacity="0.5" />
                <stop offset="1" stop-color="#2a2622" stop-opacity="0.92" />
              </linearGradient>
            </defs>
            <path d="M495 0 C 488 90, 468 150, 436 215 C 392 300, 340 355, 292 400 L 708 400 C 660 355, 608 300, 564 215 C 532 150, 512 90, 505 0 Z" fill="url(#away-earth)" />
            {[18, 40, 68, 104, 150, 208, 282].map((y, i) => (
              <ellipse key={y} cx={500 + (i % 2 ? 1 : -1) * i * 3} cy={y} rx={4 + i * i * 2.1 + i * 4} ry={2 + i * 2.1} fill="#e9dcc6" opacity={0.08 + i * 0.018} />
            ))}
          </svg>
          <h2 id="away-title" class="away-title">
            While you were away
          </h2>
          <div class="away-space">
            {FRAMES.map((f) => (
              <Link key={f.label} class={`frame${f.wide ? ' frame-wide' : ''}`} href={f.to} style={{ '--x': f.x, '--y': f.y, '--z': `${f.z}px`, '--w': f.w }}>
                <span>{f.label}</span>
                <img src={f.src} alt="" loading="lazy" decoding="async" />
              </Link>
            ))}
          </div>
          <i class="away-bar" aria-hidden="true" />
        </section>

        {/* 5. The Sea We Breathe: one sentence straight on the sky, a tiny word above it, nothing behind */}
        <section class="fx fx-say" data-stop="say" aria-labelledby="goes-on" onFocusIn={bring(6.8)}>
          <div class="say-box">
            <p class="say-kicker">Pass it on</p>
            <h2 id="goes-on">A cutting you give away keeps growing in someone else’s hands.</h2>
            <Link class="say-go" href="/how">
              See how it works
            </Link>
          </div>
          <div class="gauge">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="46" />
              <circle class="gauge-arc" cx="50" cy="50" r="38" />
              <path class="gauge-tree" d="M50 74V52M50 58L38 46M50 54l13-13M38 46l-2-11M38 46l-10-2M63 41l1-12M63 41l10 1M50 52l-1-16" />
            </svg>
            <dl>
              <dt>The orchard</dt>
              <dd>
                Trees: <b>{list.status === 'ok' ? number(list.data.total) : '…'}</b>
              </dd>
              <dd>
                Cuttings waiting: <b>{table.status === 'ok' ? number(table.data.total) : '…'}</b>
              </dd>
            </dl>
          </div>
        </section>

        {/* flying into the cloud: for a moment there is nothing but cloud, and behind it the sky */}
        <div class="veil" aria-hidden="true">
          {[cloud2, cloud1, cloud3].map((src) => (
            <img key={src} src={src} alt="" width="1100" height="620" loading="lazy" decoding="async" />
          ))}
        </div>
      </div>
    </div>
  );
}

/** EverSwap's five diamonds down the left edge: where you are, and a way to any stop. */
function Rail() {
  const [on, setOn] = useState(0);
  const [tone, setTone] = useState('light');
  useEffect(() => {
    const run = () => {
      const vh = window.innerHeight;
      const wishes = document.getElementById('wishes-block')?.getBoundingClientRect();
      const foot = document.querySelector('footer')?.getBoundingClientRect();
      const p = window.scrollY / vh;
      let k = 0;
      if (p > 0.7) k = 1;
      if (p > 2.25) k = 2;
      if (p > 3.6) k = 3;
      if (wishes && wishes.top < vh * 0.5) k = 4;
      setOn(k);
      setTone(foot && foot.top < vh * 0.5 ? 'gone' : wishes && wishes.top < vh * 0.5 && wishes.bottom > vh * 0.5 ? 'ink' : 'light');
      // the header turns to ink while the pale painted page is under it
      document.documentElement.toggleAttribute('data-ink', !!wishes && wishes.top < 70 && wishes.bottom > 70);
    };
    run();
    window.addEventListener('scroll', run, { passive: true });
    window.addEventListener('resize', run);
    return () => {
      document.documentElement.removeAttribute('data-ink');
      window.removeEventListener('scroll', run);
      window.removeEventListener('resize', run);
    };
  }, []);
  const go = (screens) => (e) => {
    e.preventDefault();
    const top = screens === null ? window.scrollY + document.getElementById('wishes-block').getBoundingClientRect().top : screens * window.innerHeight;
    window.scrollTo({ top, behavior: calm() ? 'auto' : 'smooth' });
  };
  return (
    <nav class={`rail rail-${tone}`} aria-label="On this page">
      <ol>
        {MARKS.map(([name, screens], i) => (
          <li key={name}>
            <a href={screens === null ? '#wishes-block' : '#main'} aria-label={name} aria-current={on === i ? 'true' : undefined} onClick={go(screens)} />
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Home() {
  useTitle('');
  return (
    <>
      <Scene grown={grown} stage label="Sample tree: white blossom on dark wood, with one grafted limb in crimson blossom, bound with raffia. It stands in the orchard, a lit lantern at its foot." />
      <main id="main" class="flight-page" tabIndex={-1}>
        <Rail />
        <Flight />
        <WishTree />
      </main>
    </>
  );
}
