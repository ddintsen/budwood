// What the page looks like right now, for the layout of the scene: its size, the ground band, and the lines of
// words and boxes that must stay clear of the tree.
import { keepRects } from './layout.js';

/** The height of the first screen: the box the scene fills (it scrolls away with the page). */
export const heroHeight = () => [...document.querySelectorAll('.scene, .poster')].map((e) => e.offsetHeight).find(Boolean) || window.innerHeight;

export function measure(groundPx) {
  // a tree in a framed room (the planting bench, the graft card) is laid out for the frame, not for the page
  const frame = document.querySelector('.tree-room .scene');
  const W = frame?.clientWidth || document.documentElement.clientWidth;
  const style = getComputedStyle(document.documentElement);
  const H = heroHeight();
  const down = window.scrollY; // everything is measured from the top of the page, where the first screen starts
  const phone = document.documentElement.clientWidth < 700;
  const room = !!frame;
  const ground = groundPx ?? (room ? groundBand() : parseInt(style.getPropertyValue('--ground'), 10) || 56);
  const all = [...document.querySelectorAll('[data-keep]')];
  const onGround = (e) => !!e.closest('[data-ground]');
  const keep = keepRects();
  // on a phone, what starts below the tree's own ground (a form dropped under the first screen) does not push the tree about
  const below = (e) => phone && e.getBoundingClientRect().top + down >= H - ground;
  // actions that stand at the foot of the screen (a phone's, an upright tablet's) are on the ground, under the tree
  const footed = (e) => phone || getComputedStyle(e.closest('[data-ground]')).position === 'absolute';
  const kept = all.filter((e) => !(onGround(e) && footed(e)) && !below(e) && (!frame || frame.contains(e)));
  const range = document.createRange();
  let bottom = 0;
  for (const e of kept) {
    if (e.dataset.keep === 'text') {
      range.selectNodeContents(e);
      // words that slide into place (the headline's first moment) count where their element stands, not where they are
      const most = e.getBoundingClientRect().bottom + 0.2 * parseFloat(getComputedStyle(e).fontSize);
      for (const r of range.getClientRects()) bottom = Math.max(bottom, Math.min(r.bottom, most) + down);
    } else bottom = Math.max(bottom, e.getBoundingClientRect().bottom + down);
  }
  const sink = parseFloat(style.getPropertyValue('--sink')) || 0;
  // the words labels must not cover, as they are set (the tree itself may stand behind them)
  const clear = [...document.querySelectorAll('[data-clear]')]
    .flatMap((e) => (range.selectNodeContents(e), [...range.getClientRects()]))
    .map((r) => ({ left: r.left, right: r.right, top: r.top + down, bottom: r.bottom + down }));
  return { W, H, phone, room, ground, keep, clear, sink, stackTop: bottom + (phone ? 24 : 40) };
}

/** The height of the turf under the tree in the 3D layout: a fifth of the screen, a quarter on a phone. */
export const groundBand = () => Math.round(heroHeight() * (document.querySelector('.tree-room .scene') ? 0.11 : document.documentElement.clientWidth < 700 ? (document.querySelector('.screen:not(.form) > .actions > :nth-child(3)') ? 0.32 : 0.25) : 0.2));

export const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
