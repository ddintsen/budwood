// The site may live below the root of its host (GitHub Pages without a domain of its own). Addresses inside the app are
// written from the root; they gain the base only where the browser sees them, and lose it where the app reads them.
const BASE = (import.meta.env ? import.meta.env.BASE_URL : '/').replace(/\/$/, '');

/** An address of the app as the browser must see it. */
export const toHost = (url) => (url.startsWith('/') && !url.startsWith('//') ? BASE + url : url);

/** The address the browser is at, as the app writes it. */
export const here = () => {
  const p = location.pathname;
  return (BASE && (p === BASE || p.startsWith(`${BASE}/`)) ? p.slice(BASE.length) : p) || '/';
};
