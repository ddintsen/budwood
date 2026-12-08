// The tree that rises in the story: a sample, grown from the cutting of the sample tree's crimson limb by the realm's
// own rule for a cutting's seed (mix(4021, branch 21, 77)). It is read from no chain and stands in no record.
import { mix } from '../rules.js';

export const SHOOT_TREE = { seed: mix(4021, 21, 77) || 1, habit: 0, blossom: 3, leaf: 0 };
