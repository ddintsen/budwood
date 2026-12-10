// The parts every screen shares: the header and its menu, the foot of the first screen, the footer, the wallet sheet.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Link, navigate } from './router.jsx';
import { useBack } from './overlay.js';
import { Wordmark } from './brand.jsx';
import { CONFIG, PREVIEW, gnot, realmURL, shortRealm } from './config.js';
import { useAsync, useStore } from './store.js';
import { approvals, previewName } from './wallet/preview-wallet.js';
import { walletStore, txStore, sheetStore, connect, switchNetwork, switchPreviewAccount, canSwitchAccount, closeSheet, retry, getIntent } from './wallet/wallet.js';
import { number, shortAddress } from './trees.js';
import { toHost } from './base.js';
import { chain } from './boot.js';
import { clockReady, useBlock } from './clock.js';
import { worldStore } from './world.js';
import { preload3D } from './scene3d/preload.js';
import founder1 from './assets/plates/founder-1-tile.webp';
import founder2 from './assets/plates/founder-2-tile.webp';
import founder3 from './assets/plates/founder-3-tile.webp';
import founder4 from './assets/plates/founder-4-tile.webp';
import founder5 from './assets/plates/founder-5-tile.webp';
import founder6 from './assets/plates/founder-6-tile.webp';
import founder7 from './assets/plates/founder-7-tile.webp';
import founder8 from './assets/plates/founder-8-tile.webp';
import seedling from './assets/plates/gen-3-tile.webp';
import young from './assets/plates/young-tile.webp';
import old from './assets/plates/gen-7-tile.webp';
import grafted from './assets/plates/grafted-tile.webp';
import painting from './assets/flight/wish-tree.webp';

// the night orchard as a still, rendered from the same 3D scene (scripts/pictures.mjs night): what a browser without 3D
// shows, and what stands in while the scene is built
const NIGHTS = import.meta.glob('./assets/nursery/night-*.webp', { eager: true, query: '?url', import: 'default' });
const night = (name) => NIGHTS[`./assets/nursery/night-${name}.webp`];

export function Icon({ name }) {
  const paths = {
    check: 'M3 8.5l3.2 3.2L13 4.8',
    close: 'M3.5 3.5l9 9M12.5 3.5l-9 9',
    // arrows are drawn, never typed: a typed one changes its shape and weight with the reader's fonts
    out: 'M4 12l8-8M5.2 4H12v6.8',
    up: 'M8 13.5v-11M3.5 7L8 2.5 12.5 7',
    turn: 'M3.5 2.5v7h9M9 6l3.5 3.5L9 13',
    right: 'M2.5 8h11M9 3.5L13.5 8 9 12.5',
    down: 'M4 4l8 8M12 5.2V12H5.2',
  };
  return (
    <svg class="icon" viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path d={paths[name]} fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

/** The pages of the site, in the order of the header, the menu and the footer. */
export const PAGES = [
  ['/orchard', 'Orchard'],
  ['/journeys', 'Journeys'],
  ['/garden', 'Garden'],
  ['/how', 'How it works'],
  ['/about', 'About'],
  ['/proof', 'Proof'],
  ['/questions', 'Questions'],
];

function currentOf(path, href) {
  if (path === href) return 'page';
  if ((href === '/journeys' && path.startsWith('/variety/')) || (href === '/orchard' && path.startsWith('/tree/'))) return 'true';
  return undefined;
}

const pageLinks = (path, { onClick, keep, of = PAGES } = {}) =>
  of.map(([href, name]) => (
    <Link key={href} class="navlink" href={href} aria-current={currentOf(path, href)} onClick={onClick} data-keep={keep}>
      {name}
    </Link>
  ));

/* Brandon Yasin's menu: the pages as magazine covers side by side.
   [address, name, how the pictures lie on the cover, the pictures, the small label over them] */
const COVERS = [
  ['/orchard', 'Orchard', 'pair', [founder1, founder3], 'Eight founders'],
  ['/plant', 'Plant', 'trio', [seedling, young, old], 'One seedling each'],
  ['/garden', 'My garden', 'solo', [grafted], 'Your trees'],
  ['/journeys', 'Journeys', 'solo', [founder5], 'Where the wood went'],
  ['/how', 'How it works', 'trio', [young, grafted, old], 'Cut, bind, grow'],
  ['/about', 'About', 'solo', [painting], 'Why it exists'],
  ['/proof', 'Proof', 'pair', [founder7, founder4], 'On the chain'],
  ['/questions', 'Questions', 'trio', [founder6, founder8, founder2], 'Asked before'],
];

function Menu({ open, path, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) {
      d.showModal();
      const row = d.querySelector('.mn-row');
      const here = row.querySelector('[aria-current]');
      row.scrollLeft = here ? here.offsetLeft - (row.clientWidth - here.offsetWidth) / 2 : 0;
    } else if (!open && d.open) d.close();
  }, [open]);
  const close = () => ref.current?.close();
  useBack(open, close);
  // the wheel turns the covers sideways
  const turn = (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) e.currentTarget.scrollLeft += e.deltaY;
  };
  return (
    <dialog ref={ref} class="mn" aria-label="Menu" onClose={onClose}>
      <div class="mn-head">
        <Link class="home-link" href="/" aria-label="Budwood" onClick={close}>
          <Wordmark />
        </Link>
        <button class="menu-close" type="button" aria-label="Close the menu" onClick={close}>
          Close
        </button>
      </div>
      <nav class="mn-row" aria-label="Menu pages" onWheel={turn}>
        {COVERS.map(([href, name, lie, pictures, note], i) => (
          <Link key={href} class={`mn-card mn-${lie}`} href={href} aria-label={name} aria-current={currentOf(path, href)} onClick={close} style={{ '--i': i }}>
            <span class="mn-brand" aria-hidden="true">
              Bud
              <br />
              wood
            </span>
            <span class="mn-mark" aria-hidden="true">
              <Wordmark />
            </span>
            <span class="mn-name">{name}</span>
            <span class="mn-note" aria-hidden="true">
              {note}
            </span>
            <span class="mn-pics" aria-hidden="true">
              {pictures.map((src, n) => (
                <img key={n} src={src} alt="" loading="lazy" decoding="async" />
              ))}
            </span>
          </Link>
        ))}
      </nav>
    </dialog>
  );
}

export function Header({ path }) {
  const w = useStore(walletStore);
  const [menu, setMenu] = useState(false);
  const ready = w.phase === 'ready';
  const label = ready ? (PREVIEW ? previewName(w.address) : shortAddress(w.address)) : PREVIEW ? 'Connect wallet' : 'Connect Adena';
  const short = ready ? 'Connected' : 'Connect';
  // once the page has moved, the line in the middle steps aside, so it never lies over the page's own words
  useEffect(() => {
    const run = () => document.documentElement.toggleAttribute('data-down', window.scrollY > 60);
    run();
    window.addEventListener('scroll', run, { passive: true });
    return () => window.removeEventListener('scroll', run);
  }, [path]);
  return (
    <>
      <header class="bw-head">
        <Link class="home-link" href="/" aria-label="Budwood" data-keep="box">
          <Wordmark />
        </Link>
        <p class="bw-line" aria-hidden="true">
          Leave something that keeps growing.
        </p>
        <div class="bw-pill">
          <button class="menu-open" type="button" aria-haspopup="dialog" onClick={() => setMenu(true)} data-keep="box">
            Menu
          </button>
          <button class="bw-wallet" type="button" onClick={connect} data-keep="box" data-wallet>
            <span class="wide">{label}</span>
            <span class="narrow">{short}</span>
            <i aria-hidden="true">
              <Icon name="out" />
            </i>
          </button>
        </div>
      </header>
      <Menu open={menu} path={path} onClose={() => setMenu(false)} />
    </>
  );
}

const realmLink = (words) => (
  <a href={realmURL()} title={CONFIG.realm}>
    {words}
  </a>
);
const startOver = () => document.dispatchEvent(new CustomEvent('budwood:reset-preview'));
const StartOver = () => (
  <button class="textbutton" type="button" aria-label="Start over: removes the trees you planted in this preview" onClick={startOver}>
    Start over
  </button>
);

const Entry = () => (
  <p class="entry">
    <a href={CONFIG.hackathon} target="_blank" rel="noreferrer">
      Gnome Tavern<span class="wide"> hackathon</span> entry<span class="wide"> on DoraHacks</span>
    </a>
  </p>
);

/** The foot of a first screen that is a scene: what is true about the tree on it, within sight. */
export function Strip({ sample = false, as = 'strip' }) {
  return (
    <div class={as}>
      <Entry />
      {PREVIEW ? (
        <p class="state">
          Preview: computed in this browser, not on a chain.{sample ? ' This tree is a sample.' : ''} <StartOver />
        </p>
      ) : (
        <p class="state">
          {realmLink(
            <>
              <span class="wide">On the </span>Onyx testnet
            </>,
          )}
          .
          {sample && (
            <>
              <span class="wide"> This tree is a sample.</span>
              <span class="narrow"> Sample tree.</span>
            </>
          )}
        </p>
      )}
    </div>
  );
}

/** True once the element has come near the screen: what it reads from the chain is not asked for before. */
function useSeen(ref) {
  const [seen, set] = useState(false);
  useEffect(() => {
    if (seen || !ref.current) return undefined;
    if (typeof IntersectionObserver !== 'function') return set(true), undefined;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && set(true), { rootMargin: '300px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen]);
  return seen;
}

/** The orchard as it stands now, in the figures the contract itself gives. */
function Readout() {
  const block = useBlock();
  const list = useAsync(() => chain.list(0, 1), []);
  const table = useAsync(() => chain.table(0, 1), []);
  if (list.status !== 'ok' || table.status !== 'ok') return null;
  const trees = list.data.total;
  const waiting = table.data.total;
  return (
    <ul class="readout" aria-label="The orchard now">
      {!PREVIEW && clockReady() && (
        <li>
          <b>{number(block)}</b> Onyx block
        </li>
      )}
      <li>
        <b>{number(trees)}</b> {trees === 1 ? 'tree' : 'trees'}
        {PREVIEW ? ' in this preview' : ' in the orchard'}
      </li>
      <li>
        <b>{number(waiting)}</b> {waiting === 1 ? 'cutting' : 'cuttings'} waiting for a stranger
      </li>
    </ul>
  );
}

/**
 * The night orchard of the page's end, drawn live by a second engine of its own once the footer is near, and held while
 * it is out of sight. Without 3D, or until it is ready, its still stands there.
 */
function Night({ gl }) {
  const root = useRef(null);
  const box = useRef(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!gl || !root.current || typeof IntersectionObserver !== 'function') return undefined;
    const el = root.current;
    let alive = true;
    let handle = null;
    let engine = null;
    let started = false;
    let visible = false;
    const apply = () => engine?.hold(!visible);
    const start = () => {
      if (started) return;
      started = true;
      const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 200));
      idle(() => {
        Promise.all([import('./scene3d/engine.js'), import('./scene3d/night.js'), preload3D()]).then(
          ([{ engineFor }, { makeNight }]) => {
            if (!alive || !box.current) return; // the page may have been left while the scene was loading
            try {
              engine = engineFor('night');
              const stage = box.current; // kept: a last frame may be drawn after the page has let go of it
              const hooks = {
                size: () => [stage.clientWidth || window.innerWidth, stage.clientHeight || window.innerHeight],
                ready: () => alive && setLive(true),
                progress() {
                  const r = el.getBoundingClientRect();
                  return Math.min(Math.max((window.innerHeight - r.top) / Math.max(r.height, 1), 0), 1);
                },
              };
              const host = { onLost: () => alive && setLive(false) };
              handle = engine.direct(stage, host, (pieces) => makeNight(pieces, hooks));
              apply();
            } catch (error) {
              console.warn('the night orchard is unavailable', error);
            }
          },
          () => {},
        );
      });
    };
    const near = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && start(), { rootMargin: '600px 0px' });
    const seen = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      apply();
    });
    near.observe(el);
    seen.observe(el);
    return () => {
      alive = false;
      near.disconnect();
      seen.disconnect();
      handle?.release();
    };
  }, [gl]);
  const wide = night('wide');
  const tall = night('tall');
  return (
    <div class={`night${live ? ' live' : ''}`} ref={root}>
      {wide && (
        <picture class="night-still">
          {tall && <source media="(max-width: 699px)" srcSet={tall} />}
          <img src={wide} width="1600" height="900" loading="lazy" decoding="async" alt="" />
        </picture>
      )}
      <div class="night-live" ref={box} role="img" aria-label="The orchard at night: its eight founder trees in blossom, a lantern on the grass, and lights crossing between the crowns." />
    </div>
  );
}

/** The story reads in one order; every page ends by leading to the next chapter. */
const CHAPTERS = [
  [/^\/($|story)/, '/how', 'How it works'],
  [/^\/how/, '/orchard', 'The orchard'],
  [/^\/(orchard|tree|cutting)/, '/plant', 'Plant your tree'],
  [/^\/(plant|graft)/, '/garden', 'Your garden'],
  [/^\/garden/, '/journeys', 'Journeys'],
  [/^\/(journeys|variety)/, '/about', 'About Budwood'],
  [/^\/about/, '/proof', 'What is real'],
  [/^\/proof/, '/questions', 'Questions'],
  [/./, '/orchard', 'The orchard'],
];

export function Footer({ path }) {
  const ref = useRef(null);
  const seen = useSeen(ref);
  const { gl } = useStore(worldStore);
  useEffect(() => {
    const run = () => document.documentElement.toggleAttribute('data-foot', !!ref.current && ref.current.getBoundingClientRect().top < 90);
    run();
    window.addEventListener('scroll', run, { passive: true });
    window.addEventListener('resize', run);
    return () => {
      document.documentElement.removeAttribute('data-foot');
      window.removeEventListener('scroll', run);
      window.removeEventListener('resize', run);
    };
  }, [path]);
  const [, href, name] = CHAPTERS.find(([at]) => at.test(path));
  return (
    <footer class="fg" ref={ref}>
      <Night gl={gl} />
      <div class="fg-name" aria-hidden="true">
        Budwood
      </div>
      <nav class="fg-next" aria-label="Next chapter">
        <p class="fg-label">Next chapter</p>
        <p class="fg-title">{name}</p>
        <Link class="fg-cta" href={href}>
          Continue <Icon name="right" />
        </Link>
        {seen && <Readout />}
      </nav>
      <div class="fg-base">
        <div class="fg-left">
          <span>©2026, Budwood</span>
          <a href={CONFIG.source} target="_blank" rel="noreferrer">
            Source on GitHub
          </a>
          <Entry />
        </div>
        {PREVIEW ? (
          <p class="state">
            Preview build: computed in this browser, not on a chain. <StartOver />
          </p>
        ) : (
          <p class="state">On the Onyx testnet: {realmLink(shortRealm())}</p>
        )}
      </div>
    </footer>
  );
}

/* a loose pen drawing of a tree: a trunk gone over a few times, then a crown of loops (the same every time) */
const SCRIBBLE = (() => {
  let seed = 7;
  const r = (a, b) => a + ((seed = (seed * 16807) % 2147483647) / 2147483647) * (b - a);
  let d = 'M300 610';
  for (let i = 0; i < 9; i++) d += `Q${r(255, 345).toFixed(0)} ${r(430, 560).toFixed(0)} ${r(272, 328).toFixed(0)} ${(i % 2 ? r(580, 610) : r(300, 360)).toFixed(0)}`;
  for (let i = 0; i < 64; i++) {
    const t = i * 0.9;
    const far = r(70, 190);
    d += `Q${(300 + Math.cos(t) * far * 1.5 + r(-60, 60)).toFixed(0)} ${(230 + Math.sin(t) * far + r(-60, 60)).toFixed(0)} ${(300 + Math.cos(t + 0.9) * far).toFixed(0)} ${(230 + Math.sin(t + 0.9) * far * 0.85).toFixed(0)}`;
  }
  return d;
})();

const Feast = ({ words }) => (
  <div class="feast" aria-hidden="true">
    <svg viewBox="0 0 600 640" focusable="false">
      <path d={SCRIBBLE} pathLength="1" />
    </svg>
    {words.map((w, i) => (
      <b key={w} style={{ '--i': i }}>
        {w}
      </b>
    ))}
  </div>
);

function sheetView(w, tx, approval) {
  const intent = getIntent();
  const fee = tx.fee ? `up to ${gnot(tx.fee)} in fees and no other coins` : '';
  switch (tx.phase) {
    case 'signing':
      if (PREVIEW) {
        return {
          id: 'signing',
          title: 'Approve in the preview wallet',
          line: `${tx.label}. In the preview nothing is sent: this stands in for the Adena window.`,
          action: approval ? { label: 'Approve', onClick: approval.approve } : null,
          secondary: approval ? { label: 'Close the request', onClick: approval.reject } : null,
          busy: !approval,
        };
      }
      return { id: 'signing', title: 'Approve in Adena', line: `${tx.label}. Adena shows the fee: ${fee}.`, busy: true };
    case 'pending':
      return {
        id: 'pending',
        title: 'Waiting for a block',
        line: PREVIEW ? 'The preview puts it in the next block, a few seconds from now.' : 'Sent. The chain puts it in the next block, about four seconds.',
        detail: PREVIEW ? '' : tx.hash,
        busy: true,
      };
    case 'confirmed': {
      const done = intent?.done ?? {};
      const href = typeof done.href === 'function' ? done.href(tx) : done.href;
      return {
        id: 'confirmed',
        title: 'Done',
        feast: { plant: ['Your', 'tree', 'is', 'planted'], graft: ['The', 'graft', 'is', 'bound'] }[intent?.kind] ?? null,
        line: done.line ?? 'It is in the orchard.',
        detail: PREVIEW ? 'A preview change, kept in this browser.' : `Transaction ${tx.hash}, block ${tx.height}`,
        action: { label: done.action ?? 'Close', href, onClick: href ? undefined : closeSheet, closes: true },
        secondary: href ? { label: 'Close', onClick: closeSheet } : null,
      };
    }
    case 'rejected':
      return { id: 'rejected', title: 'You closed the request', line: 'Nothing changed. Your orchard is as it was.', action: { label: 'Try again', onClick: retry }, secondary: { label: 'Close', onClick: closeSheet } };
    case 'failed':
      return {
        id: 'failed',
        title: PREVIEW ? 'The call failed' : 'The chain said no',
        line: tx.reason || 'The call failed.',
        detail: tx.hash && !PREVIEW ? `Transaction ${tx.hash}` : '',
        fail: true,
        action: { label: 'Try again', onClick: retry },
        secondary: { label: 'Close', onClick: closeSheet },
      };
    default:
  }
  const what = PREVIEW ? 'the preview wallet' : 'Adena';
  switch (w.phase) {
    case 'none':
      return {
        id: 'none',
        title: 'Install Adena',
        line: 'Budwood signs with the Adena wallet. Install it for this browser, make an account, then come back.',
        action: { label: 'Get Adena', href: 'https://www.adena.app/', external: true },
        secondary: { label: 'Close', onClick: closeSheet },
      };
    case 'connecting':
      return { id: 'connecting', title: `Waiting for ${what}`, line: PREVIEW ? 'Connecting the preview wallet.' : 'Approve the connection in the Adena window.', busy: true, secondary: { label: 'Close', onClick: closeSheet } };
    case 'locked':
      return { id: 'locked', title: `Unlock ${what}`, line: w.message || 'Unlock the wallet, then try again.', action: { label: 'Try again', onClick: connect }, secondary: { label: 'Close', onClick: closeSheet } };
    case 'wrongNetwork':
      return {
        id: 'wrongNetwork',
        title: 'Switch Adena to Onyx',
        line: w.message || `${PREVIEW ? 'The preview wallet' : 'Adena'} is on ${w.chainId || 'another network'}. Budwood runs on the Onyx testnet, ${CONFIG.chainId}.`,
        action: { label: 'Switch to Onyx', onClick: switchNetwork },
        secondary: { label: 'Close', onClick: closeSheet },
      };
    case 'ready':
      return {
        id: 'ready',
        title: 'Connected',
        line: PREVIEW ? `${previewName(w.address)}. A stand-in, not a real address.` : `${w.address} on the Onyx testnet.`,
        detail: PREVIEW ? (canSwitchAccount() ? 'There are two stand-in growers, so you can leave a cutting from one and accept it as the other.' : '') : 'Test GNOT only. Need some? The faucet gives 50 a day.',
        action: PREVIEW ? { label: 'Close', onClick: closeSheet } : { label: 'Open the faucet', href: CONFIG.faucet, external: true },
        secondary: PREVIEW ? (canSwitchAccount() ? { label: `Switch to ${previewName(w.address === 'preview-wallet' ? 'preview-wallet-b' : 'preview-wallet')}`, onClick: switchPreviewAccount } : null) : { label: 'Close', onClick: closeSheet },
      };
    default:
      return {
        id: 'idle',
        title: PREVIEW ? 'Connect the preview wallet' : 'Connect Adena',
        line: PREVIEW
          ? 'This preview has no chain behind it. The preview wallet stands in for Adena so you can try every step.'
          : 'Budwood needs your address to plant and graft for you. It never asks for your keys.',
        action: { label: PREVIEW ? 'Connect preview wallet' : 'Connect Adena', onClick: connect },
        secondary: { label: 'Close', onClick: closeSheet },
        message: w.message,
      };
  }
}

export function WalletSheet() {
  const sheet = useStore(sheetStore);
  const w = useStore(walletStore);
  const tx = useStore(txStore);
  const { pending } = useStore(approvals);
  const first = useRef(null);
  const view = sheet.open ? sheetView(w, tx, pending) : null;
  const key = view ? `${view.id}${view.action ? '1' : '0'}` : '';

  useEffect(() => {
    if (view) first.current?.focus({ preventScroll: true });
  }, [key]);
  useBack(sheet.open, closeSheet);
  useEffect(() => {
    if (!sheet.open) return undefined;
    const esc = (e) => e.key === 'Escape' && closeSheet();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [sheet.open]);

  if (!view) return null;
  const act = view.action;
  const button = (a, cls, ref) =>
    a.href ? (
      a.external ? (
        <a class={`button ${cls}`} href={a.href} target="_blank" rel="noreferrer" ref={ref} onClick={a.closes ? closeSheet : undefined}>
          {a.label}
        </a>
      ) : (
        <a
          class={`button ${cls}`}
          href={toHost(a.href)}
          ref={ref}
          onClick={(e) => {
            e.preventDefault();
            closeSheet();
            navigate(a.href);
          }}
        >
          {a.label}
        </a>
      )
    ) : (
      <button class={`button ${cls}`} type="button" ref={ref} onClick={a.onClick}>
        {a.label}
      </button>
    );

  return (
    <>
      <div class="sheet-veil" aria-hidden="true" />
      <section class="sheet" role="dialog" aria-modal="false" aria-labelledby="sheet-title" data-state={view.id} data-fail={view.fail ? 'true' : 'false'} data-feast={view.feast ? 'true' : undefined}>
        {view.feast && <Feast words={view.feast} />}
        <div class="sheet-who">
          <i aria-hidden="true">
            <img src={seedling} alt="" />
          </i>
          <p>
            <b>{PREVIEW ? 'Preview wallet' : 'Adena'}</b>
            <span>{PREVIEW ? 'A stand-in, nothing is sent' : 'Onyx testnet'}</span>
          </p>
        </div>
        <button class="sheet-x" type="button" aria-label="Hide this panel" onClick={closeSheet}>
          <Icon name="close" />
        </button>
        <div class="sheet-says" aria-live="polite" aria-atomic="true">
          <div class="bubble">
            <h2 id="sheet-title" tabIndex={-1} ref={act ? null : first}>
              {view.title}
            </h2>
            <p class="line">{view.line}</p>
          </div>
          {view.message && w.phase === 'idle' && <p class="bubble line">{view.message}</p>}
          {view.detail && <p class="bubble detail">{view.detail}</p>}
        </div>
        {(act || view.secondary) && (
          <div class="sheet-actions">
            {act && button(act, 'primary', first)}
            {view.secondary && button(view.secondary, 'secondary')}
          </div>
        )}
      </section>
    </>
  );
}
