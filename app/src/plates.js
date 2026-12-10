// The tree pictures on the pages: which tree each one shows. scripts/plates.mjs renders every entry with the app's own
// 3D renderer into assets/plates; where the browser cannot draw 3D, the page draws the same tree flat from this list.
// Every tree is computed by the shared rules from a real seed: a founder's, or the sample's.
import { Orchard, cuttingSeed } from './chain/sim.js';
import { grow, BLOSSOMS, HABITS, MAX_AGE } from './rules.js';
import { SAMPLE } from './trees.js';

const realm = new Orchard(0);
const founder = (id, over = {}) => {
  const t = realm.get(id);
  return { seed: t.seed, habit: t.habit, blossom: t.blossom, leaf: t.leaf, age: MAX_AGE, grafts: [], ...over };
};

/** The example graft: branch 25 of the Crimson founder bound on branch 6 of the sample tree's wood in generation 3. */
export const EXAMPLE = { donor: 4, branch: 25, at: 6, bound: 3 };
const donor = realm.get(EXAMPLE.donor);
const grafted = {
  seed: SAMPLE.seed, habit: SAMPLE.habit, blossom: SAMPLE.blossom, leaf: SAMPLE.leaf, age: MAX_AGE,
  grafts: [{ on: 0, at: EXAMPLE.at, bound: EXAMPLE.bound, seed: cuttingSeed(donor.seed, EXAMPLE.branch), habit: donor.habit, blossom: donor.blossom, leaf: donor.leaf }],
};

const hero = (tree, caption, more = {}) => ({ size: 'hero', tree, caption, ...more });
// under a headline of two words the tree stands in the opening between them
const between = { place: { wide: { cx: 0.43, h: 0.72 } } };
const tile = (tree, caption, more = {}) => ({ size: 'tile', tree, caption, ...more });

export const PLATES = {
  about: hero(grafted, 'In the picture, an example: sample tree 1857 with a branch of the Crimson founder bound onto it.'),
  how: hero(founder(2), 'In the picture: the Blush founder, tree 2.'),
  journeys: hero(founder(7), 'In the picture: the Violet founder, tree 7.'),
  orchard: hero(founder(5), 'In the picture: the Apricot founder, tree 5.', between),
  garden: hero(founder(3, { age: 4 }), 'In the picture: the Rose founder, tree 3, drawn at generation 4.', between),
  proof: hero(founder(8), 'In the picture: the Coral founder, tree 8.'),
  questions: hero(founder(1), 'In the picture: the White founder, tree 1.'),
  'gen-3': tile(founder(6, { age: 3 }), 'Butter founder, tree 6, at generation 3', { frame: 'gen-7' }),
  'gen-5': tile(founder(6, { age: 5 }), 'The same tree at generation 5', { frame: 'gen-7' }),
  'gen-7': tile(founder(6), 'The same tree at generation 7'),
  donor: tile(founder(EXAMPLE.donor), `The donor: Crimson founder, tree 4. The ring marks branch ${EXAMPLE.branch}.`, { mark: EXAMPLE.branch }),
  grafted: tile(grafted, 'An example: sample tree 1857 with that branch bound in generation 3. It is not a tree in the orchard.'),
  young: tile(founder(2, { age: 4 }), 'The Blush founder, tree 2, drawn at generation 4.'),
  ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`founder-${i + 1}`, tile(founder(i + 1), `${realm.get(i + 1).name}, tree ${i + 1}`)])),
};

const grownCache = new Map();
export function grownOf(id) {
  let g = grownCache.get(id);
  if (!g) grownCache.set(id, (g = grow(PLATES[id].tree)));
  return g;
}

/** What the picture shows, for someone who cannot see it. */
export function altOf(id) {
  const t = PLATES[id].tree;
  const limb = t.grafts.length ? `, with a grafted limb in ${BLOSSOMS[t.grafts[0].blossom]} blossom` : '';
  return `${HABITS[t.habit].name === 'upright' ? 'An' : 'A'} ${HABITS[t.habit].name} tree in ${BLOSSOMS[t.blossom]} blossom${limb}`;
}
