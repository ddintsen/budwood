// The parts every screen shares: the header, its menu and the tabs of a phone, the foot of the first screen, the footer,
// the wallet sheet.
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
import nightWide from './assets/nursery/night-wide.webp';
import nightTall from './assets/nursery/night-tall.webp';

export function Icon({ name }) {
  const paths = {
    check: 'M3 8.5l3.2 3.2L13 4.8',
    close: 'M3.5 3.5l9 9M12.5 3.5l-9 9',
  };
  return (
    <svg class="icon" viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path d={paths[name]} fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

/** The pages of the site, in the order of the header, the menu and the footer. */
export const PAGES = [
  ['/story', 'Story'],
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

/** The tabs at the foot of a phone and an upright tablet; the rest of the pages are under "More". */
const TABS = [
  ['/orchard', 'Orchard'],
  ['/plant', 'Plant'],
  ['/garden', 'Garden'],
  ['/story', 'Story'],
];
const tabbed = (href) => (TABS.some(([t]) => t === href) ? 'true' : undefined);

const pageLinks = (path, { onClick, keep, of = PAGES } = {}) =>
  of.map(([href, name]) => (
    <Link key={href} class="navlink" href={href} aria-current={currentOf(path, href)} onClick={onClick} data-keep={keep} data-tab={tabbed(href)}>
      {name}
    </Link>
  ));

/** The header keeps three pages in sight; the rest hang under one word. */
const TOP = ['/story', '/orchard', '/garden'];
function More({ path }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const escape = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      ref.current?.querySelector('button')?.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  const rest = PAGES.filter(([href]) => !TOP.includes(href));
  const here = rest.some(([href]) => currentOf(path, href));
  return (
    <div class={`more${open ? ' open' : ''}`} ref={ref} onFocusOut={(e) => e.relatedTarget && !ref.current.contains(e.relatedTarget) && setOpen(false)}>
      <button class={`navlink more-open${here ? ' here' : ''}`} type="button" aria-expanded={open} aria-controls="more-pages" onClick={() => setOpen((o) => !o)}>
        More
      </button>
      <div class="more-list" id="more-pages">
        {pageLinks(path, { of: rest, onClick: () => setOpen(false) })}
      </div>
    </div>
  );
}

/** The menu of narrower screens: a modal dialog, so the page behind is inert, Escape closes it and focus comes back. */
function Menu({ open, path, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => {
    if (!open || typeof matchMedia !== 'function') return undefined;
    const wide = matchMedia('(min-width: 1100px)');
    const gone = () => wide.matches && ref.current?.close();
    wide.addEventListener('change', gone);
    return () => wide.removeEventListener('change', gone);
  }, [open]);
  const close = () => ref.current?.close();
  useBack(open, close);
  return (
    <dialog ref={ref} class="menu" aria-label="Menu" onClose={onClose}>
      <div class="menu-head">
        <Link class="home-link" href="/" aria-label="Budwood" onClick={close}>
          <Wordmark />
        </Link>
        <button class="menu-close" type="button" aria-label="Close the menu" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      <nav aria-label="Menu pages">{pageLinks(path, { onClick: close })}</nav>
    </dialog>
  );
}

export function Header({ path }) {
  const w = useStore(walletStore);
  const [menu, setMenu] = useState(false);
  const ready = w.phase === 'ready';
  const label = ready ? (PREVIEW ? previewName(w.address) : shortAddress(w.address)) : PREVIEW ? 'Connect wallet' : 'Connect Adena';
  const short = ready ? 'Connected' : 'Connect';
  return (
    <>
      <header>
        <Link class="home-link" href="/" aria-label="Budwood" data-keep="box">
          <Wordmark />
        </Link>
        <div class="bar">
          <nav class="pages" aria-label="Pages" data-keep="box">
            {pageLinks(path, { of: PAGES.filter(([href]) => TOP.includes(href)) })}
            <More path={path} />
          </nav>
          <button class="menu-open" type="button" aria-haspopup="dialog" onClick={() => setMenu(true)} data-keep="box">
            Menu
          </button>
          <button class="button secondary" type="button" onClick={connect} data-keep="box" data-wallet>
            <span class="wide">{label}</span>
            <span class="narrow">{short}</span>
          </button>
        </div>
      </header>
      <nav class="tabbar" aria-label="Sections">
        {TABS.map(([href, name]) => (
          <Link key={href} href={href} aria-current={currentOf(path, href)}>
            {name}
          </Link>
        ))}
        <button class={`menu-open${PAGES.some(([href]) => !tabbed(href) && currentOf(path, href)) ? ' here' : ''}`} type="button" aria-haspopup="dialog" onClick={() => setMenu(true)}>
          More
        </button>
      </nav>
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
export function Strip({ sample = false }) {
  return (
    <div class="strip">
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
 * The end of every page: the orchard at night, with one paper label that holds the ways out. Screens that are a tool
 * (a tree, a cutting, the planting bench) keep the label alone; `words` is off where the page has just said them.
 */
export function Footer({ path, full = true, words = true }) {
  const ref = useRef(null);
  const seen = useSeen(ref);
  return (
    <footer class={`foot${full ? ' end' : ''}`} ref={ref}>
      {full && (
        <div class="end-scene">
          <picture>
            <source media="(max-width: 699px)" srcSet={nightTall} width="758" height="1024" />
            <img src={nightWide} width="1536" height="1024" loading="lazy" decoding="async" alt="At night the keeper kneels by his lantern, tying a label to a young cutting among the orchard’s trees." />
          </picture>
          {words && (
            <div class="end-words">
              <h2>
                Leave one <span>for the next.</span>
              </h2>
              <div class="actions">
                <Link class="button primary" href="/tree/4?pick=1">
                  Cut a branch
                </Link>
                <Link class="textlink" href="/plant">
                  Raise a seedling
                </Link>
              </div>
            </div>
          )}
          {seen && <Readout />}
        </div>
      )}
      <div class="label">
        <div class="label-mark" aria-hidden="true">
          <Wordmark />
        </div>
        <nav aria-label="Footer">{pageLinks(path)}</nav>
        <div class="label-out">
          {PREVIEW ? (
            <p class="state">
              Preview build: the orchard is computed in this browser, not read from a chain. <StartOver />
            </p>
          ) : (
            <p class="state">On the Onyx testnet: {realmLink(shortRealm())}.</p>
          )}
          <Entry />
          <div class="source">
            <a href={CONFIG.source} target="_blank" rel="noreferrer">
              Source on GitHub
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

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
    <section class="sheet" role="dialog" aria-modal="false" aria-labelledby="sheet-title" data-state={view.id} data-fail={view.fail ? 'true' : 'false'}>
      <div aria-live="polite" aria-atomic="true">
        <h2 id="sheet-title" tabIndex={-1} ref={act ? null : first}>
          {view.title}
        </h2>
        <p class="line">{view.line}</p>
        {view.message && w.phase === 'idle' && <p class="line">{view.message}</p>}
        {view.detail && <p class="detail">{view.detail}</p>}
      </div>
      {(act || view.secondary) && (
        <div class="sheet-actions">
          {act && button(act, 'primary', first)}
          {view.secondary && button(view.secondary, 'secondary')}
        </div>
      )}
    </section>
  );
}
