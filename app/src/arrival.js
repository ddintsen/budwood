// The first load (index.html holds the ring and its styles; the master is Monks' Persepolis Reimagined). The count
// climbs while the orchard is built and reaches 100 when there is something to look at: the still of the orchard on the
// first screen, the first 3D frame on a tree's own page. Then the ring opens onto the scene. A click or a key lets it go
// at once, and it never holds the page longer than MAX.
import { render, h } from 'preact';
import { Wordmark } from './brand.jsx';
import { here } from './base.js';

// a driven browser (the tests, the capture scripts) gets neither the wait nor the passing, unless its address asks
export const driven = typeof navigator !== 'undefined' && navigator.webdriver === true && !location.search.includes('arrival');

const MIN = 1500; // long enough to read the count
const MAX = 5000;
const ARC = 351.9; // the length of the inner arc
let gone = false;
let ready = false; // there is something behind the ring to look at
let hurry = false;
let done;
/** Resolves once the preloader has begun to lift, with that frame on its way to the screen. */
export const lifting = new Promise((resolve) => (done = resolve));

function open() {
  if (gone) return;
  gone = true;
  const el = document.getElementById('arrival');
  document.documentElement.classList.add('arrived');
  if (!el) return done();
  el.classList.add('go');
  requestAnimationFrame(() => requestAnimationFrame(done));
  setTimeout(() => el.remove(), 1000);
}

/** The orchard can be shown. */
export function arrive() {
  ready = true;
  if (!document.getElementById('arrival') || driven) open();
}

/** Called before anything is rendered: the name, the count, and the way out. */
export function waiting() {
  const el = document.getElementById('arrival');
  if (!el) return open();
  if (driven) {
    el.remove();
    return open();
  }
  render(h(Wordmark), el.querySelector('.arrival-name'));
  const count = el.querySelector('.arrival-count');
  const arc = el.querySelector('.arrival-arc');
  let shown = 0;
  let last = performance.now();
  const step = (now) => {
    if (gone) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const full = hurry || (ready && now >= MIN);
    // it nears 92 while it waits and runs the rest of the way once the orchard is there
    shown = full ? Math.min(100, shown + dt * 160) : shown + (92 - shown) * Math.min(1, dt * 1.6);
    count.textContent = String(Math.round(shown));
    arc.style.strokeDashoffset = String(ARC * (1 - shown / 100));
    if (shown >= 100) setTimeout(open, hurry ? 0 : 220);
    else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  el.addEventListener('click', open);
  window.addEventListener('keydown', open, { once: true });
  setTimeout(() => (hurry = true), Math.max(0, MAX - performance.now()));
  setTimeout(open, Math.max(0, MAX + 900 - performance.now())); // a hidden tab paints no frames
}

/** Called once the first screen is in the page: only a screen that builds a 3D orchard is worth waiting for. */
export function rendered(gl) {
  if (!gl || here().startsWith('/story') || !document.querySelector('.scene, .poster')) arrive();
}
