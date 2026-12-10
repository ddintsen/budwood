// The story page's director: one world, one lens. The grown sample tree with the table beside it, the walk to a plot
// where a new tree rises generation by generation, the night orchard where the recorded acts fly, and the visitor's
// own tree at the end. The page says where the reader is (s, 0..5) and what the record holds; this places the lens,
// the keeper, the trees and the lights (engine.js `direct`).
import { CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry, TorusGeometry } from 'three';
import { uniforms, sway } from './shared.js';
import { build } from './builder.js';
import { makeTree, treeQuality } from './tree.js';
import { memory } from './growth.js';
import { founderSpot, swell } from './land.js';
import { groundLantern } from './table.js';
import { createSwarm } from './swarm.js';
import { K } from './geometry.js';
import { grow, ageAt } from '../rules.js';
import { growTree, SAMPLE } from '../trees.js';
import { DONOR, SHOOT, keeperAt, shotsFor, viewAt, viewOf, smooth } from '../story/shots.js';
import { SHOOT_TREE } from '../story/trees.js';

// the night orchard, [x, z]: the trees people planted stand in front, in the order they were planted; the founders of
// the preview behind them
const PLOTS = [[17, 3], [8, -3], [27, -2], [20, -11], [32, -12], [11, -14], [3, -13], [36, 0], [24, -24], [14, -28]];
const FOUNDER_PLOTS = [[9, -22], [30, -23], [19, -34], [1, -29], [40, -33], [8, -44], [29, -45], [-10, -40]];
const placed = (spots, i, narrow) => {
  const [x, z] = spots[i % spots.length];
  return narrow ? [6 + (x - 17) * 0.45, z - 4] : [x, z];
};

export function makeStory(pieces, hooks) {
  const { scene, kit, land, lights, renderer, quality, phone, calm } = pieces;
  const group = new Group();
  scene.add(group);
  const lamp = groundLantern(); // marks the place of each shot
  lamp.group.visible = false;
  const night = createSwarm(calm);
  const mine = createSwarm(calm);
  const carried = createSwarm(calm); // the light that leaves the donor's crown with the cutting
  group.add(lamp.group, night.group, mine.group, carried.group);

  let gone = false;
  let dirty = true;
  const born = performance.now();
  const changed = () => {
    dirty = true;
  };

  // ---- trees: built in the worker, kept while the page is open
  async function raise(grown, at, plan = null, q = treeQuality(phone)) {
    const built = await build(grown, q, plan);
    if (gone) return null;
    const t = makeTree(built, kit);
    t.group.position.set(at[0], swell(at[0], at[1]), at[1]);
    t.group.visible = false;
    group.add(t.group);
    changed();
    return { grown, built, at, group: t.group, total: built.total, dispose: () => (group.remove(t.group), t.dispose()) };
  }
  const donorGrown = growTree(SAMPLE, 0).grown;
  let donor = null;
  const shoot = [];
  const shootGrown = Array.from({ length: 7 }, (_, i) => grow({ ...SHOOT_TREE, age: i + 1, elongation: 1000, grafts: [] }));
  (async () => {
    donor = await raise(donorGrown, DONOR);
    // the cutting's light leaves the donor's crown and crosses to the plot where the new tree rises
    carried.set([{ kind: 'graft', from: [DONOR[0] + 0.4, topOf(donorGrown) * 0.74, DONOR[1]], to: [SHOOT[0], 1.5, SHOOT[1]] }]);
    for (let g = 0; g < 7 && !gone; g++) shoot[g] = await raise(shootGrown[g], SHOOT, g ? { mode: 'grow', prev: memory(shootGrown[g - 1]) } : { mode: 'plant' });
    shootReady = true;
    pump();
  })().catch((error) => console.warn('story trees failed', error));

  // ---- growth motion (one clock for every tree that was built with a motion)
  let growing = null;
  const animate = (tree) => {
    if (calm || !tree?.total) return;
    growing = { from: performance.now(), total: tree.total + 500 };
    uniforms.uGrowTime.value = 0;
  };

  // ---- the night orchard: the recorded trees at the block the rewind stands on
  const orchard = new Map(); // id -> { key, tree, wanted }
  let record = { trees: [], acts: [] };
  let pumping = false;
  let shootReady = false; // the orchard is built after the trees the first screens need
  let orchardNarrow = null;
  const topOf = (grown) => Math.max((-grown.bounds.minY * K), 1.2);
  async function pump() {
    if (pumping || !shootReady) return;
    pumping = true;
    for (;;) {
      const next = [...orchard.values()].find((o) => o.wanted && o.key !== o.wanted.key);
      if (!next || gone) break;
      const wanted = next.wanted;
      const tree = await raise(wanted.grown, wanted.at, null, treeQuality(true)).catch(() => null);
      if (!tree) break;
      next.tree?.dispose();
      next.tree = tree;
      next.key = wanted.key;
    }
    pumping = false;
  }
  function plant(narrow) {
    orchardNarrow = narrow;
    const own = record.trees.filter((t) => !t.founder).sort((a, b) => a.plantedAt - b.plantedAt || a.id - b.id).slice(0, PLOTS.length);
    const first = record.trees.filter((t) => t.founder).sort((a, b) => a.id - b.id).slice(0, FOUNDER_PLOTS.length);
    const seen = new Set();
    [...own.map((t, i) => [t, placed(PLOTS, i, narrow)]), ...first.map((t, i) => [t, placed(FOUNDER_PLOTS, i, narrow)])].forEach(([t, at]) => {
      seen.add(t.id);
      const { age, elongation } = ageAt(Math.max(t.height - t.plantedAt, 0));
      const stretch = Math.round(elongation / 250) * 250;
      const key = `${age}|${stretch}|${t.grafts.length}|${at}`;
      const grown = grow({ seed: t.seed, habit: t.habit, blossom: t.blossom, leaf: t.leaf, age, elongation: stretch, grafts: t.grafts });
      const slot = orchard.get(t.id) ?? { key: null, tree: null };
      slot.wanted = { key, grown, at };
      orchard.set(t.id, slot);
    });
    for (const [id, slot] of orchard) {
      if (seen.has(id)) continue;
      slot.tree?.dispose();
      orchard.delete(id);
    }
    pump();
    // where each act flies: from the crown of the donor to the crown that took the cutting, or up from a new tree
    const crown = (id) => {
      const slot = orchard.get(id);
      if (slot) {
        const { grown, at } = slot.wanted;
        return [at[0], topOf(grown) * 0.72, at[1]];
      }
      const t = record.trees.find((x) => x.id === id);
      if (!t) return null;
      const [x, z] = founderSpot(t.blossom, narrow);
      return [x, swell(x, z) + 6.4, z];
    };
    night.set(
      record.acts
        .map((a) => {
          const to = crown(a.tree);
          if (!to) return null;
          if (a.kind === 'plant') return { kind: 'plant', from: [to[0], 0.4, to[2]], to: [to[0], to[1] / 0.72 + 2.2, to[2]] };
          const from = crown(a.from);
          return from && { kind: 'graft', from, to };
        })
        .filter(Boolean),
    );
    changed();
  }

  // ---- the visitor's own tree at the end, and its replay
  let hero = null; // { tree, key }
  let heroKey = '';
  let replay = null;
  /** data: { id, key, grown } or null; carriers: how many other trees carry its wood. */
  let handed = { data: null, carriers: 0 };
  // its wood on other trees: one warm light for each tree that carries it, out in the orchard; with no tree of the
  // reader's yet, one light rises from the lantern that marks the empty plot
  function gather() {
    const { data, carriers } = handed;
    const keep = shotsFor(orchardNarrow ?? false)[5].keeper.at;
    const spot = [keep[0] + 3.8, keep[1] - 3]; // beside him, not over his hat
    mine.set(
      data
        ? Array.from({ length: Math.min(carriers, 8) }, (_, i) => {
            const side = i % 2 ? -1 : 1;
            return { kind: 'graft', from: [0, topOf(data.grown) * 0.7, 0], to: [side * (7 + i * 2.4), 3.2 + (i % 3), -9 - i * 5] };
          })
        : [{ kind: 'plant', from: [spot[0], 0.5, spot[1]], to: [spot[0], 4.6, spot[1]] }],
    );
    changed();
  }
  async function setHero(data, carriers = 0) {
    handed = { data, carriers };
    gather();
    const key = data?.key ?? '';
    if (key === heroKey) return;
    heroKey = key;
    if (!data) {
      hero?.tree.dispose();
      hero = null;
      return;
    }
    const tree = await raise(data.grown, DONOR);
    if (!tree || key !== heroKey) return void tree?.dispose();
    hero?.tree.dispose();
    hero = { tree, key };
  }
  /** steps: [{ grown }] oldest first; say(i) as each generation arrives, say(-1) when the tree is back as it is. */
  async function startReplay(steps, say) {
    replay?.stop();
    const built = [];
    let stopped = false;
    const mineNow = (replay = {
      current: null,
      stop() {
        stopped = true;
        built.forEach((t) => t?.dispose());
        built.length = 0;
        uniforms.uGrowTime.value = 1e9;
        growing = null;
      },
    });
    for (let i = 0; i < steps.length; i++) built.push(await raise(steps[i].grown, DONOR, i ? { mode: 'grow', prev: memory(steps[i - 1].grown) } : { mode: 'plant' }));
    for (let i = 0; i < steps.length && !stopped && !gone; i++) {
      mineNow.current = built[i];
      animate(built[i]);
      say(i);
      changed();
      await new Promise((r) => setTimeout(r, calm ? 700 : Math.max((built[i]?.total ?? 0) + 160, 760)));
    }
    if (!stopped) {
      say(-1);
      mineNow.stop();
      if (replay === mineNow) replay = null;
      changed();
    }
  }

  // ---- the generation the visitor holds the new tree at
  let gen = 1;
  let shownGen = 0;

  // ---- the wood the wish tags can hang from: places along the new tree's branches
  const anchorCache = new Map();
  function anchors(i) {
    const t = shoot[i];
    if (!t) return [];
    let list = anchorCache.get(i);
    if (list) return list;
    const spots = t.grown.segments
      .map((s, k) => ({ s, p: [t.built.mids[k * 3], t.built.mids[k * 3 + 1], t.built.mids[k * 3 + 2]] }))
      .filter(({ s, p }) => s.kind !== 'sprout' && p[1] > 2.2)
      .map(({ p }) => p)
      .sort((a, b) => a[0] - b[0]);
    const n = Math.min(90, spots.length);
    list = Array.from({ length: n }, (_, k) => spots[Math.floor((k * spots.length) / n)]);
    anchorCache.set(i, list);
    return list;
  }

  // ---- one frame
  let shown = null;
  let active = '';
  let pointer = [0, 0];
  const eased = [0, 0];
  const move = (e) => {
    if (e.pointerType === 'touch') return;
    pointer = [e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5];
  };
  window.addEventListener('pointermove', move);

  // the sun's shadow map covers the crown that stands and the keeper with the ground before him
  let stood = null;
  let fitted = '';
  function shade(at) {
    const min = stood ? [...stood.min] : [-6, 0, -4];
    const max = stood ? [...stood.max] : [6, 4, 4];
    if (at) {
      min[0] = Math.min(min[0], at[0] - 2);
      max[0] = Math.max(max[0], at[0] + 2);
      min[2] = Math.min(min[2], at[1] - 2);
      max[2] = Math.max(max[2], at[1] + 2);
      max[1] = Math.max(max[1], 3);
    }
    const sig = [...min, ...max].map((n) => Math.round(n * 2)).join();
    if (sig === fitted) return;
    fitted = sig;
    lights.fit(min, max);
  }

  // the grass trodden short where a shot stands him
  let boots = null;
  let bootsNarrow = null;
  function dress(narrow, extra = null) {
    if (bootsNarrow === narrow) return;
    bootsNarrow = narrow;
    if (boots) {
      group.remove(boots);
      boots.geometry.dispose();
    }
    boots = land.boots([...shotsFor(narrow), ...(extra ? [extra] : [])].filter((shot) => shot.keeper).map((shot) => [shot.keeper.at[0], shot.keeper.at[1], 1.25]));
    group.add(boots);
  }

  function stand(tree, which) {
    if (!tree || active === which) return;
    active = which;
    const { built, at, grown } = tree;
    const min = [built.box.min[0] + at[0], built.box.min[1], built.box.min[2] + at[1]];
    const max = [built.box.max[0] + at[0], built.box.max[1], built.box.max[2] + at[1]];
    stood = { min: [min[0] - 1, min[1], min[2]], max: [max[0] + 1, max[1], max[2] + 1] };
    land.setTree(grown, { min, max }, at[0] + ((grown.bounds.minX + grown.bounds.maxX) / 2) * K);
  }

  function frame(now, dt) {
    const [W, H] = hooks.size();
    const target = hooks.target();
    if (target == null || !W) return null;
    shown = shown === null || calm ? (calm ? Math.round(target) : target) : shown + (target - shown) * (1 - Math.exp(-dt * 7));
    if (Math.abs(shown - target) < 0.0005 && !calm) shown = target;
    const s = shown;
    const sig = `${s}|${W}x${H}`;
    if (calm && !dirty && !growing && sig === frame.sig && now - born > 6000) return null;
    frame.sig = sig;
    dirty = false;

    // a picture script may hold a framing of its own (scripts/pictures.mjs); the page never does
    const held = hooks.held?.() ?? null;
    const v = held ? viewOf(held, W, H, renderer.getPixelRatio() || 1) : viewAt(s, W, H, renderer.getPixelRatio() || 1);
    if (!calm) {
      // the lens breathes and leans a little with the pointer
      eased[0] += (pointer[0] - eased[0]) * Math.min(1, dt * 2.4);
      eased[1] += (pointer[1] - eased[1]) * Math.min(1, dt * 2.4);
      v.eye[0] += Math.sin(((now - born) / 18000) * Math.PI * 2) * 0.1 + eased[0] * 0.3;
      v.eye[1] += eased[1] * -0.12;
      // and it trucks with the scroll: near things slide past far things, as in a shot taken from a moving cart
      const run = hooks.scroll?.() ?? 0;
      v.eye[0] += Math.sin(run * 2.3) * 0.7;
      v.eye[1] += Math.sin(run * 1.4 + 1) * 0.1;
    }

    if (orchardNarrow !== null && orchardNarrow !== v.narrow) {
      plant(v.narrow);
      gather();
    }
    if (orchardNarrow === null) orchardNarrow = v.narrow;

    // which trees stand in the world now
    const nightOn = s >= 3.5 && s < 4.5;
    const heroOn = s >= 4.5;
    if (donor) donor.group.visible = s < 1.9; // gone before the lens reaches the new tree, so no edge of it stays by the words
    const want = held ? held.gen : s < 2.5 ? gen : Math.max(gen, 6);
    shoot.forEach((t, i) => t && (t.group.visible = s >= 1.05 && s < 3.5 && i === want - 1));
    if (s >= 1.05 && s < 3.5 && shoot[want - 1] && want !== shownGen) {
      if (want === shownGen + 1) animate(shoot[want - 1]);
      shownGen = want;
    }
    for (const slot of orchard.values()) if (slot.tree) slot.tree.group.visible = nightOn;
    if (hero) hero.tree.group.visible = heroOn && !replay?.current;
    if (replay?.current) replay.current.group.visible = heroOn;

    if (s < 1.5) stand(donor, 'donor');
    else if (s < 3.5) stand(shoot[Math.max(want, 4) - 1], 'shoot');
    else if (nightOn || !hero) {
      if (nightOn) stood = { min: [-4, 0, -30], max: [38, 11, 6] };
      if (active !== 'none') {
        active = 'none';
        land.clearTree();
      }
    } else stand(hero.tree, `hero ${heroKey}`);

    dress(v.narrow, held);
    const k = held ? { ...held.keeper, opacity: 1, step: 0, walking: 0 } : keeperAt(s, v.narrow);
    const time = calm ? 4.2 : (now - born) / 1000;
    lamp.group.visible = !!k;
    if (k) {
      lamp.group.position.set(k.at[0], swell(k.at[0], k.at[1]), k.at[1]);
      lamp.tick(time, k.opacity);
    }
    shade(k?.at);

    if (growing) {
      const t = now - growing.from;
      if (t < growing.total) uniforms.uGrowTime.value = t;
      else {
        uniforms.uGrowTime.value = 1e9;
        growing = null;
        changed();
      }
    }

    const seconds = calm ? 0 : (now - born) / 1000;
    const dpr = renderer.getPixelRatio();
    carried.update(seconds, smooth(0.62, 0.9, s) * (1 - smooth(2.3, 2.5, s)), v.f * dpr);
    night.update(seconds, smooth(3.55, 3.85, s) * (1 - smooth(4.3, 4.46, s)), v.f * dpr);
    mine.update(seconds, heroOn ? smooth(4.6, 4.85, s) : 0, v.f * dpr);
    v.want = want;
    return v;
  }

  return {
    frame,
    after(v) {
      const i = v.want - 1;
      hooks.onFrame?.(v, anchors(i).map((p) => {
        const q = sway(p, uniforms.uWindTime.value, uniforms.uWind.value);
        return [q[0] + SHOOT[0], q[1], q[2] + SHOOT[1]];
      }));
    },
    // what the page tells the director
    setGeneration(g) {
      gen = g;
      changed();
    },
    setRecord(trees, acts) {
      record = { trees, acts };
      plant(orchardNarrow ?? false);
    },
    setHero,
    startReplay,
    changed,
    dispose() {
      gone = true;
      window.removeEventListener('pointermove', move);
      replay?.stop();
      donor?.dispose();
      shoot.forEach((t) => t?.dispose());
      for (const o of orchard.values()) o.tree?.dispose();
      hero?.tree.dispose();
      lamp.dispose();
      boots?.geometry.dispose();
      night.dispose();
      mine.dispose();
      carried.dispose();
      scene.remove(group);
      uniforms.uGrowTime.value = 1e9;
    },
  };
}
