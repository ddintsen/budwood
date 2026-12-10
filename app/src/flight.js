// The passage from one page to the next. No page is cut to: the words go, the lens lifts out of the crown into the
// haze (rig.js, `fly`), the page changes behind it, and the lens comes down onto the first stop of the new page's shot
// while its words rise. A browser that is driven (the tests), a reader who asked for less motion and a page without
// the live orchard get the new page at once.
import { driven } from './arrival.js';

const OUT = 520;
const IN = 820;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const frames = (n) =>
  new Promise((done) => {
    const step = () => (n-- > 0 ? requestAnimationFrame(step) : done());
    step();
  });
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const world = () => globalThis.__scene;

let turn = 0;

/** The live orchard is on the screen and may move. */
export const canFly = () => !driven && !calm() && !document.hidden && !!world()?.drawn && !world().lost && !document.documentElement.classList.contains('flat');

/** Flies out, calls `commit` (which changes the page) in the haze, and flies in. side: which way the lens banks. */
export async function fly(commit, side = 1) {
  const root = document.documentElement;
  const mine = (turn += 1);
  root.dataset.fly = 'out';
  world().rig.fly(1, OUT, side);
  await wait(OUT + 30);
  if (mine !== turn) return; // another link was taken meanwhile: that flight changes the page
  commit();
  root.dataset.fly = 'in';
  // behind the haze the new page lays itself out, reads what it shows and has its tree built
  await frames(3);
  for (let t0 = performance.now(); performance.now() - t0 < 2400 && document.querySelector('main[aria-busy="true"]'); ) await wait(60);
  await Promise.race([world().settled(), wait(700)]);
  await frames(2);
  if (mine !== turn) return;
  world().rig.snap();
  world().rig.fly(0, IN, side);
  await wait(260);
  if (mine === turn) delete root.dataset.fly;
}
