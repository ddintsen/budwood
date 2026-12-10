// What the page looks like right now, for the layout of the scene: its size, the ground band, and the lines of
// words and boxes that must stay clear of the tree.
import { keepRects } from './layout.js';

/** The height of the first screen: the box the scene fills. */
export const heroHeight = () => [...document.querySelectorAll('.scene, .poster')].map((e) => e.offsetHeight).find(Boolean) || window.innerHeight;

/**
 * The phone layout (one column, the tree above its words) is for a narrow window that stands upright. A narrow window
 * on its side (a phone turned over) is too low for it and takes the wide layout, which a low window makes smaller.
 */
export const phoneNow = () => document.documentElement.clientWidth < 700 && window.innerHeight >= document.documentElement.clientWidth;
/** A small device, for how much the scene draws (grass, the near lens, shadows): a phone stays one when it is turned on its side. */
export const smallDevice = () => document.documentElement.clientWidth < 700 || (window.innerHeight < 500 && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
/** On a phone a bench page gives the tree the upper half of the screen, and its words start under the tree. */
const upperNow = () => phoneNow() && document.documentElement.dataset.layout === 'bench';

export function measure(groundPx) {
  const W = document.documentElement.clientWidth;
  const style = getComputedStyle(document.documentElement);
  const H = heroHeight();
  const down = window.scrollY; // everything is measured from the top of the page, where the first screen starts
  const phone = phoneNow();
  const upper = upperNow();
  const ground = groundPx ?? (parseInt(style.getPropertyValue('--ground'), 10) || 56);
  const all = [...document.querySelectorAll('[data-keep]')];
  const onGround = (e) => !!e.closest('[data-ground]');
  const keep = keepRects();
  // on a phone, what starts below the tree's own ground (a form dropped under the first screen) does not push the tree about
  const below = (e) => phone && e.getBoundingClientRect().top + down >= H - ground;
  // actions that stand at the foot of the screen (a phone's, an upright tablet's) are on the ground, under the tree
  const footed = (e) => phone || getComputedStyle(e.closest('[data-ground]')).position === 'absolute';
  // with the tree in the upper half, only the header stands over it
  const kept = all.filter((e) => (upper ? !!e.closest('.bw-head') : !(onGround(e) && footed(e)) && !below(e)));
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
  // the horizon rises with the ground, so the foot of the tree still stands on the meadow
  return { W, H, phone, room: false, ground, keep, clear, sink, horizon: upper ? 0.38 : undefined, stackTop: bottom + (phone ? 16 : 40) };
}

/** The height of the turf under the tree: a fifth of the screen, a quarter on a phone, and the lower half where the words stand under the tree. */
export const groundBand = () => Math.round(heroHeight() * (upperNow() ? 0.52 : phoneNow() ? 0.25 : 0.2));

export const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
