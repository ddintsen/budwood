// Reads that several pages share.
import { chain } from '../boot.js';
import { LIMITS } from '../chain/sim.js';
import { isMine } from '../trees.js';

/** Every tree of one address, newest first: pages of the orchard until all it may own are found or it ends. */
export async function treesOf(address) {
  const mine = [];
  if (!address) return mine;
  for (let offset = 0; ; offset += LIMITS.page) {
    const page = await chain.list(offset, LIMITS.page);
    mine.push(...page.trees.filter((t) => isMine(t, address)));
    if (offset + LIMITS.page >= page.total || mine.length >= LIMITS.perOwner) return mine;
  }
}

/** Names of the trees a list of ids points at. */
export async function namesOf(ids) {
  const names = {};
  await Promise.all([...new Set(ids)].map((id) => chain.tree(id).then((t) => (names[id] = t.name), () => (names[id] = `tree ${id}`))));
  return names;
}
