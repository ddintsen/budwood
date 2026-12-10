// The night orchard at the foot of every page: a director for the engine's lens (engine.js `direct`), the way the story
// is one. The eight founder trees of the realm stand in blossom in two rows under a low sky, and lights cross between the
// crowns like fireflies, one for each hand that has ever carried wood across.
// The scroll walks the lens a little way in as the page ends. Nothing here is a picture: the same trees, meadow and
// lantern as the first screen, at night.
import { Group } from 'three';
import { build } from './builder.js';
import { makeTree, treeQuality } from './tree.js';
import { swell } from './land.js';
import { createSwarm } from './swarm.js';
import { K } from './geometry.js';
import { Orchard } from '../chain/sim.js';
import { ageAt, grow, GEN_START, LAST_SPAN, MAX_AGE } from '../rules.js';

const DEG = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

// Which founder stands where, [founder, x, z]; the lens starts at z 22 looking down -z, so the rows are 26 and 36 deep.
// The left of the frame stays open sky, where the words stand; the crowns gather to the right, around the lantern.
const WIDE = [
  [1, 8.5, -4], [3, 20, -9], [0, 0.5, -12.5], [5, 30, -14], [2, 12, -19], [6, 24, -24], [4, -11, -20], [7, 3, -28],
];
// upright screens: fewer trees, closer together, the lens a little further back
const NARROW = [
  [1, 3.4, -3], [3, 9.6, -8], [0, -3.4, -9], [5, 14.5, -13], [2, 3.5, -16], [6, -9, -16],
];
const LAMP = { wide: [-2.4, 5], narrow: [0.2, 7] };

export function makeNight(pieces, hooks) {
  const { scene, kit, land, lights, renderer, phone, calm } = pieces;
  const group = new Group();
  scene.add(group);
  const fire = createSwarm(calm);
  group.add(fire.group);
  land.clearTree();

  let gone = false;
  let dirty = true;
  const born = performance.now();
  const changed = () => {
    dirty = true;
  };

  // ---- the trees: the founders as the realm grows them, full height
  const { age, elongation } = ageAt(GEN_START[MAX_AGE - 1] + LAST_SPAN);
  const founders = new Orchard(0).trees.map((t) => grow({ seed: t.seed, habit: t.habit, blossom: t.blossom, leaf: t.leaf, age, elongation, grafts: [] }));
  const raised = new Map(); // `${index}|${narrow}` -> { group, at, crown, dispose }
  let building = false;
  let told = false;
  let shownNarrow = null;
  async function stand(narrow) {
    if (building) return;
    building = true;
    const spots = narrow ? NARROW : WIDE;
    for (let n = 0; n < spots.length && !gone; n++) {
      const [i, x, z] = spots[n];
      const key = `${i}|${narrow}`;
      if (raised.has(key)) continue;
      const grown = founders[i];
      const built = await build(grown, treeQuality(phone || n > 3), null).catch(() => null);
      if (!built || gone) break;
      const t = makeTree(built, kit);
      t.group.position.set(x, swell(x, z), z);
      t.group.visible = narrow === shownNarrow;
      group.add(t.group);
      const top = Math.max(-grown.bounds.minY * K, 1.2);
      raised.set(key, { group: t.group, at: [x, z], crown: [x, top * 0.74, z], dispose: () => (group.remove(t.group), t.dispose()), narrow });
      changed();
    }
    building = false;
    // the picture stands in until every tree is up, so the orchard is never seen filling in
    if (!gone && !told && [...raised.values()].filter((r) => r.narrow === narrow).length >= spots.length) {
      told = true;
      setTimeout(() => !gone && hooks.ready?.(), 500);
    }
    if (!gone && shownNarrow !== null && [...raised.values()].filter((r) => r.narrow === shownNarrow).length < (shownNarrow ? NARROW : WIDE).length) stand(shownNarrow);
    lightUp();
  }

  // ---- the lights between the crowns: each way carried from one tree to the next in the row behind or beside it
  function lightUp() {
    if (gone || shownNarrow === null) return;
    const mine = [...raised.values()].filter((r) => r.narrow === shownNarrow);
    const ways = [];
    mine.forEach((a, i) => {
      for (const step of [3]) {
        const b = mine[(i + step) % mine.length];
        if (b && b !== a) ways.push({ kind: 'graft', from: a.crown, to: b.crown });
      }
    });
    const [lx, lz] = shownNarrow ? LAMP.narrow : LAMP.wide;
    ways.push({ kind: 'plant', from: [lx + 5, 0.5, lz - 6], to: [lx + 5, 6.4, lz - 6] }, { kind: 'plant', from: [lx + 15, 0.5, lz - 12], to: [lx + 15, 7.2, lz - 12] });
    fire.set(ways);
    changed();
  }

  // ---- the pointer leans the lens a little; the scroll walks it in
  let pointer = [0, 0];
  const eased = [0, 0];
  const move = (e) => {
    if (e.pointerType !== 'touch') pointer = [e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5];
  };
  window.addEventListener('pointermove', move);

  lights.fit([-24, 0, -34], [40, 12, 14]);
  let last = '';
  function frame(now, dt) {
    const [W, H] = hooks.size();
    if (!W || !H) return null;
    const narrow = H > W || (W < 700 && H >= W); // a narrow window on its side takes the wide picture
    const p = calm ? 0.5 : clamp(hooks.progress());
    const sig = `${W}x${H}|${narrow}|${calm ? 0 : Math.round(p * 400)}`;
    if (calm && !dirty && sig === last) return null;
    last = sig;
    dirty = false;
    if (shownNarrow !== narrow) {
      shownNarrow = narrow;
      for (const r of raised.values()) r.group.visible = r.narrow === narrow;
      stand(narrow);
      lightUp();
    }
    const t = ease(p);
    const fov = narrow ? 38 : 33;
    const f = H / 2 / Math.tan((fov / 2) * DEG);
    const time = calm ? 4.2 : (now - born) / 1000;
    if (!calm) {
      eased[0] += (pointer[0] - eased[0]) * Math.min(1, dt * 2.2);
      eased[1] += (pointer[1] - eased[1]) * Math.min(1, dt * 2.2);
    }
    // the lens: level, the horizon below the middle; as the page ends it walks in between the first two rows
    const from = narrow ? [0.4, 2.1, 33] : [-1.4, 2.1, 31];
    const eye = [mix(from[0], from[0] + 1.6, t) + eased[0] * 0.7 + (calm ? 0 : Math.sin(time * 0.21) * 0.25), from[1] - eased[1] * 0.18, mix(from[2], from[2] - (narrow ? 4 : 7), t)];
    const [lx, lz] = narrow ? LAMP.narrow : LAMP.wide;
    fire.update(calm ? 0 : time, 1, f * renderer.getPixelRatio() * 0.6);
    return {
      W,
      H,
      narrow,
      eye,
      px: W * (narrow ? 0.5 : 0.5),
      py: H * (narrow ? 0.64 : 0.62),
      f,
      fov,
      distance: 38,
      key: [mix(8, 10, t), -8],
      pool: [lx, lz, 0.95],
      exposure: 1,
    };
  }

  return {
    frame,
    changed,
    dispose() {
      gone = true;
      window.removeEventListener('pointermove', move);
      for (const r of raised.values()) r.dispose();
      raised.clear();
      fire.dispose();
      scene.remove(group);
    },
  };
}
