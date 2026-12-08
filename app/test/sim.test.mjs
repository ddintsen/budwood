// The JavaScript copy of the realm keeps the realm's rules: same checks, messages, limits and JSON.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Orchard, RealmPanic, stockIds, cuttingIds, ageOf, LIMITS, WISHES, START } from '../src/chain/sim.js';
import { grow } from '../src/rules.js';

const NOW = 100000;
const addr = (c) => `g1${c.repeat(38)}`;
const alice = addr('a');
const bob = addr('d');
const carol = addr('c');

const panics = async (fn, text) => {
  await assert.rejects(async () => fn(), (e) => e instanceof RealmPanic && e.message.includes(text), `expected a panic holding "${text}"`);
};

/** A grown tree of alice's: raised at NOW, read well into its life so every branch has grown. */
async function grownTree(o, owner = alice, name = 'Alice tree') {
  const id = await o.plant(owner, name, 1, 2, 3, NOW);
  return { id, h: NOW + 5000 };
}
const branchOf = (o, id, h, k = 3) => {
  const t = o.get(id);
  return cuttingIds(t.seed, t.habit, ageOf(h - t.plantedAt)[0])[k];
};

test('eight founder trees, grown, owned by nobody, each the first of its wood', () => {
  const o = new Orchard(NOW);
  assert.equal(o.count(), 8);
  for (const t of o.trees) {
    const [age, elong] = ageOf(NOW - t.plantedAt);
    assert.ok(t.founder && t.owner === '' && age === 7 && elong === 1000 && t.blossom === t.id - 1);
    assert.deepEqual([t.variety, t.depth, t.parent, t.born, t.wish], [t.id, 0, 0, NOW, 0]);
    assert.ok(cuttingIds(t.seed, t.habit, age).length > 5, `founder ${t.id} has branches to take cuttings from`);
  }
  assert.equal(o.trees[0].name, 'White founder');
  assert.equal(o.treeJSON(1, NOW).how, 'founder');
});

test('plant, graft, prune: the happy path; a pruned cutting stays on record', async () => {
  const o = new Orchard(NOW);
  const id = await o.plant(alice, 'Alice tree', 1, 2, 3, NOW);
  assert.equal(id, 9);
  assert.equal(o.get(id).owner, alice);
  assert.deepEqual([o.treeJSON(id, NOW).how, o.treeJSON(id, NOW).variety, o.treeJSON(id, NOW).born], ['seedling', 9, NOW]);
  const h = NOW + 500; // generation 5, so a cutting binds at generation 4
  const [age] = ageOf(h - NOW);
  assert.equal(age, 5);
  const stock = stockIds(o.get(id).seed, 1, age - 1, [])[0];
  const donor = o.get(1);
  const branch = cuttingIds(donor.seed, donor.habit, 7)[3];
  o.graft(alice, id, stock, 1, branch, h);
  const t = o.treeJSON(id, h);
  assert.equal(t.grafts.length, 1);
  assert.deepEqual([t.grafts[0].from, t.grafts[0].blossom, t.grafts[0].bound, t.grafts[0].prunedAt], [1, 0, 4, 0]);
  const grown = grow({ ...t, age: t.age, elongation: t.elong });
  assert.equal(grown.unions.length, 1);
  assert.deepEqual(o.spread(1).trees.map((x) => x.id), [id]);
  o.prune(alice, id, h + 10);
  const after = o.treeJSON(id, h + 20);
  assert.equal(after.grafts.length, 1, 'the record keeps it');
  assert.equal(after.grafts[0].prunedAt, h + 10);
  assert.deepEqual(o.spread(1).trees, []);
  // the journey of the founder's wood shows the planting, then the graft, which was pruned
  const j = o.variety(1, 0, 24, h + 20);
  assert.deepEqual(j.journey.map((e) => [e.how, e.tree, e.prunedAt]), [['founder', 1, 0], ['graft', id, h + 10]]);
  assert.equal(j.limbs, 0);
});

test('nobody changes a tree that is not theirs, and founders belong to nobody', async () => {
  const o = new Orchard(NOW);
  const id = await o.plant(alice, 'Alice tree', 0, 0, 0, NOW);
  await panics(() => o.prune(bob, id, NOW), 'this tree is not yours');
  await panics(() => o.graft(bob, id, 5, 1, 5, NOW + 500), 'this tree is not yours');
  await panics(() => o.prune(alice, 1, NOW), 'this tree is not yours');
  await panics(() => o.graft(alice, 3, 5, 1, 5, NOW + 500), 'this tree is not yours');
  await panics(() => o.offer(alice, 1, 5, '', 1, NOW + 500), 'this tree is not yours');
  await panics(() => o.offer(bob, id, 5, '', 1, NOW + 500), 'this tree is not yours');
});

test('a cutting only from wood that has grown, onto wood that takes it', async () => {
  const o = new Orchard(NOW);
  const id = await o.plant(alice, 'Alice tree', 0, 0, 0, NOW);
  await panics(() => o.graft(alice, id, 5, 1, 5, NOW + 2), 'your tree is too young');
  const h = NOW + 500;
  const ok = stockIds(o.get(id).seed, 0, 4, [])[0];
  await panics(() => o.graft(alice, id, 9999, 1, 5, h), 'a cutting cannot be bound on that branch now');
  await panics(() => o.graft(alice, id, ok, 1, 999999, h), 'that branch has not grown yet');
  await panics(() => o.graft(alice, id, ok, id, 5, h), 'a tree cannot give a cutting to itself');
  await panics(() => o.graft(alice, id, ok, 4242, 5, h), 'there is no tree 4242');
  const young = await o.plant(bob, 'Bob tree', 0, 0, 0, h);
  await panics(() => o.graft(alice, id, ok, young, 5, h), 'that branch has not grown yet');
  await panics(() => o.take(bob, young, 5, h), 'that branch has not grown yet');
  await panics(() => o.take(bob, 1, 999999, h), 'that branch has not grown yet');
});

test('a graft never changes afterwards, even if the donor prunes', async () => {
  const o = new Orchard(NOW);
  const a = await o.plant(alice, 'Alice tree', 1, 2, 3, NOW);
  const b = await o.plant(bob, 'Bob tree', 2, 3, 0, NOW);
  const h = NOW + 500;
  const bobStock = stockIds(o.get(b).seed, 2, 4, [])[0];
  o.graft(bob, b, bobStock, 3, cuttingIds(o.get(3).seed, o.get(3).habit, 7)[2], h);
  const aliceStock = stockIds(o.get(a).seed, 1, 4, [])[0];
  o.graft(alice, a, aliceStock, b, cuttingIds(o.get(b).seed, o.get(b).habit, 5)[1], h);
  const before = JSON.stringify(o.treeJSON(a, h));
  o.prune(bob, b, h);
  assert.equal(JSON.stringify(o.treeJSON(a, h)), before);
});

test('hard limits: four cuttings, twelve records, six trees an address, a full orchard, names, traits', async () => {
  const o = new Orchard(NOW);
  await o.plant(alice, 'Tree 0', 0, 0, 0, NOW);
  for (let i = 1; i < LIMITS.perOwner; i++) o.take(alice, 1, cuttingIds(o.get(1).seed, o.get(1).habit, 7)[i], NOW);
  await panics(() => o.take(alice, 1, cuttingIds(o.get(1).seed, o.get(1).habit, 7)[0], NOW), 'one address holds at most 6 trees');
  const o2 = new Orchard(NOW);
  o2.limit = 8;
  await panics(() => o2.plant(bob, 'Late', 0, 0, 0, NOW), 'the orchard is full');
  await panics(() => o2.take(bob, 1, cuttingIds(o2.get(1).seed, o2.get(1).habit, 7)[0], NOW), 'the orchard is full');
  const o3 = new Orchard(NOW);
  await panics(() => o3.plant(bob, '', 0, 0, 0, NOW), 'the name takes 1 to 24 characters');
  await panics(() => o3.plant(bob, 'x'.repeat(25), 0, 0, 0, NOW), 'the name takes 1 to 24 characters');
  await panics(() => o3.plant(bob, 'a<b>', 0, 0, 0, NOW), 'letters, digits, spaces');
  await panics(() => o3.plant(bob, ' lead', 0, 0, 0, NOW), 'cannot start or end with a space');
  await panics(() => o3.plant(bob, 'two  spaces', 0, 0, 0, NOW), 'hold two in a row');
  await panics(() => o3.plant(bob, 'Fine', 3, 0, 0, NOW), 'habit is 0 to 2, blossom 0 to 7 and leaf 0 to 3');
  await panics(() => o3.plant(bob, 'Fine', 0, 8, 0, NOW), 'habit is 0 to 2');
  await panics(() => o3.plant(bob, 'Fine', 0, 0, 4, NOW), 'habit is 0 to 2');
  await panics(() => o3.prune(bob, 1, NOW), 'this tree is not yours');
  const id = await o3.plant(bob, 'Bob tree', 0, 0, 0, NOW);
  await panics(() => o3.prune(bob, id, NOW), 'there is no cutting on this tree');
  await panics(() => o3.plant(bob, 'Second', 0, 0, 0, NOW), 'has raised its seedling');
  await panics(() => o3.plant(carol, 'bob TREE', 0, 0, 0, NOW), 'a variety already has that name');
  await panics(() => o3.plant(carol, 'white founder', 0, 0, 0, NOW), 'a variety already has that name');
});

test('the branches the copy accepts are the branches the drawing rules take a union on', () => {
  for (const seed of [1857, 4021, 90210, 55501, 906]) {
    for (const habit of [0, 1, 2]) {
      for (const bound of [2, 3, 4]) {
        const ids = stockIds(seed, habit, bound, []);
        assert.ok(ids.length > 0, `seed ${seed} habit ${habit} bound ${bound} has a stock`);
        const id = ids[Math.floor(ids.length / 2)];
        const g = { on: 0, at: id, bound, seed: 4021, habit: 0, blossom: 3, leaf: 0 };
        const grown = grow({ seed, habit, blossom: 0, leaf: 0, age: bound + 1, grafts: [g] });
        assert.equal(grown.unions.length, 1, `seed ${seed} habit ${habit} stock ${id} bound ${bound} takes the graft`);
      }
    }
  }
});

test('list and spread read like the realm', async () => {
  const o = new Orchard(NOW);
  const who = (i) => `g1${'q'.repeat(36)}${'qpzrvwxy'[i % 8]}${'qpzrvwxy'[Math.floor(i / 8)]}`;
  for (let i = 0; i < 30; i++) await o.plant(who(i), `Tree ${i}`, i % 3, i % 8, i % 4, NOW + i);
  const page = o.list(0, 100, NOW + 40);
  assert.equal(page.trees.length, LIMITS.page);
  assert.equal(page.total, o.count());
  assert.equal(o.list(-5, -5, NOW).trees.length, 0);
  assert.deepEqual(o.list(o.count(), 5, NOW).trees, []);
});

test('a cut: any grown branch of any tree, founders included; same branch, same tree; generation 3, no wish', async () => {
  const o = new Orchard(NOW);
  const b = cuttingIds(o.get(2).seed, o.get(2).habit, 7)[4];
  const id = o.take(alice, 2, b, NOW);
  const again = o.take(bob, 2, b, NOW);
  const t = o.treeJSON(id, NOW);
  assert.deepEqual([t.how, t.variety, t.depth, t.parent, t.branch, t.giver, t.wish, t.age, t.name], ['cut', 2, 1, 2, b, '', 0, START.cut, 'Blush founder']);
  assert.equal(t.seed, o.get(again).seed);
  assert.equal(t.owner, alice);
  assert.deepEqual([t.habit, t.blossom, t.leaf], [o.get(2).habit, o.get(2).blossom, o.get(2).leaf]);
  assert.equal(t.plantedAt, NOW - 8, 'it starts eight blocks into its growth clock: generation 3');
  assert.equal(t.born, NOW);
  assert.ok(grow({ ...t, age: t.age, elongation: t.elong }).segments.length > 5);
});

test('a gift: offer with a wish, accept, the new tree keeps who left it and the wish', async () => {
  const o = new Orchard(NOW);
  const { id, h } = await grownTree(o);
  const branch = branchOf(o, id, h);
  await panics(() => o.offer(alice, id, branch, '', 0, h), 'carries one wish, 1 to 8');
  await panics(() => o.offer(alice, id, branch, '', 9, h), 'carries one wish, 1 to 8');
  await panics(() => o.offer(alice, id, branch, 'nobody', 1, h), 'that is not an address');
  await panics(() => o.offer(alice, id, branch, alice, 1, h), 'cannot leave a cutting for yourself');
  await panics(() => o.offer(alice, id, 999999, '', 1, h), 'that branch has not grown yet');
  const offer = o.offer(alice, id, branch, '', 8, h);
  assert.equal(offer, 1);
  assert.equal(o.get(id).offer, 1);
  await panics(() => o.offer(alice, id, branch, '', 2, h), 'withdraw it first');
  assert.deepEqual(o.offerJSON(1), {
    id: 1, tree: id, variety: id, name: 'Alice tree', owner: alice, to: '', branch, seed: o.offerJSON(1).seed, habit: 1, blossom: 2, leaf: 3, gen: 5, wish: 8, height: h, state: 'open', closedAt: 0, taken: 0,
  });
  assert.equal(o.treeJSON(id, h).offer.wish, 8);
  assert.equal(o.table(0, 24, h).total, 1);
  await panics(() => o.accept(alice, 1, h + 1), 'this is your own cutting');
  const gift = o.accept(bob, 1, h + 2);
  const t = o.treeJSON(gift, h + 2);
  assert.deepEqual([t.how, t.parent, t.branch, t.giver, t.wish, t.depth, t.variety, t.owner, t.age], ['gift', id, branch, alice, 8, 1, id, bob, 5]);
  assert.equal(t.seed, o.offerJSON(1).seed, 'the tree is what the tag drew');
  assert.deepEqual([o.offerJSON(1).state, o.offerJSON(1).taken, o.offerJSON(1).closedAt], ['accepted', gift, h + 2]);
  assert.equal(o.get(id).offer, 0);
  assert.equal(o.table(0, 24, h).total, 0);
  await panics(() => o.accept(carol, 1, h + 3), 'has already been accepted');
  await panics(() => o.withdraw(alice, 1, h + 3), 'has already been accepted');
  // an accepted cutting cannot be taken back, and nothing the giver does changes the tree grown from it
  const before = JSON.stringify(o.treeJSON(gift, h + 4));
  o.offer(alice, id, branchOf(o, id, h, 5), '', 2, h + 4);
  assert.equal(JSON.stringify(o.treeJSON(gift, h + 4)), before);
});

test('the start of a gift is the giver’s generation, held to 4 or 5', async () => {
  const o = new Orchard(NOW);
  const id = await o.plant(alice, 'Alice tree', 1, 2, 3, NOW);
  const gens = [];
  for (const [blocks, want] of [[10, 4], [30, 4], [200, 5], [3000, 5]]) {
    const h = NOW + blocks;
    const age = ageOf(h - NOW)[0];
    if (age < 2) continue;
    const t = o.get(id);
    if (t.offer) o.withdraw(alice, t.offer, h);
    const k = o.offer(alice, id, cuttingIds(t.seed, t.habit, age)[0], '', 1, h);
    gens.push([o.offerJSON(k).gen, want]);
  }
  for (const [got, want] of gens) assert.equal(got, want);
  assert.ok(gens.length >= 2);
});

test('an offer for one address: only that address accepts, and it need not count against the table', async () => {
  const o = new Orchard(NOW);
  const { id, h } = await grownTree(o);
  const k = o.offer(alice, id, branchOf(o, id, h), bob, 3, h);
  assert.equal(o.table(0, 24, h).total, 0, 'it is not on the table');
  await panics(() => o.accept(carol, k, h), 'left for someone else');
  const t = o.accept(bob, k, h);
  assert.equal(o.growerOf(bob).tableAccepts, 0);
  assert.equal(o.growerOf(alice).accepted, 1);
  assert.equal(o.get(t).giver, alice);
});

test('withdraw: only the giver, only while open; the record stays', async () => {
  const o = new Orchard(NOW);
  const { id, h } = await grownTree(o);
  const k = o.offer(alice, id, branchOf(o, id, h), '', 4, h);
  await panics(() => o.withdraw(bob, k, h), 'this tree is not yours');
  o.withdraw(alice, k, h + 1);
  assert.deepEqual([o.offerJSON(k).state, o.offerJSON(k).closedAt], ['withdrawn', h + 1]);
  assert.equal(o.table(0, 24, h).total, 0);
  await panics(() => o.accept(bob, k, h + 2), 'was withdrawn');
  await panics(() => o.withdraw(alice, k, h + 2), 'was withdrawn');
  await panics(() => o.getOffer(77), 'there is no cutting offer 77');
  o.offer(alice, id, branchOf(o, id, h, 2), '', 5, h + 3); // a new offer is allowed after a withdrawal
});

test('the table keeps itself: take one, leave one', async () => {
  const o = new Orchard(NOW);
  const h = NOW + 5000;
  const a = await o.plant(alice, 'Alice tree', 1, 2, 3, NOW);
  const b = await o.plant(bob, 'Bob tree', 0, 1, 2, NOW);
  const k1 = o.offer(alice, a, branchOf(o, a, h, 1), '', 1, h);
  const k2 = o.offer(bob, b, branchOf(o, b, h, 1), '', 2, h);
  assert.equal(o.grower(carol).mayTakeFromTable, true);
  o.accept(carol, k1, h); // carol's first from the table is free
  assert.equal(o.grower(carol).mayTakeFromTable, false);
  await panics(() => o.accept(carol, k2, h), 'take one, leave one');
  const c = o.get(o.grower(carol).first).id;
  const k3 = o.offer(carol, c, branchOf(o, c, h, 2), '', 6, h);
  assert.equal(o.grower(carol).mayTakeFromTable, false, 'her cutting is not yet accepted by anyone');
  o.accept(alice, k3, h); // alice takes carol's cutting from the table
  assert.deepEqual([o.grower(carol).accepted, o.grower(carol).mayTakeFromTable], [1, true]);
  o.accept(carol, k2, h);
  assert.equal(o.grower(carol).tableAccepts, 2);
  assert.equal(o.grower(carol).trees, 2 + 0);
});

test('hands, line and the journey of a wood', async () => {
  const o = new Orchard(NOW);
  const { id: a, h } = await grownTree(o);
  const k = o.offer(alice, a, branchOf(o, a, h), bob, 2, h);
  const b = o.accept(bob, k, h + 1); // gift, depth 1
  const c = o.take(carol, b, branchOf(o, b, h + 5000, 0), h + 5000); // a cut of the gift, depth 2
  const hands = o.hands(c);
  assert.deepEqual(hands.hands.map((x) => [x.tree, x.child, x.how, x.wish, x.owner]), [[b, c, 'cut', 0, bob], [a, b, 'gift', 2, alice]]);
  assert.equal(hands.cutShort, false);
  assert.deepEqual(o.hands(1).hands, []);
  const line = o.line(a, h + 6000);
  assert.deepEqual(line.trees.map((t) => [t.id, t.depth, t.how, t.wish]), [[b, 1, 'gift', 2], [c, 2, 'cut', 0]]);
  assert.equal(line.deepest, 2);
  assert.equal(line.cutShort, false);
  assert.deepEqual(o.line(c, h).trees, []);
  const v = o.variety(c, 0, 24, h + 6000);
  assert.deepEqual([v.variety, v.name, v.trees, v.keepers, v.deepest, v.total], [a, 'Alice tree', 3, 3, 2, 3]);
  assert.deepEqual(v.journey.map((e) => [e.how, e.tree, e.from, e.wish]), [['seedling', a, 0, 0], ['gift', b, a, 2], ['cut', c, b, 0]]);
  assert.equal(o.variety(c, 1, 1, h).journey.length, 1);
});

test('the line and the hands stop at their caps and say so', async () => {
  const o = new Orchard(NOW);
  o.limit = 400;
  const h = NOW + 5000;
  let id = o.take(alice, 1, cuttingIds(o.get(1).seed, o.get(1).habit, 7)[0], h);
  const first = id;
  for (let i = 0; i < 14; i++) {
    const next = o.take(`g1${'qpzrvwxytsfgdecmnlkj'[i].repeat(38)}`, id, branchOf(o, id, h + 9000, 0), h + 9000);
    id = next;
  }
  const hands = o.hands(id);
  assert.equal(hands.hands.length, LIMITS.hands);
  assert.equal(hands.cutShort, true);
  const line = o.line(first, h + 9000);
  assert.equal(line.trees.length, LIMITS.hands);
  assert.equal(line.cutShort, true);
});

test('a call as the app sends it: names, string arguments, the integer a node answers with', async () => {
  const o = new Orchard(NOW);
  const h = NOW + 5000;
  const t = await o.call(alice, 'Plant', ['Alice tree', '1', '2', '3'], NOW);
  assert.equal(t, 9);
  const k = await o.call(alice, 'Offer', ['9', String(branchOf(o, 9, h)), '', '7'], h);
  assert.equal(k, 1);
  assert.equal(await o.call(bob, 'Accept', ['1'], h + 1), 10);
  assert.equal(await o.call(bob, 'Take', ['1', String(cuttingIds(o.get(1).seed, o.get(1).habit, 7)[2])], h + 2), 11);
  await o.call(alice, 'Withdraw', ['1'], h + 3).catch((e) => assert.match(e.message, /already been accepted/));
  await panics(() => o.call(alice, 'Burn', ['1'], h), 'unknown function Burn');
  assert.equal(WISHES.length, 9);
});

test('a copy kept and read back is the same orchard', async () => {
  const o = new Orchard(NOW);
  const { id, h } = await grownTree(o);
  const k = o.offer(alice, id, branchOf(o, id, h), '', 1, h);
  o.accept(bob, k, h + 1);
  const back = new Orchard(0, o.snapshot());
  assert.deepEqual(back.list(0, 24, h + 9), o.list(0, 24, h + 9));
  assert.deepEqual(back.variety(id, 0, 24, h), o.variety(id, 0, 24, h));
  assert.deepEqual(back.line(id, h), o.line(id, h));
});
