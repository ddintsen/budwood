// Addresses are real paths (/tree/12), so a tree can be shared; the host serves index.html for every path.
import { useEffect, useReducer } from 'preact/hooks';
import { driven } from './arrival.js';
import { here, toHost } from './base.js';
import { leaveOverlays } from './overlay.js';

const listeners = new Set();
const notify = () => listeners.forEach((f) => f());
if (typeof window !== 'undefined') window.addEventListener('popstate', notify);

export function navigate(url, { replace = false } = {}) {
  const from = location.pathname;
  // from an open sheet or menu the new page takes that step's place, so Back leads to the page before
  history[replace || history.state?.over ? 'replaceState' : 'pushState'](null, '', toHost(url));
  leaveOverlays();
  const show = () => {
    notify();
    window.scrollTo(0, 0);
  };
  // one screen passes into the next, as in an app, where the browser can do it and motion is welcome
  if (driven || location.pathname === from || !document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return show();
  const passing = document.startViewTransition(() => {
    show();
    return new Promise((r) => setTimeout(r, 60)); // the new screen lays itself out before it is pictured
  });
  passing.ready.catch(() => {}); // a hidden tab skips the picture; the screen has changed all the same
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
