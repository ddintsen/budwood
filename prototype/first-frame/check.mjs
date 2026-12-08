// Checks on the growth rules: node prototype/first-frame/check.mjs [--write]
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { grow, mix, eligible, crosses, gap, bez, along, ageAt, MAX_AGE, MAX_GRAFTS, LIMITS, STEM, BUD_STEM } from './grow.mjs';
import { pictureSVG } from './draw.mjs';
import { SAMPLE } from './sample.mjs';

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`);
  if (!ok) failed++;
};

// one line per drawn thing; the realm prints the same lines and compares the hash
export function canon(g) {
  return [
    ...g.segments.map((s) => `s ${s.wood} ${s.id} ${s.x0} ${s.y0} ${s.cx} ${s.cy} ${s.x1} ${s.y1} ${s.w0} ${s.w1}`),
    ...g.flowers.map((f) => `f ${f.wood} ${f.x} ${f.y} ${f.size} ${f.rot} ${f.kind}`),
    ...g.leaves.map((l) => `l ${l.wood} ${l.x} ${l.y} ${l.size} ${l.rot}`),
    ...g.unions.map((u) => `u ${u.graft} ${u.x} ${u.y} ${u.ang} ${u.width} ${u.thin} ${u.below} ${u.above}`),
  ].join('\n');
}
const hash = (tree) => createHash('sha256').update(canon(grow(tree))).digest('hex');
const key = (s) => `${s.wood}:${s.id}`;
const shape = (s) => `${s.x0},${s.y0},${s.cx},${s.cy},${s.x1},${s.y1}`;
const index = (g) => new Map(g.segments.map((s) => [key(s), s]));

// 1. integer-only source
for (const file of ['grow.mjs', 'draw.mjs']) {
  const code = readFileSync(new URL(file, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '').replace(/`(?:[^`\\]|\\.)*`|'[^'\n]*'/g, "''");
  const floats = code.match(/(?<![\w.#])\d+\.\d+/g) || [];
  const calls = (code.match(/Math\.\w+/g) || []).filter((c) => !['Math.imul', 'Math.trunc', 'Math.min', 'Math.max'].includes(c));
  check(`${file} uses integer arithmetic only`, !floats.length && !calls.length, [...floats, ...calls].join(' '));
}

// 2. the sample: same input, same tree; every number whole
check('same traits, same tree', hash(SAMPLE) === hash(structuredClone(SAMPLE)));
const numbers = [];
const walk = (v) => { if (typeof v === 'number') numbers.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
walk(grow(SAMPLE));
check('every output number is a whole, safe integer', numbers.every(Number.isSafeInteger), `${numbers.length} numbers`);

// 3. many random trees
const trait = (n, salt, lo, hi) => lo + (mix(77, n, salt) % (hi - lo + 1));
const randomTree = (n) => ({ seed: mix(5, n, 1) || 1, habit: trait(n, 2, 0, 2), blossom: trait(n, 3, 0, 7), leaf: trait(n, 4, 0, 3), age: MAX_AGE, grafts: [] });
const max = { segments: 0, flowers: 0, leaves: 0, bytes: 0, abs: 0 };
const least = { plain: 999, grafted: 999 };
let moved = 0;
let stray = 0;
let early = 0;
let scionMoved = 0;
let grafted = 0;
let refused = 0;
const cross = { limb: 0, shoot: 0, graft: 0 };
let wide = 0;
let floating = 0;
let shoulder = 0;
const TREES = Number(process.env.TREES || 600);
// proper crossings between standing wood that does not share a joint
const crossings = (g) => {
  const pieces = g.segments.map((s) => [[s.x0, s.y0], bez(s, 500), [s.x1, s.y1]]);
  for (let i = 0; i < pieces.length; i++) {
    for (let j = i + 1; j < pieces.length; j++) {
      const a = g.segments[i];
      const b = g.segments[j];
      if (a.parent === j || b.parent === i || (a.x0 === b.x0 && a.y0 === b.y0)) continue;
      const p = pieces[i];
      const q = pieces[j];
      if ([0, 1].some((m) => [0, 1].some((n) => crosses(p[m], p[m + 1], q[n], q[n + 1])))) {
        cross[a.wood !== b.wood ? 'graft' : a.kind === 'sprout' || b.kind === 'sprout' ? 'shoot' : 'limb']++;
      }
    }
  }
};
for (let n = 1; n <= TREES; n++) {
  const tree = randomTree(n);
  // wood that has grown never moves or disappears as the tree ages
  let before = null;
  for (let age = 1; age <= MAX_AGE; age++) {
    const now = index(grow({ ...tree, age }));
    if (before) for (const [k, s] of before) if (!now.has(k) || shape(now.get(k)) !== shape(s)) moved++;
    before = now;
  }
  // graft up to four cuttings on eligible wood
  const grafts = [];
  let bound = 2;
  for (let k = 0; k < MAX_GRAFTS; k++) {
    bound = Math.min(5, bound + trait(n, 10 + k, 0, 1));
    const host = grow({ ...tree, age: bound, grafts });
    // stocks already taken, including cuttings bound in this same generation
    const stocks = grafts.map((g) => host.segments.findIndex((s) => s.wood === 0 && s.id === g.at && s.kind !== 'sprout')).filter((i) => i >= 0);
    const open = host.segments.filter((s) => s.wood === 0 && eligible(host.segments, s, bound, stocks));
    if (!open.length) continue;
    const at = open[mix(n, k, 9) % open.length].id;
    grafts.push({ on: 0, at, bound, seed: mix(11, n, k) || 1, habit: trait(n, 20 + k, 0, 2), blossom: trait(n, 30 + k, 0, 7), leaf: trait(n, 40 + k, 0, 3) });
  }
  const plain = grow(tree);
  const full = grow({ ...tree, grafts });
  grafted += full.unions.length;
  refused += grafts.length - full.unions.length;
  // before a graft is bound it changes nothing
  if (grafts.length) {
    const first = Math.min(...grafts.map((g) => g.bound));
    if (hash({ ...tree, grafts, age: first }) !== hash({ ...tree, age: first })) early++;
  }
  // a graft only removes wood above its stock: the tree's own wood never moves or appears
  const was = index(plain);
  const kept = index(full);
  const stocks = new Set(full.unions.map((u) => key(full.segments[u.segment])));
  const above = (s) => {
    for (let p = s; p.parent >= 0; p = plain.segments[p.parent]) if (stocks.has(key(plain.segments[p.parent]))) return true;
    return false;
  };
  for (const s of plain.segments) if (!above(s) && (!kept.has(key(s)) || shape(kept.get(key(s))) !== shape(s))) stray++;
  for (const s of full.segments) if (s.wood === 0 && (!was.has(key(s)) || shape(was.get(key(s))) !== shape(s))) stray++;
  // grafted wood never moves either
  const younger = index(grow({ ...tree, grafts, age: MAX_AGE - 1 }));
  for (const [k, s] of younger) if (s.wood > 0 && (!kept.has(k) || shape(kept.get(k)) !== shape(s))) scionMoved++;
  crossings(plain);
  crossings(full);
  for (const g of [plain, full]) {
    for (const s of g.segments) {
      if (s.parent < 0) continue;
      const p = g.segments[s.parent];
      const leader = s.wood === p.wood && s.id === p.id * 4 + 1;
      if (s.kind !== 'scion' && !leader && s.w0 * 100 > p.w1 * 70) wide++;
    }
    for (const u of g.unions) if (Math.abs(u.thin * 100 - u.width * 65) > 100) shoulder++;
    // side views and buds must reach their own wood: within half its widest plus the calyx
    const along4 = g.segments.map((s) => [[s.x0, s.y0], bez(s, 250), bez(s, 500), bez(s, 750), [s.x1, s.y1]]);
    for (const f of g.flowers) {
      if (!f.kind) continue;
      // the end of its stem, which must lie in the bark (a terminal bud sits 40 along the tip, stem back 56)
      const [sx, sy] = along(f.kind === 2 ? BUD_STEM : STEM[f.size], f.rot + 90);
      const tip = [f.x + sx, f.y + sy];
      const near = g.segments.some((s, at) => {
        if (s.wood !== f.wood) return false;
        const p = along4[at];
        const r = Math.trunc(s.w0 / 2) + 20;
        return [0, 1, 2, 3].some((i) => gap(tip, p[i], p[i + 1]) <= r * r);
      });
      if (!near) floating++;
    }
  }
  least.plain = Math.min(least.plain, plain.segments.length);
  least.grafted = Math.min(least.grafted, full.segments.length);
  max.segments = Math.max(max.segments, full.segments.length, plain.segments.length);
  max.flowers = Math.max(max.flowers, full.flowers.length);
  max.leaves = Math.max(max.leaves, full.leaves.length);
  max.abs = Math.max(max.abs, -full.bounds.minX, full.bounds.maxX, -full.bounds.minY);
  if (n % 10 === 0) max.bytes = Math.max(max.bytes, pictureSVG(full).length);
}
check(`wood never moves or disappears with age (${TREES} trees)`, moved === 0, `${moved} moved`);
check('a graft changes nothing before it is bound', early === 0, `${early} changed`);
check('a graft only removes wood above its stock', stray === 0, `${stray} changed`);
check('grafted wood never moves with age', scionMoved === 0, `${scionMoved} moved`);
check('every graft offered on eligible wood takes', refused === 0 && grafted > TREES, `${grafted} taken, ${refused} refused`);
check('branches do not cross', cross.limb + cross.graft + cross.shoot < TREES / 20, JSON.stringify({ ...cross, treesChecked: TREES * 2 }));
check('a side branch is at most 70 percent of the wood it leaves', wide === 0, `${wide} wider`);
check('a cutting is 65 percent of its stock', shoulder === 0, `${shoulder} off`);
check('every bud and side view sits on its wood', floating === 0, `${floating} floating`);
check('hard limits hold', max.segments <= 431 && LIMITS.segments > 431 && max.flowers <= LIMITS.flowers && max.leaves <= LIMITS.leaves, JSON.stringify({ ...max, least, grafts: grafted }));

// a cutting is never bound on the trunk, and one graft on any limb leaves at least half the tree
{
  let trunk = 0;
  let share = 100;
  for (let n = 1; n <= Math.min(TREES, 100); n++) {
    const tree = randomTree(n);
    const plain = grow(tree).segments.length;
    for (const bound of [2, 4]) {
      const host = grow({ ...tree, age: bound });
      for (const s of host.segments) {
        if (s.wood !== 0 || s.kind === 'sprout') continue;
        const open = eligible(host.segments, s, bound, []);
        if (s.kind === 'bole' && open) trunk++;
        if (!open) continue;
        const one = grow({ ...tree, grafts: [{ on: 0, at: s.id, bound, seed: 4021, habit: 0, blossom: 3, leaf: 0 }] });
        share = Math.min(share, Math.trunc((one.segments.length * 100) / plain));
      }
    }
  }
  check('no cutting is bound on the trunk', trunk === 0, `${trunk} offered`);
  check('one graft on any limb leaves at least half the tree', share >= 50, `least ${share} percent`);
}

// the age schedule: the same table is in realm/p/growth/own_test.gno
{
  const table = [[-5, 1, 0], [0, 1, 0], [1, 1, 333], [2, 1, 666], [3, 2, 0], [4, 2, 200], [7, 2, 800], [8, 3, 0], [23, 3, 937], [24, 4, 0], [99, 4, 986], [100, 5, 0], [699, 5, 998], [700, 6, 0], [3999, 6, 999], [4000, 7, 0], [14000, 7, 500], [23999, 7, 999], [24000, 7, 1000], [5000000, 7, 1000]];
  const bad = table.filter(([b, age, e]) => ageAt(b).age !== age || ageAt(b).elongation !== e);
  let rising = true;
  let last = 0;
  for (let b = 0; b < 30000; b += 7) { const r = ageAt(b); if (r.age < last || r.elongation < 0 || r.elongation > 1000) rising = false; last = r.age; }
  check("the age schedule matches the realm's table", bad.length === 0 && rising, bad.map((r) => r[0]).join(" "));
}

// 4. vectors for the realm
const vectors = [
  SAMPLE,
  { ...SAMPLE, grafts: [] },
  { ...SAMPLE, age: 1 },
  { ...SAMPLE, age: 4, elongation: 500 },
  randomTree(7),
  randomTree(42),
].map((tree) => ({ tree, sha256: hash(tree) }));
const file = new URL('vectors.json', import.meta.url);
if (process.argv.includes('--write')) writeFileSync(file, `${JSON.stringify(vectors, null, 1)}\n`);
let stored = [];
try { stored = JSON.parse(readFileSync(file, 'utf8')); } catch {}
check('test vectors match', JSON.stringify(stored) === JSON.stringify(vectors), `${stored.length} stored`);

console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
