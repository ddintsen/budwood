// A tree from the realm as the screens use it: grown at the height it is read, and put into words.
import { ageAt, grow, BLOSSOMS, HABITS, LEAVES, MAX_AGE, GEN_START, LAST_SPAN } from './rules.js';
import { CONFIG } from './config.js';

const cache = new Map();

/** The tree grown at `height`: the same rules and the same integers the realm draws with. */
export function growTree(t, height) {
  const { age, elongation } = ageAt(height - t.plantedAt);
  const key = JSON.stringify([t.seed, t.habit, t.blossom, t.leaf, age, elongation, t.grafts.map((g) => [g.at, g.bound, g.seed, g.habit, g.blossom, g.leaf])]);
  let grown = cache.get(key);
  if (!grown) {
    grown = grow({ seed: t.seed, habit: t.habit, blossom: t.blossom, leaf: t.leaf, age, elongation, grafts: t.grafts });
    cache.set(key, grown);
    if (cache.size > 48) cache.delete(cache.keys().next().value);
  }
  return { grown, age, elongation };
}

export const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const blossomName = (i) => BLOSSOMS[i] ?? 'white';
export const leafName = (i) => LEAVES[i] ?? 'green';
export const habitName = (i) => HABITS[i]?.name ?? 'upright';
export const shortAddress = (a) => (a.length > 16 ? `${a.slice(0, 7)}…${a.slice(-4)}` : a);
export const number = (n) => n.toLocaleString('en');

export const describe = (t) => `${cap(habitName(t.habit))} habit, ${blossomName(t.blossom)} blossom, ${leafName(t.leaf)} leaf`;

/** Blocks until the tree reaches the next generation (0 when it is fully grown). */
export function blocksToNext(t, height) {
  const blocks = Math.max(0, height - t.plantedAt);
  const { age } = ageAt(blocks);
  if (age >= MAX_AGE) return Math.max(0, GEN_START[MAX_AGE - 1] + LAST_SPAN - blocks);
  return GEN_START[age] - blocks;
}

export const wait = (blocks) => {
  const s = Math.round(blocks * CONFIG.blockSeconds);
  if (s < 90) return `about ${Math.max(s, 4)} seconds`;
  if (s < 5400) return `about ${Math.round(s / 60)} minutes`;
  if (s < 172800) return `about ${Math.round(s / 3600)} hours`;
  return `about ${Math.round(s / 86400)} days`;
};

export const nameOf = (t) => t.name;
export const isMine = (t, address) => !!address && !t.founder && t.owner === address;

/** The sample tree of the home page: traits chosen for the first frame, not read from any chain. */
export const SAMPLE = {
  seed: 1857,
  habit: 1,
  blossom: 0,
  leaf: 1,
  plantedAt: -100000,
  grafts: [{ on: 0, at: 6, bound: 3, seed: 4021, habit: 0, blossom: 3, leaf: 0 }],
};
/** The sample fully grown, as the pages that are not about one tree show it in the orchard, and what is said of it. */
export const SAMPLE_GROWN = growTree(SAMPLE, 0).grown;
export const SAMPLE_LABEL = 'Sample tree: white blossom on dark wood, with one grafted limb in crimson blossom, bound with raffia. It stands in the orchard, a lit lantern at its foot.';
