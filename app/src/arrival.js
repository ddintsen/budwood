import { render, h } from 'preact';
import { Wordmark } from './brand.jsx';

// a driven browser (the tests, the capture scripts) gets no passing animation, unless its address asks
export const driven = typeof navigator !== 'undefined' && navigator.webdriver === true && !location.search.includes('arrival');

const MIN = 1000; // long enough to read the count
const ARC = 351.9; // the length of the inner arc
let gone = false;
function open() {
  if (gone) return;
  gone = true;
  const el = document.getElementById('arrival');
  document.documentElement.classList.add('arrived');
  if (!el) return;
  el.classList.add('go');
  setTimeout(() => el.remove(), 1000);
}

function ready() {
  if (document.querySelector('#app .scene-retry')) return true;
  return document.readyState === 'complete' && document.fonts.status === 'loaded' &&
    !document.querySelector('#main[aria-busy="true"]') &&
    document.querySelector('.scene3d:not(.ghost)') !== null;
}

export function waiting() {
  const el = document.getElementById('arrival');
  if (!el) return open();
  render(h(Wordmark), el.querySelector('.arrival-name'));
  const count = el.querySelector('.arrival-count');
  const arc = el.querySelector('.arrival-arc');
  let shown = 0;
  let last = performance.now();
  const step = (now) => {
    if (gone) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const full = now >= MIN && ready();
    // it nears 92 while it waits and runs the rest of the way once the orchard is there
    shown = full ? Math.min(100, shown + dt * 160) : shown + (92 - shown) * Math.min(1, dt * 1.6);
    count.textContent = String(Math.round(shown));
    arc.style.strokeDashoffset = String(ARC * (1 - shown / 100));
    if (shown >= 100) open();
    else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  // A stalled request must leave a way to retry without revealing an unfinished scene.
  setTimeout(() => {
    if (gone) return;
    const retry = document.createElement('button');
    retry.className = 'button primary scene-retry';
    retry.textContent = 'Taking too long? Reload';
    retry.onclick = () => location.reload();
    el.append(retry);
  }, 30000);
}
