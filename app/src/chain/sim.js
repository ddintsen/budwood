// A JavaScript copy of the Budwood realm (realm/r/orchard): the same checks, limits, messages and
// numbers, and the same JSON from every read (realm/README.md is the contract). The preview runs it in
// the browser and the tests run it as the node. It is not the chain.
import { grow, ageAt, mix, eligible, MAX_GRAFTS, MAX_AGE, GEN_START, LAST_SPAN, BLOSSOMS, LEAVES, HABITS } from '../rules.js';

export const LIMITS = { trees: 2000, perOwner: 6, name: 24, page: 24, spread: 50, records: 12, hands: 12, line: 100 };
/** A cut starts at generation 3; a gift at its giver's generation, held to 4 or 5. */
export const START = { cut: 3, giftMin: 4, giftMax: 5 };
/** The eight wishes a gift can carry, numbered 1 to 8; 0 is no wish. */
export const WISHES = ['', 'a long spring', 'a new start', 'a quiet year', 'good company', 'courage', 'patience', 'good luck', 'a safe road'];

export class RealmPanic extends Error {
  constructor(message) {
    super(message);
    this.name = 'RealmPanic';
  }
}
const stop = (message) => {
  throw new RealmPanic(message);
};

const FOUNDERS = 8;
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export const ageOf = (blocks) => {
  const { age, elongation } = ageAt(blocks);
  return [age, elongation];
};
export const cuttingSeed = (seed, branch) => mix(seed, branch, 77) || 1;

/** The tree's own wood grown for `steps` generations: what the realm's checks look at. */
function ownWood(seed, habit, steps) {
  return grow({ seed, habit, blossom: 0, leaf: 0, age: steps, grafts: [] }).segments;
}
const branchById = (segments, id) => segments.find((s) => s.wood === 0 && s.id === id && s.kind !== 'sprout');

/** Has the tree's own wood a branch (not a shoot) with this id among its first `steps` generations? */
export function hasBranch(seed, habit, id, steps) {
  if (steps < 1 || steps > MAX_AGE || !HABITS[habit]) return false;
  return !!branchById(ownWood(seed, habit, steps), id);
}

/** May a cutting be bound on branch `at` at generation `bound`, when `others` already carry one? */
export function stockOK(seed, habit, at, bound, others) {
  if (bound < 1 || bound >= MAX_AGE || !HABITS[habit]) return false;
  const segments = ownWood(seed, habit, bound);
  const stock = branchById(segments, at);
  if (!stock) return false;
  const taken = others.map((o) => branchById(segments, o)).filter(Boolean).map((s) => s.index);
  return eligible(segments, stock, bound, taken);
}

/** Every branch that takes a cutting at this generation: one pass, same test as stockOK. */
export function stockIds(seed, habit, bound, others) {
  if (bound < 1 || bound >= MAX_AGE || !HABITS[habit]) return [];
  const segments = ownWood(seed, habit, bound);
  const taken = others.map((o) => branchById(segments, o)).filter(Boolean).map((s) => s.index);
  return segments.filter((s) => s.wood === 0 && s.kind !== 'sprout' && eligible(segments, s, bound, taken)).map((s) => s.id);
}

/** Every branch of a donor that has grown enough to give a cutting at this age. */
export function cuttingIds(seed, habit, age) {
  if (age < 2) return [];
  return ownWood(seed, habit, age - 1).filter((s) => s.wood === 0 && s.kind !== 'sprout').map((s) => s.id);
}

async function seedFor(owner, id, height) {
  const bytes = new TextEncoder().encode(`budwood/seed/${owner}/${id}/${height}`);
  const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const s = ((sum[0] << 24) | (sum[1] << 16) | (sum[2] << 8) | sum[3]) >>> 0;
  return s === 0 ? 1 : s;
}

export function cleanName(name) {
  if (typeof name !== 'string' || name.length < 1 || name.length > LIMITS.name) stop(`the name takes 1 to ${LIMITS.name} characters`);
  if (!/^[A-Za-z0-9 '-]+$/.test(name)) stop('the name takes letters, digits, spaces, hyphens and apostrophes');
  if (name[0] === ' ' || name[name.length - 1] === ' ' || name.includes('  ')) stop('the name cannot start or end with a space or hold two in a row');
  return name;
}

/** A Gno address (bech32, "g1" and 38 characters), or one of the preview wallet's two stand-ins. */
export const isAddress = (a) => typeof a === 'string' && (/^g1[02-9ac-hj-np-z]{38}$/.test(a) || /^preview-[a-z0-9-]+$/.test(a));

const live = (t) => t.grafts.filter((g) => !g.pruned);

/** How a tree came into the orchard. */
export const howOf = (t) => (t.founder ? 'founder' : t.parent === 0 ? 'seedling' : t.wish === 0 ? 'cut' : 'gift');

export class Orchard {
  /** `now` is the block the realm is loaded at: the founder trees are planted that many blocks earlier. */
  constructor(now = 0, state = null) {
    this.limit = LIMITS.trees;
    this.trees = [];
    this.offers = [];
    this.steps = {}; // variety (the id of its first tree) -> [{ tree, limb }], the journey, oldest first
    if (state) {
      this.trees = state.trees;
      this.offers = state.offers ?? [];
      this.steps = state.steps ?? {};
      return;
    }
    const head = GEN_START[MAX_AGE - 1] + LAST_SPAN;
    for (let i = 0; i < FOUNDERS; i++) {
      this.add({
        owner: '',
        name: `${cap(BLOSSOMS[i])} founder`,
        seed: (mix((1857 + i * 7919) >>> 0, i + 1, 91) | 1) >>> 0,
        habit: i % 3,
        blossom: i,
        leaf: i % 4,
        plantedAt: now - head,
        born: now,
        founder: true,
        variety: 0,
        depth: 0,
        parent: 0,
        branch: 0,
        giver: '',
        wish: 0,
        offer: 0,
        grafts: [],
      });
    }
  }

  snapshot() {
    return JSON.parse(JSON.stringify({ trees: this.trees, offers: this.offers, steps: this.steps }));
  }

  count() {
    return this.trees.length;
  }

  /** Puts a new tree in the orchard: numbers it and writes its place in its variety's journey. */
  add(t) {
    t.id = this.trees.length + 1;
    if (t.parent === 0) t.variety = t.id;
    this.trees.push(t);
    this.record(t.variety, t.id, -1);
    return t;
  }

  record(variety, tree, limb) {
    (this.steps[variety] ??= []).push({ tree, limb });
  }

  get(id) {
    const t = Number.isInteger(id) ? this.trees[id - 1] : undefined;
    if (!t) stop(`there is no tree ${id}`);
    return t;
  }

  getOffer(id) {
    const o = Number.isInteger(id) ? this.offers[id - 1] : undefined;
    if (!o) stop(`there is no cutting offer ${id}`);
    return o;
  }

  openOffer(id) {
    const o = this.getOffer(id);
    if (o.state === 'accepted') stop('this cutting has already been accepted');
    if (o.state === 'withdrawn') stop('this cutting was withdrawn');
    return o;
  }

  mine(owner, id) {
    const t = this.get(id);
    if (t.founder || t.owner !== owner) stop('this tree is not yours');
    return t;
  }

  /** What is counted for an address (the realm keeps these as counters; here they are read off the record). */
  growerOf(owner) {
    const mine = this.trees.filter((t) => t.owner === owner && owner !== '');
    const g = { owner, trees: mine.length, first: mine[0]?.id ?? 0, seedling: mine.find((t) => t.parent === 0)?.id ?? 0, tableAccepts: 0, accepted: 0 };
    for (const o of this.offers) {
      if (o.state !== 'accepted') continue;
      if (o.to === '' && this.get(o.taken).owner === owner) g.tableAccepts++;
      if (this.get(o.tree).owner === owner) g.accepted++;
    }
    return g;
  }

  room(owner) {
    if (this.trees.length >= this.limit) stop('the orchard is full');
    if (owner && this.trees.filter((t) => t.owner === owner).length >= LIMITS.perOwner) stop(`one address holds at most ${LIMITS.perOwner} trees`);
  }

  /** Stops the call unless `branch` is wood of `t` that has finished a generation; returns t's generation. */
  grownBranch(t, branch, height) {
    const [age] = ageOf(height - t.plantedAt);
    if (age < 2 || !hasBranch(t.seed, t.habit, branch, age - 1)) stop('that branch has not grown yet');
    return age;
  }

  async plant(owner, name, habit, blossom, leaf, height) {
    name = cleanName(name);
    if (![habit, blossom, leaf].every(Number.isInteger) || habit < 0 || habit >= HABITS.length || blossom < 0 || blossom >= BLOSSOMS.length || leaf < 0 || leaf >= LEAVES.length) {
      stop('habit is 0 to 2, blossom 0 to 7 and leaf 0 to 3');
    }
    if (this.growerOf(owner).seedling) stop('this address has raised its seedling; take or accept a cutting instead');
    if (this.trees.some((t) => t.parent === 0 && t.name.toLowerCase() === name.toLowerCase())) stop('a variety already has that name');
    this.room(owner);
    const seed = await seedFor(owner, this.trees.length + 1, height);
    return this.add({
      owner, name, seed, habit, blossom, leaf, plantedAt: height, born: height, founder: false,
      variety: 0, depth: 0, parent: 0, branch: 0, giver: '', wish: 0, offer: 0, grafts: [],
    }).id;
  }

  /** The new tree a branch of `from` grows into, starting at generation `gen`. */
  sprout(owner, from, branch, seed, habit, blossom, leaf, gen, height) {
    return {
      owner, name: from.name, seed, habit, blossom, leaf, plantedAt: height - GEN_START[gen - 1], born: height, founder: false,
      variety: from.variety, depth: from.depth + 1, parent: from.id, branch, giver: '', wish: 0, offer: 0, grafts: [],
    };
  }

  take(owner, donorID, donorBranch, height) {
    const d = this.get(donorID);
    this.grownBranch(d, donorBranch, height);
    this.room(owner);
    return this.add(this.sprout(owner, d, donorBranch, cuttingSeed(d.seed, donorBranch), d.habit, d.blossom, d.leaf, START.cut, height)).id;
  }

  offer(owner, treeID, branch, to, wish, height) {
    const t = this.mine(owner, treeID);
    if (!Number.isInteger(wish) || wish < 1 || wish >= WISHES.length) stop('a cutting left for someone carries one wish, 1 to 8');
    if (to !== '' && !isAddress(to)) stop('that is not an address');
    if (to === owner) stop('you cannot leave a cutting for yourself');
    if (t.offer !== 0) stop('this tree already has a cutting set aside; withdraw it first');
    let gen = this.grownBranch(t, branch, height);
    gen = Math.min(Math.max(gen, START.giftMin), START.giftMax);
    const o = {
      id: this.offers.length + 1, tree: t.id, branch, seed: cuttingSeed(t.seed, branch), habit: t.habit, blossom: t.blossom, leaf: t.leaf,
      gen, to, wish, height, state: 'open', closedAt: 0, taken: 0,
    };
    this.offers.push(o);
    t.offer = o.id;
    return o.id;
  }

  accept(owner, offerID, height) {
    const o = this.openOffer(offerID);
    const from = this.get(o.tree);
    if (from.owner === owner) stop('this is your own cutting');
    if (o.to !== '' && o.to !== owner) stop('this cutting was left for someone else');
    const g = this.growerOf(owner);
    if (o.to === '' && g.tableAccepts >= 1 + g.accepted) stop('take one, leave one: you can accept from the table again once someone accepts a cutting of yours');
    this.room(owner);
    const t = this.sprout(owner, from, o.branch, o.seed, o.habit, o.blossom, o.leaf, o.gen, height);
    t.giver = from.owner;
    t.wish = o.wish;
    this.add(t);
    o.state = 'accepted';
    o.closedAt = height;
    o.taken = t.id;
    from.offer = 0;
    return t.id;
  }

  withdraw(owner, offerID, height) {
    const o = this.openOffer(offerID);
    const t = this.mine(owner, o.tree);
    o.state = 'withdrawn';
    o.closedAt = height;
    t.offer = 0;
  }

  graft(owner, treeID, stock, donorID, donorBranch, height) {
    const t = this.mine(owner, treeID);
    const on = live(t);
    if (on.length >= MAX_GRAFTS) stop(`a tree carries at most ${MAX_GRAFTS} cuttings; prune one first`);
    if (t.grafts.length >= LIMITS.records) stop(`this tree has had its ${LIMITS.records} cuttings; no more can be bound`);
    if (donorID === treeID) stop('a tree cannot give a cutting to itself');
    const d = this.get(donorID);
    const [age] = ageOf(height - t.plantedAt);
    const bound = age - 1;
    if (bound < 2) stop('your tree is too young to graft: wait for its third generation');
    if (!stockOK(t.seed, t.habit, stock, bound, on.map((g) => g.at))) stop('a cutting cannot be bound on that branch now');
    this.grownBranch(d, donorBranch, height);
    t.grafts.push({
      from: donorID, branch: donorBranch, at: stock, bound, seed: cuttingSeed(d.seed, donorBranch),
      habit: d.habit, blossom: d.blossom, leaf: d.leaf, height, pruned: 0,
    });
    this.record(d.variety, t.id, t.grafts.length - 1);
  }

  prune(owner, treeID, height) {
    const t = this.mine(owner, treeID);
    const on = live(t);
    if (on.length === 0) stop('there is no cutting on this tree');
    on[on.length - 1].pruned = height;
  }

  /** One tree as the realm's TreeJSON gives it, read at `height`. */
  treeObj(t, height) {
    const [age, elong] = ageOf(height - t.plantedAt);
    const o = t.offer ? this.getOffer(t.offer) : null;
    return {
      id: t.id, name: t.name, owner: t.owner, founder: t.founder, seed: t.seed, habit: t.habit, blossom: t.blossom, leaf: t.leaf,
      plantedAt: t.plantedAt, born: t.born, height, age, elong,
      how: howOf(t), variety: t.variety, depth: t.depth, parent: t.parent, branch: t.branch, giver: t.giver, wish: t.wish,
      offer: o ? { id: o.id, to: o.to, branch: o.branch, gen: o.gen, wish: o.wish, height: o.height } : null,
      grafts: t.grafts.map((g) => ({
        on: 0, at: g.at, bound: g.bound, seed: g.seed, habit: g.habit, blossom: g.blossom, leaf: g.leaf, from: g.from, branch: g.branch, height: g.height, prunedAt: g.pruned,
      })),
    };
  }

  treeJSON(id, height) {
    return this.treeObj(this.get(id), height);
  }

  /** List(offset, count): newest tree first, at most one page; negative paging reads as zero. */
  list(offset, count, height) {
    offset = Math.max(offset, 0);
    count = Math.min(Math.max(count, 0), LIMITS.page);
    const trees = [];
    for (let i = 0; i < count; i++) {
      const id = this.trees.length - offset - i;
      if (id < 1) break;
      trees.push(this.treeObj(this.trees[id - 1], height));
    }
    return { total: this.trees.length, height, trees };
  }

  /** Spread(donor): the trees that carry a limb cut from it now, in tree order. */
  spread(donor) {
    const d = this.get(donor);
    const trees = [];
    let cutShort = false;
    for (const t of this.trees) {
      const cuttings = live(t).filter((g) => g.from === d.id).length;
      if (!cuttings) continue;
      if (trees.length >= LIMITS.spread) {
        cutShort = true;
        break;
      }
      trees.push({ id: t.id, name: t.name, owner: t.owner, cuttings });
    }
    return { donor: d.id, trees, cutShort };
  }

  /** Hands(tree): the hands the wood came through, newest first, at most 12. */
  hands(treeID) {
    let t = this.get(treeID);
    const list = [t];
    while (t.parent !== 0 && list.length <= LIMITS.hands) {
      t = this.get(t.parent);
      list.push(t);
    }
    const hands = [];
    for (let i = 1; i < list.length; i++) {
      const p = list[i];
      const c = list[i - 1];
      hands.push({ tree: p.id, owner: p.owner, born: p.born, child: c.id, passed: c.born, how: howOf(c), wish: c.wish });
    }
    return { tree: treeID, hands, cutShort: t.parent !== 0 };
  }

  children(parent) {
    return this.trees.filter((t) => t.parent === parent);
  }

  /** Line(tree): every tree grown from it by a cut or a gift, nearest first, at most 100 trees and 12 hands. */
  line(treeID, height) {
    const root = this.get(treeID);
    const queue = [root];
    let more = false;
    for (let i = 0; i < queue.length && !more; i++) {
      for (const c of this.children(queue[i].id)) {
        if (c.depth - root.depth > LIMITS.hands || queue.length > LIMITS.line) {
          more = true;
          break;
        }
        queue.push(c);
      }
    }
    const list = queue.slice(1);
    return {
      tree: root.id,
      height,
      deepest: list.length ? list[list.length - 1].depth - root.depth : 0,
      trees: list.map((t) => ({ id: t.id, parent: t.parent, depth: t.depth - root.depth, owner: t.owner, born: t.born, plantedAt: t.plantedAt, how: howOf(t), wish: t.wish })),
      cutShort: more,
    };
  }

  offerObj(o) {
    const t = this.get(o.tree);
    return {
      id: o.id, tree: t.id, variety: t.variety, name: t.name, owner: t.owner, to: o.to, branch: o.branch, seed: o.seed, habit: o.habit,
      blossom: o.blossom, leaf: o.leaf, gen: o.gen, wish: o.wish, height: o.height, state: o.state, closedAt: o.closedAt, taken: o.taken,
    };
  }

  offerJSON(id) {
    return this.offerObj(this.getOffer(id));
  }

  /** Table(offset, count): the open offers left for a stranger, newest first. */
  table(offset, count, height) {
    offset = Math.max(offset, 0);
    count = Math.min(Math.max(count, 0), LIMITS.page);
    const open = this.offers.filter((o) => o.to === '' && o.state === 'open').reverse();
    return { total: open.length, height, offers: open.slice(offset, offset + count).map((o) => this.offerObj(o)) };
  }

  /** Variety(tree, offset, count): the wood a tree belongs to, with a page of its journey, oldest first. */
  variety(treeID, offset, count, height) {
    offset = Math.max(offset, 0);
    count = Math.min(Math.max(count, 0), LIMITS.page);
    const root = this.get(this.get(treeID).variety);
    const woods = this.trees.filter((t) => t.variety === root.id);
    const keepers = new Set(woods.filter((t) => t.owner).map((t) => t.owner));
    let limbs = 0;
    for (const t of this.trees) for (const g of live(t)) if (this.get(g.from).variety === root.id) limbs++;
    const steps = this.steps[root.id] ?? [];
    const journey = steps.slice(offset, offset + count).map((s) => {
      const t = this.get(s.tree);
      if (s.limb < 0) return { how: howOf(t), tree: t.id, owner: t.owner, from: t.parent, branch: t.branch, giver: t.giver, wish: t.wish, block: t.born, prunedAt: 0 };
      const g = t.grafts[s.limb];
      return { how: 'graft', tree: t.id, owner: t.owner, from: g.from, branch: g.branch, giver: '', wish: 0, block: g.height, prunedAt: g.pruned };
    });
    return {
      variety: root.id, name: root.name, founder: root.founder, breeder: root.owner, height, trees: woods.length, keepers: keepers.size,
      deepest: Math.max(0, ...woods.map((t) => t.depth)), limbs, total: steps.length, journey,
    };
  }

  grower(who) {
    if (!isAddress(who)) stop('that is not an address');
    const g = this.growerOf(who);
    return { owner: who, trees: g.trees, first: g.first, seedling: g.seedling, tableAccepts: g.tableAccepts, accepted: g.accepted, mayTakeFromTable: g.tableAccepts < 1 + g.accepted };
  }

  /** A call as the web app sends it to the realm: function name and string arguments (the MsgCall shape). */
  async call(owner, func, args, height) {
    const n = args.map((a) => Number(a));
    switch (func) {
      case 'Plant':
        return this.plant(owner, args[0], n[1], n[2], n[3], height);
      case 'Take':
        return this.take(owner, n[0], n[1], height);
      case 'Offer':
        return this.offer(owner, n[0], n[1], args[2] ?? '', n[3], height);
      case 'Accept':
        return this.accept(owner, n[0], height);
      case 'Withdraw':
        return void this.withdraw(owner, n[0], height);
      case 'Graft':
        return void this.graft(owner, n[0], n[1], n[2], n[3], height);
      case 'Prune':
        return void this.prune(owner, n[0], height);
      default:
        return stop(`unknown function ${func}`);
    }
  }
}
