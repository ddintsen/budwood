// Addresses are real paths (/tree/12), so a tree can be shared; the host serves index.html for every path.
import { useEffect, useReducer } from 'preact/hooks';
import { here, toHost } from './base.js';
import { leaveOverlays } from './overlay.js';
import { canFly, fly } from './flight.js';

const listeners = new Set();
let shown = typeof location !== 'undefined' ? location.pathname : '/'; // the page that is on the screen
const notify = () => {
  shown = location.pathname;
  listeners.forEach((f) => f());
};
if (typeof window !== 'undefined') {
  // Back and Forward fly too: the page changes in the haze, and opens at its top
  history.scrollRestoration = 'manual';
  window.addEventListener('popstate', () => {
    if (location.pathname === shown) return notify(); // a sheet or the menu took a step of its own
    if (!canFly()) {
      notify();
      window.scrollTo(0, 0);
      return;
    }
    fly(() => {
      notify();
      window.scrollTo(0, 0);
    }, -1);
  });
}

export function navigate(url, { replace = false } = {}) {
  const to = new URL(toHost(url), location.href).pathname;
  leaveOverlays();
  const show = () => {
    // from an open sheet or menu the new page takes that step's place, so Back leads to the page before
    history[replace || history.state?.over ? 'replaceState' : 'pushState'](null, '', toHost(url));
    leaveOverlays();
    notify();
    window.scrollTo(0, 0);
  };
  // every page is a place in the one orchard, and a link is a flight to it (flight.js)
  if (to === location.pathname || !canFly()) return show();
  fly(show);
}

export function useLocation() {
  const [, tick] = useReducer((x) => x + 1, 0);
  useEffect(() => {
    listeners.add(tick);
    return () => listeners.delete(tick);
  }, []);
  return { path: here().replace(/\/+$/, '') || '/', query: new URLSearchParams(location.search) };
}

export function Link({ href, children, onClick, ...rest }) {
  const go = (e) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target === '_blank') return;
    if (/^https?:/.test(href)) return;
    e.preventDefault();
    navigate(href);
  };
  return (
    <a href={toHost(href)} onClick={go} {...rest}>
      {children}
    </a>
  );
}

/** Matches /tree/:id style patterns. Returns the params or null. */
export function match(pattern, path) {
  const a = pattern.split('/').filter(Boolean);
  const b = path.split('/').filter(Boolean);
  if (a.length !== b.length) return null;
  const params = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}
