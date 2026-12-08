import test from 'node:test';
import assert from 'node:assert/strict';
import { grow } from '../src/rules.js';
import { buildTree, limbs, K } from '../src/scene3d/geometry.js';
import { flowerMesh, budMesh, leafMesh } from '../src/scene3d/flora.js';
import { depths } from '../src/scene3d/depth.js';

function sample(graftAt = null) {
  const base = { seed: 4021, habit: 0, blossom: 0, leaf: 0, age: 6, grafts: [] };
  if (graftAt === null) return grow(base);
  for (let id = 1; id < 120; id++) {
    const g = grow({ ...base, grafts: [{ on: 0, at: id, bound: 3, seed: 90210, habit: 1, blossom: 3, leaf: 1 }] });
    if (g.unions.length) return g;
  }
  throw new Error('no stock found');
}

const finite = (a) => a.every(Number.isFinite);

test('depth keeps the trunk in the picture plane and every limb joined to its parent', () => {
  const g = sample();
  const d = depths(g);
  g.segments.forEach((s, i) => {
    if (s.parent < 0) assert.equal(d.z0[i], 0);
    else assert.ok(Math.abs(d.z0[i]) <= Math.max(600, (g.bounds.maxX - g.bounds.minX) * 0.34) + 1);
  });
  assert.deepEqual([...depths(g).z1], [...d.z1], 'the same tree has the same depth every time');
});

test('limbs join each segment to what carries on from it, and every segment is in exactly one limb', () => {
  const g = sample(1);
  const chains = limbs(g);
  const seen = chains.flat();
  assert.equal(seen.length, g.segments.length);
  assert.equal(new Set(seen).size, g.segments.length);
  assert.ok(chains.length < g.segments.length, 'some segments carry on');
  for (const c of chains) for (const i of c.slice(0, -1)) assert.ok(!g.segments[i].cut, 'a cut stock ends its limb');
});

test('the tree becomes meshes: finite numbers, valid indices, flowers at every blossom of the data', () => {
  const g = sample(1);
  const t = buildTree(g);
  for (const part of [t.wood, t.cord, t.face, flowerMesh(), budMesh(), leafMesh()]) {
    assert.ok(finite([...part.position]) && finite([...part.normal]));
    const n = part.position.length / 3;
    assert.ok(part.index.length % 3 === 0 && part.index.every((i) => i < n));
  }
  const open = g.flowers.filter((f) => f.kind !== 2).length;
  const closed = g.flowers.filter((f) => f.kind === 2).length;
  assert.ok(t.flora.flowers.count >= open * 2 && t.flora.buds.count >= closed, 'every blossom of the data shows');
  assert.equal(t.flora.leaves.count, g.leaves.length * 5, 'five leaves stand for each leaf of the data');
  assert.equal(t.anchors.length, g.unions.length);
  for (const f of [t.flora.flowers, t.flora.buds, t.flora.leaves]) assert.ok(finite([...f.matrix]));
  const tris = t.wood.index.length / 3 + t.cord.index.length / 3 + (t.flora.flowers.count * flowerMesh().index.length) / 3 + (t.flora.leaves.count * leafMesh().index.length) / 3;
  assert.ok(tris < 400000, `a tree stays under 400k triangles (${Math.round(tris)})`);
});

test('the wood faces outward', () => {
  const t = buildTree(sample());
  const { position, normal, centre } = t.wood;
  let out = 0;
  let all = 0;
  for (let q = 0; q < position.length / 3; q += 7) {
    const dx = position[q * 3] - centre[q * 3];
    const dy = position[q * 3 + 1] - centre[q * 3 + 1];
    const dz = position[q * 3 + 2] - centre[q * 3 + 2];
    if (Math.hypot(dx, dy, dz) < 0.02) continue;
    all++;
    if (dx * normal[q * 3] + dy * normal[q * 3 + 1] + dz * normal[q * 3 + 2] > 0) out++;
  }
  assert.ok(out / all > 0.9, `${out} of ${all}`);
});

test('at rest, from the front, the 3D tree is as wide and tall as the picture', () => {
  const g = sample(1);
  const t = buildTree(g);
  const w = (t.box.max[0] - t.box.min[0]) / K;
  const picture = g.bounds.maxX - g.bounds.minX;
  assert.ok(w > picture * 0.85 && w < picture * 1.2, `width ${Math.round(w)} against ${picture}`);
});
