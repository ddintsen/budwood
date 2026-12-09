// The first load. index.html shows a sprig growing from the first byte (opacity and transform only, so it keeps
// moving while the page is busy). On the first screen it opens onto the still of the orchard as soon as that picture
// is there, and the 3D scene is built once it has begun to lift (the lift is carried by the browser's compositor, so
// the building does not stop it); on a tree's own page it opens when the first 3D frame is ready. A click or a key
// lets it go at once, and it never holds the page longer than MAX.
import { render, h } from 'preact';
import { Wordmark } from './brand.jsx';
import { here } from './base.js';

// a driven browser (the tests, the capture scripts) gets neither the wait nor the passing, unless its address asks
export const driven = typeof navigator !== 'undefined' && navigator.webdriver === true && !location.search.includes('arrival');

const MIN = 1500; // the sprig has just finished growing
const MAX = 5000;
let gone = false;
let done;
/** Resolves once the preloader has begun to lift, with that frame on its way to the screen. */
export const lifting = new Promise((resolve) => (done = resolve));

export function arrive() {
  if (gone) return;
  gone = true;
  const el = document.getElementById('arrival');
  const open = () => {
    document.documentElement.classList.add('arrived');
    if (!el) return done();
    el.classList.add('go');
    requestAnimationFrame(() => requestAnimationFrame(done));
    setTimeout(() => el.remove(), 900);
  };
  if (el) setTimeout(open, Math.max(0, MIN - performance.now()));
  else open();
}

/** Called before anything is rendered: the name, and the ways out. */
export function waiting() {
  const el = document.getElementById('arrival');
  if (!el) return arrive();
  if (driven) {
    el.remove();
    return arrive();
  }
  render(h(Wordmark), el.querySelector('.arrival-name'));
  el.addEventListener('click', arrive);
  window.addEventListener('keydown', arrive, { once: true });
  setTimeout(arrive, Math.max(0, MAX - performance.now()));
}

/** Called once the first screen is in the page: only a screen that builds a 3D orchard is worth waiting for. */
export function rendered(gl) {
  if (!gl || here().startsWith('/story') || !document.querySelector('.scene, .poster')) arrive();
}
