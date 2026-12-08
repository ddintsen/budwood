// The story page claims nothing the record does not hold: its acts, its rewind and its pictures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Orchard, stockIds, cuttingIds, ageOf } from '../src/chain/sim.js';
import { actsOf, orchardAt, readOrchard, rewindRange } from '../src/story/acts.js';

const NOW = 100000;
const alice = 'g1alice';

/** An orchard where one tree was planted and one cutting bound on it. */
async function orchard() {
  const o = new Orchard(NOW);
  const id = await o.plant(alice, 'Alice tree', 1, 2, 3, NOW);
  const grafted = NOW + 500;
  const [age] = ageOf(grafted - NOW);
  const donor = o.get(1);
  o.graft(alice, id, stockIds(o.get(id).seed, 1, age - 1, [])[0], 1, cuttingIds(donor.seed, donor.habit, 7)[3], grafted);
  const height = grafted + 40;
  return { id, grafted, height, trees: o.trees.map((t) => o.treeJSON(t.id, height)) };
}

test('founders were nobody’s act: a fresh preview has none', () => {
  const o = new Orchard(NOW);
  const trees = o.trees.map((t) => o.treeJSON(t.id, NOW));
  assert.deepEqual(actsOf(trees), []);
  assert.equal(rewindRange([], NOW), null);
});

test('a planting and a graft are two acts, newest first, each with its block', async () => {
  const { id, grafted, height, trees } = await orchard();
  const acts = actsOf(trees);
  assert.deepEqual(acts.map((a) => [a.kind, a.block, a.tree]), [['graft', grafted, id], ['plant', NOW, id]]);
  assert.deepEqual([acts[0].from, acts[0].fromName], [1, 'White founder']);
  assert.deepEqual(rewindRange(acts, height), { min: NOW - 1, max: height });
});

test('the rewound orchard holds only what had happened by then', async () => {
  const { id, grafted, trees } = await orchard();
  const before = orchardAt(trees, NOW - 1);
  assert.equal(before.length, 8);
  assert.deepEqual(actsOf(before), []);
  const between = orchardAt(trees, grafted - 1).find((t) => t.id === id);
  assert.equal(between.grafts.length, 0);
  assert.equal(between.height, grafted - 1);
  assert.equal(orchardAt(trees, grafted).find((t) => t.id === id).grafts.length, 1);
});

test('the record is read page by page to its end', async () => {
  const all = Array.from({ length: 30 }, (_, i) => ({ id: i + 1 }));
  const chain = { list: async (from, size) => ({ trees: all.slice(from, from + size), total: all.length, height: 7 }) };
  const { trees, height } = await readOrchard(chain, 12);
  assert.deepEqual([trees.length, trees.at(-1).id, height], [30, 30, 7]);
});

test('every pose of the keeper has its paint and its form, and every screen its still', () => {
  const at = (path) => fileURLToPath(new URL(`../src/assets/${path}`, import.meta.url));
  const { poses, upright, deepest } = JSON.parse(readFileSync(at('keeper/poses.json'), 'utf8'));
  assert.ok(upright > 0 && deepest > 0);
  assert.deepEqual(Object.keys(poses), ['read', 'cut', 'carry', 'tie', 'lift']);
  for (const [name, p] of Object.entries(poses)) {
    assert.ok(existsSync(at(`keeper/${name}.webp`)) && existsSync(at(`keeper/${name}-form.webp`)), name);
    assert.ok(p.foot[0] > 0 && p.foot[0] < p.w && p.foot[1] <= p.h, `${name} stands inside its picture`);
  }
  for (const kind of ['wide', 'narrow']) {
    for (const shot of ['0', '1', '2-1', '2-2', '2-3', '2-4', '2-5', '2-6', '2-7', '3', '4', '5']) assert.ok(existsSync(at(`stills/${kind}-${shot}.webp`)), `${kind}-${shot}`);
  }
});

test('a cut and a gift are acts too, each saying where the wood came from', async () => {
  const addr = (c) => `g1${c.repeat(38)}`;
  const [A, B, C] = [addr('a'), addr('d'), addr('e')];
  const o = new Orchard(NOW);
  const tree = await o.plant(A, 'Alpha', 1, 2, 3, NOW);
  const at = NOW + 4000;
  const [age] = ageOf(at - NOW);
  const branch = cuttingIds(o.get(tree).seed, 1, age - 1)[0];
  const cut = o.take(B, tree, branch, at);
  const offer = o.offer(A, tree, branch, '', 3, at + 5);
  const gift = o.accept(C, offer, at + 10);
  const trees = o.trees.map((t) => o.treeJSON(t.id, at + 20));
  const acts = actsOf(trees);
  assert.deepEqual(acts.map((a) => a.kind), ['gift', 'cut', 'plant']);
  assert.equal(acts[0].tree, gift);
  assert.equal(acts[0].from, tree);
  assert.equal(acts[0].giver, A);
  assert.equal(acts[0].wish, 3);
  assert.equal(acts[1].tree, cut);
  assert.equal(acts[1].from, tree);
  assert.equal(acts[2].block, NOW);
  // rewound to before the cut, only the planting is there
  assert.deepEqual(orchardAt(trees, at - 1).filter((t) => !t.founder).map((t) => t.id), [tree]);
});
