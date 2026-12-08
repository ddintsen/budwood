// Budwood growth rules: a tree from integer traits.
// Integers only, so a Gno realm can repeat them exactly: truncating int division
// (div), uint32 hashing with wrap-around (mix), and a fixed sine table.
// Coordinates: root at (0, 0), y grows downward, one unit is about 0.1 screen px.

const div = (a, b) => Math.trunc(a / b); // Gno: a / b on ints

// sin(0..90 degrees) * 10000
const SIN = [
  0, 175, 349, 523, 698, 872, 1045, 1219, 1392, 1564, 1736, 1908, 2079, 2250, 2419, 2588, 2756, 2924, 3090, 3256,
  3420, 3584, 3746, 3907, 4067, 4226, 4384, 4540, 4695, 4848, 5000, 5150, 5299, 5446, 5592, 5736, 5878, 6018, 6157, 6293,
  6428, 6561, 6691, 6820, 6947, 7071, 7193, 7314, 7431, 7547, 7660, 7771, 7880, 7986, 8090, 8192, 8290, 8387, 8480, 8572,
  8660, 8746, 8829, 8910, 8988, 9063, 9135, 9205, 9272, 9336, 9397, 9455, 9511, 9563, 9613, 9659, 9703, 9744, 9781, 9816,
  9848, 9877, 9903, 9925, 9945, 9962, 9976, 9986, 9994, 9998, 10000,
];

export function isin(d) {
  d %= 360;
  if (d < 0) d += 360;
  if (d <= 90) return SIN[d];
  if (d <= 180) return SIN[180 - d];
  if (d <= 270) return -SIN[d - 180];
  return -SIN[360 - d];
}
export const icos = (d) => isin(d + 90);
export const along = (len, deg) => [div(icos(deg) * len, 10000), div(isin(deg) * len, 10000)];

export function isqrt(n) {
  if (n < 2) return n;
  let x = n;
  let y = div(x + 1, 2);
  while (y < x) {
    x = y;
    y = div(x + div(n, x), 2);
  }
  return x;
}

// uint32 hash of (seed, node, salt). Each draw is keyed by the node, not by call
// order, so wood that has grown never moves when the tree gets older.
export function mix(seed, node, salt) {
  let h = (seed ^ Math.imul(node, 0x9e3779b1)) >>> 0;
  h = (h ^ Math.imul(salt, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
const pick = (seed, node, salt, lo, hi) => lo + (mix(seed, node, salt) % (hi - lo + 1));

export const MAX_AGE = 7;
// Block counts at which each generation starts (0 = planted) and how long the last one takes to reach
// full length. One block is about 3.6 seconds on Onyx. The realm repeats this table (realm/p/growth/own.gno).
export const GEN_START = [0, 3, 8, 24, 100, 700, 4000];
export const LAST_SPAN = 20000;
export function ageAt(blocks) {
  const b = Math.min(Math.max(blocks, 0), 1000000);
  let age = 1;
  while (age < MAX_AGE && b >= GEN_START[age]) age++;
  const t = age - 1;
  const end = t < MAX_AGE - 1 ? GEN_START[t + 1] : GEN_START[MAX_AGE - 1] + LAST_SPAN;
  return { age, elongation: Math.min(1000, div((b - GEN_START[t]) * 1000, end - GEN_START[t])) };
}
const SPACING = 190; // closest two blossom centres may sit
export const MAX_GRAFTS = 4;
// 431 segments is the most MAX_AGE can produce, so wood is never cut off by the limit
export const LIMITS = { segments: 440, flowers: 260, leaves: 110 };
export const HABITS = [
  { name: 'upright', leader: 85, lateral: 70, angle: [28, 40], upLeader: 24, upLateral: 12, droopFrom: 99, droop: 0, third: 30 },
  { name: 'spreading', leader: 83, lateral: 76, angle: [46, 64], upLeader: 16, upLateral: 5, droopFrom: 99, droop: 0, third: 30 },
  { name: 'weeping', leader: 84, lateral: 76, angle: [42, 58], upLeader: 12, upLateral: 0, droopFrom: 4, droop: 30, third: 14 },
];
// side views stand on a short calyx stem of 94 percent of their radius, a bud on one of 96:
// each is set so the stem ends just inside the bark and never reaches the far side
export const SIDE = [112, 136, 166];
export const STEM = SIDE.map((r) => div(r * 94, 100));
export const BUD_STEM = 96;
export const BLOSSOMS = ['white', 'blush', 'rose', 'crimson', 'apricot', 'butter', 'violet', 'coral'];
export const LEAVES = ['green', 'lime', 'deep', 'copper'];

// turn heading a toward target by pct percent
function toward(a, target, pct) {
  let d = (((target - a) % 360) + 540) % 360 - 180;
  return a + div(d * pct, 100);
}

export function bez(s, t) {
  const u = 1000 - t;
  return [
    div(u * u * s.x0 + 2 * u * t * s.cx + t * t * s.x1, 1000000),
    div(u * u * s.y0 + 2 * u * t * s.cy + t * t * s.y1, 1000000),
  ];
}

// degrees a segment's wood has turned from its chord at t: about 0.115 per unit of bend
const turn = (bend, t) => div(bend * (1000 - 2 * t) * 115, 1000000);

// ---- room: wood never grows through, or right against, other wood
export const CLEAR = 150; // closest a new branch may pass to another
const TRIES = [0, -14, 14, -28, 28]; // headings tried before a branch is given up
const SCION_TRIES = [0, -14, 14, -28, 28, -42, 42, -56, 56, -70, 70, -84, 84]; // headings tried for a cutting
const SCION_SHARES = [100, 70, 45, 25]; // and lengths, percent of the wanted one
export const SCION_MIN = 1100; // a cutting is at least this long when it is bound, even on a short stock
const area = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const split = (p, q) => (p > 0 && q < 0) || (p < 0 && q > 0);
export const crosses = (a, b, c, d) => split(area(a, b, c), area(a, b, d)) && split(area(c, d, a), area(c, d, b));

// squared distance from point p to the straight piece a-b
export function gap(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = dx * dx + dy * dy;
  const t = l ? Math.min(Math.max(div(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) * 1000, l), 0), 1000) : 0;
  const qx = a[0] + div(dx * t, 1000) - p[0];
  const qy = a[1] + div(dy * t, 1000) - p[1];
  return qx * qx + qy * qy;
}

function shape(x, y, ang, len, bend) {
  const [dx, dy] = along(len, ang);
  const [ox, oy] = along(div(len * bend, 1000), ang + 90);
  return { x0: x, y0: y, cx: x + div(dx, 2) + ox, cy: y + div(dy, 2) + oy, x1: x + dx, y1: y + dy };
}

// does the candidate (start, middle, end) cross any of the wood in list, or pass
// closer to it than room?
function blocked(c, parent, list, room) {
  const pts = [[c.x0, c.y0], bez(c, 500), [c.x1, c.y1]];
  const lo = [Math.min(pts[0][0], pts[1][0], pts[2][0]) - CLEAR, Math.min(pts[0][1], pts[1][1], pts[2][1]) - CLEAR];
  const hi = [Math.max(pts[0][0], pts[1][0], pts[2][0]) + CLEAR, Math.max(pts[0][1], pts[1][1], pts[2][1]) + CLEAR];
  for (const o of list) {
    // the wood it grows from, and branches leaving from the very same point, touch it by right
    if (o.index === parent || (o.x0 === c.x0 && o.y0 === c.y0)) continue;
    if (o.box[2] < lo[0] || o.box[0] > hi[0] || o.box[3] < lo[1] || o.box[1] > hi[1]) continue;
    const q = o.pts;
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        if (crosses(pts[i], pts[i + 1], q[j], q[j + 1])) return true;
        if (gap(pts[i + 1], q[j], q[j + 1]) < room * room) return true;
      }
    }
  }
  return false;
}

/**
 * May a cutting be bound onto segment s at generation `bound`? A branch, not a
 * shoot and not the trunk; wood already grown, at most three generations old;
 * nothing grafted on it, above it or below it. `stocks` holds the indices of
 * the segments that already carry a graft.
 */
export function eligible(list, s, bound, stocks) {
  if (!s || s.kind === 'sprout' || s.kind === 'bole' || s.gen < 1 || s.step >= bound || bound - s.step > 3 || s.cutAt <= bound) return false;
  const above = (a, b) => {
    for (let p = b; p >= 0; p = list[p].parent) if (p === a) return true;
    return false;
  };
  return stocks.every((k) => !above(k, s.index) && !above(s.index, k));
}

/**
 * tree: { seed, habit, blossom, leaf, age 1..7, elongation 0..1000,
 *         grafts: [{ on, at, bound, seed, habit, blossom, leaf }] }
 * A graft sits at the end of node `at` of wood `on` (0 = the tree's own wood,
 * k = the k-th graft). From generation `bound` the stock is cut back to there
 * and the donor's wood grows on, with the donor's traits. A graft that is not
 * eligible changes nothing.
 *
 * Growth runs one generation at a time, and a branch is judged only against wood
 * that already stands, so nothing that has grown ever moves or disappears with
 * age. Only a graft removes wood: what grew above its stock.
 */
export function grow(tree) {
  const age = Math.min(Math.max(tree.age, 1), MAX_AGE);
  const elong = tree.elongation === undefined ? 1000 : tree.elongation;
  const asked = (tree.grafts || []).slice(0, MAX_GRAFTS);
  const woods = [tree, ...asked];
  const all = []; // every segment grown, including wood a graft later cuts away
  const accepted = [];

  const add = (s) => {
    s.index = all.length;
    s.kids = [];
    s.pts = [[s.x0, s.y0], bez(s, 500), [s.x1, s.y1]];
    const xs = s.pts.map((p) => p[0]);
    const ys = s.pts.map((p) => p[1]);
    s.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    all.push(s);
    if (s.parent >= 0) all[s.parent].kids.push(s.index);
    return s;
  };

  const raise = (wood, first) => {
    const w = woods[wood];
    const habit = HABITS[w.habit];
    const seed = w.seed;
    const limbs = [];
    limbs[first.step] = [add(first)];
    // wood in the way at step t: all of its own so far, and all of every earlier wood,
    // grown or still to grow, except what a graft has already cut away by then
    const standing = (t) => all.filter((o) => o.wood === wood || (o.wood < wood && !(o.cutAt <= t)));
    // try the wanted heading, then others, then a shorter branch; else none grows
    const place = (p, from, want, t) => {
      const list = standing(t);
      for (let i = 0; i <= TRIES.length && all.length < LIMITS.segments; i++) {
        const ang = want + (i < TRIES.length ? TRIES[i] : 0);
        const len = i < TRIES.length ? from.len : div(from.len * 60, 100);
        const c = shape(from.x, from.y, ang, len, from.bend);
        if (blocked(c, p.index, list, CLEAR)) continue;
        return add({ ...c, wood, id: from.id, gen: from.gen, step: t, kind: from.kind, ang, len, bend: from.bend, parent: p.index });
      }
      return null;
    };

    // all the way to full age, whatever the tree's age now: later wood is shown later
    for (let t = first.step + 1; t < MAX_AGE; t++) {
      limbs[t] = [];
      for (const p of limbs[t - 1] || []) {
        const alt = (p.gen + (seed & 1)) & 1 ? 1 : -1;
        const child = (k, want, ratio, kind) => {
          const id = p.id * 4 + k;
          const side = mix(seed, id, 2) & 1 ? 1 : -1;
          const bend = side * (kind === 'bole' ? pick(seed, id, 3, 100, 190) : pick(seed, id, 3, 30, 130));
          const len = div(div(p.len * ratio, 100) * pick(seed, id, 5, 88, 112), 100);
          const s = place(p, { x: p.x1, y: p.y1, id, gen: p.gen + 1, kind, len, bend }, want, t);
          if (s) limbs[t].push(s);
        };
        const droop = (a, deep) => (deep >= habit.droopFrom ? toward(a, 90, habit.droop) : a);
        const deep = p.gen + 1 - first.gen;
        // leader
        let a = p.ang - alt * pick(seed, p.id, 6, 4, 22);
        child(1, droop(toward(a, -90, habit.upLeader), deep), habit.leader, p.kind === 'bole' && p.gen < 1 ? 'bole' : 'limb');
        // lateral
        let b = p.ang + alt * pick(seed, p.id, 7, habit.angle[0], habit.angle[1]);
        child(2, droop(toward(b, -90, habit.upLateral), deep), habit.lateral, 'limb');
        // a second lateral low in the crown, on some nodes
        if (p.gen >= 1 && p.gen <= 3 && pick(seed, p.id, 8, 0, 99) < habit.third) {
          const c = p.ang - alt * pick(seed, p.id, 9, habit.angle[0] + 8, habit.angle[1] + 14);
          child(3, toward(c, -90, 6), habit.lateral - 8, 'limb');
        }
      }
      // short young shoots, bent, rising from wood two generations old
      for (const p of limbs[t - 2] || []) {
        if (p.gen < 1 || p.gen > 3 || pick(seed, p.id, 10, 0, 99) >= 44) continue;
        const [x, y] = bez(p, pick(seed, p.id, 11, 300, 800));
        const id = p.id * 4;
        const bend = (mix(seed, id, 2) & 1 ? 1 : -1) * pick(seed, id, 3, 80, 140);
        place(p, { x, y, id, gen: t, kind: 'sprout', len: pick(seed, id, 13, 600, 1100), bend }, -90 + pick(seed, p.id, 12, -20, 20), t);
      }
    }
  };

  const lean = (mix(tree.seed, 1, 3) & 1 ? 1 : -1) * pick(tree.seed, 1, 4, 100, 190);
  const rootAng = -90 + pick(tree.seed, 1, 1, -9, 9);
  raise(0, { ...shape(0, 0, rootAng, 2150, lean), wood: 0, id: 1, gen: 0, step: 0, kind: 'bole', ang: rootAng, len: 2150, bend: lean, parent: -1 });

  // a cutting needs room like any other wood: the first clear heading and length,
  // then one that only has to cross nothing. A graft always takes, so the wanted
  // heading stands if even that fails.
  const clearing = (stock, want, full, bend, bound) => {
    const list = all.filter((o) => !(o.cutAt <= bound));
    for (const room of [CLEAR, 0]) {
      for (const share of SCION_SHARES) {
        for (const swing of SCION_TRIES) {
          const len = div(full * share, 100);
          if (!blocked(shape(stock.x1, stock.y1, want + swing, len, bend), stock.index, list, room)) return { ang: want + swing, len };
        }
      }
    }
    return { ang: want, len: full };
  };

  // grafts, listed in the order they were bound
  asked.forEach((g, k) => {
    const wood = k + 1;
    const latest = accepted.length ? accepted[accepted.length - 1].first.step : 0;
    if (g.on >= wood || age <= g.bound || g.bound < latest) return;
    const stock = all.find((o) => o.wood === g.on && o.id === g.at && o.kind !== 'sprout');
    if (!eligible(all, stock, g.bound, accepted.map((u) => u.stock.index))) return;
    const cut = (i) => {
      all[i].cutAt = all[i].cutAt <= g.bound ? all[i].cutAt : g.bound;
      all[i].kids.forEach(cut);
    };
    stock.kids.forEach(cut);
    const want = toward(stock.ang + pick(g.seed, 1, 4, -12, 12), -90, 14);
    const full = Math.max(div(stock.len * 86, 100), SCION_MIN);
    const bend = (mix(g.seed, 1, 2) & 1 ? 1 : -1) * pick(g.seed, 1, 3, 20, 90);
    const { ang, len } = clearing(stock, want, full, bend, g.bound);
    const first = { ...shape(stock.x1, stock.y1, ang, len, bend), wood, id: 1, gen: stock.gen + 1, step: g.bound, kind: 'scion', ang, len, bend, parent: stock.index };
    accepted.push({ graft: k, stock, first });
    raise(wood, first);
  });

  // what stands at this age
  const live = all.filter((s) => s.cutAt === undefined && s.step < age);
  const place = new Map(live.map((s, i) => [s.index, i]));
  const segments = live.map((s) => {
    let { x1, y1, cx, cy } = s;
    // a cutting is cut full length: only wood the tree grows itself lengthens through the generation
    if (s.step === age - 1 && elong < 1000 && s.kind !== 'scion') {
      x1 = s.x0 + div((x1 - s.x0) * elong, 1000);
      y1 = s.y0 + div((y1 - s.y0) * elong, 1000);
      cx = s.x0 + div((cx - s.x0) * elong, 1000);
      cy = s.y0 + div((cy - s.y0) * elong, 1000);
    }
    return {
      wood: s.wood, id: s.id, gen: s.gen, step: s.step, kind: s.kind, ang: s.ang, bend: s.bend, len: s.len,
      x0: s.x0, y0: s.y0, cx, cy, x1, y1, cut: false,
      index: place.get(s.index), parent: s.parent < 0 ? -1 : place.get(s.parent),
      kids: s.kids.filter((k) => place.has(k)).map((k) => place.get(k)),
    };
  });
  const unions = accepted.map((u) => ({ graft: u.graft, segment: place.get(u.stock.index), scion: place.get(u.first.index) }));
  for (const u of unions) segments[u.segment].cut = true;

  // widths: cross-section follows the tips a branch carries (Leonardo's rule)
  const tips = new Array(segments.length).fill(0);
  for (let i = segments.length - 1; i >= 0; i--) {
    const s = segments[i];
    tips[i] = s.kids.length ? s.kids.reduce((sum, k) => sum + tips[k], 0) : 1;
  }
  const girth = (i) => isqrt(tips[i] * 5200) + 20;
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    const main = s.kids.filter((k) => segments[k].kind !== 'sprout');
    s.w0 = s.kind === 'sprout' ? 78 : girth(i);
    s.w1 = main.length ? main.reduce((m, k) => Math.max(m, girth(k)), 0) + 10 : 26;
    if (s.parent < 0) s.w0 = div(s.w0 * 150, 100);
  }
  // parents come before children: the leader carries on at the same width, a side
  // branch takes at most 70 percent of it, a cutting 65 percent of its stock
  for (const s of segments) {
    if (s.parent >= 0) {
      const p = segments[s.parent];
      if (s.kind === 'scion') {
        s.w0 = Math.min(s.w0, div(p.w0 * 65, 100));
        p.w1 = div(s.w0 * 100, 65);
      } else if (s.wood === p.wood && s.id === p.id * 4 + 1) {
        s.w0 = p.w1;
      } else {
        s.w0 = Math.min(s.w0, div(p.w1 * 70, 100));
      }
    }
    s.w1 = Math.min(s.w1, s.w0);
  }
  for (const u of unions) {
    const stock = segments[u.segment];
    const scion = segments[u.scion];
    Object.assign(u, {
      x: stock.x1, y: stock.y1, ang: scion.ang, width: stock.w1, thin: scion.w0,
      below: Math.min(1200, div(stock.len * 70, 100)), above: 330, // how far the binding runs
    });
  }

  // blossom, buds and leaves on the three youngest generations and on shoots
  const flowers = [];
  const leaves = [];
  const clear = (x, y) => unions.every((u) => {
    const stock = segments[u.segment];
    const [ax, ay] = along(u.above, u.ang);
    const r = u.width + 150;
    return gap([x, y], bez(stock, 1000 - div(u.below * 1000, stock.len)), [u.x + ax, u.y + ay]) > r * r;
  });
  const free = (x, y) => clear(x, y) && !flowers.some((f) => (x - f.x) * (x - f.x) + (y - f.y) * (y - f.y) < SPACING * SPACING);
  for (let i = segments.length - 1; i >= 0; i--) {
    const s = segments[i];
    const w = woods[s.wood];
    const sprout = s.kind === 'sprout';
    const young = sprout || s.wood > 0 || s.step >= age - 3;
    const key = s.id * 16;
    if (!s.kids.length && !s.cut && s.len >= 120 && flowers.length < LIMITS.flowers) {
      // every tip, of shoot or limb, ends in a bud
      const heading = s.ang + turn(s.bend, 1000);
      const [ox, oy] = along(40, heading);
      if (clear(s.x1 + ox, s.y1 + oy)) flowers.push({ x: s.x1 + ox, y: s.y1 + oy, wood: s.wood, kind: 2, size: 0, rot: heading + 90 });
    }
    if (!young || s.len < 120) continue;
    const count = sprout ? 3 : s.step === age - 1 ? (s.kind === 'scion' ? 4 : 3) : pick(w.seed, key, 14, 1, 2);
    for (let k = 1; k <= count && flowers.length < LIMITS.flowers; k++) {
      if (!sprout && pick(w.seed, key + k, 15, 0, 99) < 14) continue;
      let t = div(k * 1000, count + (sprout ? 1 : 0)) - pick(w.seed, key + k, 16, 0, 200);
      t = Math.min(Math.max(t, 80), 1000);
      const [px, py] = bez(s, t);
      const side = (k + s.id) & 1 ? 1 : -1;
      // kind: 0 seen face on, 1 seen from the side, 2 a bud. Side views and buds
      // sit on the bark, square to the wood where they sit, so none floats.
      const bud = !sprout && s.step === age - 1 && pick(w.seed, key + k, 18, 0, 99) < 22;
      const kind = bud ? 2 : pick(w.seed, key + k, 25, 0, 99) < 30 ? 1 : 0;
      const half = div(s.w0 + div((s.w1 - s.w0) * t, 1000), 2);
      const away = s.ang + turn(s.bend, t) + side * 90;
      const size = pick(w.seed, key + k, 19, 0, 2);
      const out = kind === 2 ? BUD_STEM + half - 8 : kind === 1 ? STEM[size] + half - 8 : pick(w.seed, key + k, 17, 20, sprout ? 70 : 110);
      const [ox, oy] = along(out, away);
      const x = px + ox;
      const y = py + oy;
      if (!free(x, y)) continue;
      const rot = kind ? away + 90 + pick(w.seed, key + k, 20, -18, 18) : pick(w.seed, key + k, 20, 0, 71);
      flowers.push({ x, y, wood: s.wood, kind, size, rot });
    }
    if (!s.kids.length) {
      for (let k = 0; k < 2 && leaves.length < LIMITS.leaves; k++) {
        if (pick(w.seed, key + k, 21, 0, 99) < 45) continue;
        const [px, py] = bez(s, pick(w.seed, key + k, 22, 600, 1000));
        if (!clear(px, py)) continue;
        leaves.push({ x: px, y: py, wood: s.wood, rot: s.ang + (k ? 1 : -1) * pick(w.seed, key + k, 23, 28, 75), size: pick(w.seed, key + k, 24, 0, 1) });
      }
    }
  }
  flowers.reverse();
  leaves.reverse();

  const bounds = { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  const see = (x, y, r) => {
    bounds.minX = Math.min(bounds.minX, x - r);
    bounds.maxX = Math.max(bounds.maxX, x + r);
    bounds.minY = Math.min(bounds.minY, y - r);
    bounds.maxY = Math.max(bounds.maxY, y + r);
  };
  for (const s of segments) {
    see(s.x0, s.y0, s.w0);
    see(s.x1, s.y1, s.w1);
  }
  for (const f of flowers) see(f.x, f.y, 200);

  return {
    segments, unions, flowers, leaves, bounds,
    woods: woods.map((w) => ({ blossom: w.blossom, leaf: w.leaf })),
  };
}
