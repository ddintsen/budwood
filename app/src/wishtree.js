// The wish tree of the home page: the sample tree's own wood carrying as many cuttings as the realm lets one tree hold
// (four, MAX_GRAFTS), each from another founder and each bound where the rules allow it. It is computed by the same
// growth rules as every tree; like the sample it is an example, not a tree in the orchard.
import { Orchard, cuttingSeed } from './chain/sim.js';
import { grow, MAX_AGE } from './rules.js';
import { SAMPLE } from './trees.js';

/** [founder, the branch cut from it, the branch of the stock it is bound on, the generation it was bound in] */
const CUTTINGS = [
  [7, 25, 22, 3],
  [5, 25, 86, 4],
  [8, 25, 341, 5],
];

let made = null;
export function wishTree() {
  if (made) return made;
  const realm = new Orchard(0);
  const cut = ([id, branch, at, bound]) => {
    const donor = realm.get(id);
    return { on: 0, at, bound, seed: cuttingSeed(donor.seed, branch), habit: donor.habit, blossom: donor.blossom, leaf: donor.leaf };
  };
  made = grow({ seed: SAMPLE.seed, habit: SAMPLE.habit, blossom: SAMPLE.blossom, leaf: SAMPLE.leaf, age: MAX_AGE, elongation: 1000, grafts: [SAMPLE.grafts[0], ...CUTTINGS.map(cut)] });
  return made;
}
