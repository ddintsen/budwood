// Which random trees are the heaviest? node tools/find-worst.mjs [count]
// Uses the same random trees and graft choices as check.mjs and make-gno-vectors.mjs.
import { grow, mix, eligible, MAX_AGE, MAX_GRAFTS } from '../prototype/first-frame/grow.mjs';
import { pictureSVG } from '../prototype/first-frame/draw.mjs';
const N = Number(process.argv[2] || 600);
const trait = (n, salt, lo, hi) => lo + (mix(77, n, salt) % (hi - lo + 1));
const randomTree = (n) => ({ seed: mix(5, n, 1) || 1, habit: trait(n, 2, 0, 2), blossom: trait(n, 3, 0, 7), leaf: trait(n, 4, 0, 3), age: MAX_AGE, grafts: [] });
function grafted(tree, n) {
  const grafts = [];
  let bound = 2;
  for (let k = 0; k < MAX_GRAFTS; k++) {
    bound = Math.min(5, bound + trait(n, 10 + k, 0, 1));
    const host = grow({ ...tree, age: bound, grafts });
    const stocks = grafts.map((g) => host.segments.findIndex((s) => s.wood === 0 && s.id === g.at && s.kind !== 'sprout')).filter((i) => i >= 0);
    const open = host.segments.filter((s) => s.wood === 0 && eligible(host.segments, s, bound, stocks));
    if (!open.length) continue;
    const at = open[mix(n, k, 9) % open.length].id;
    grafts.push({ on: 0, at, bound, seed: mix(11, n, k) || 1, habit: trait(n, 20 + k, 0, 2), blossom: trait(n, 30 + k, 0, 7), leaf: trait(n, 40 + k, 0, 3) });
  }
  return grafts;
}
const rows = [];
for (let n = 1; n <= N; n++) {
  const base = randomTree(n);
  for (const g of [false, true]) {
    const tree = { ...base, grafts: g ? grafted(base, n) : [] };
    const r = grow(tree);
    rows.push({ n, grafted: g, grafts: tree.grafts.length, seg: r.segments.length, fl: r.flowers.length, lv: r.leaves.length, svg: pictureSVG(r).length });
  }
}
const top = (key) => [...rows].sort((a, b) => b[key] - a[key]).slice(0, 3).map((r) => JSON.stringify(r)).join('\n  ');
console.log(`${rows.length} trees`);
console.log('most segments:\n ', top('seg'));
console.log('most flowers:\n ', top('fl'));
console.log('longest picture:\n ', top('svg'));
const avg = (k) => Math.round(rows.reduce((s, r) => s + r[k], 0) / rows.length);
console.log('mean seg', avg('seg'), 'mean svg', avg('svg'));
