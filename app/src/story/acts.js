// The acts the orchard's record holds, and the orchard as that record shows it at an earlier block. An act is a
// planting (a seedling), a cut (a tree grown from a branch), a gift (a tree grown from a cutting someone left) or a
// graft (a cutting bound on a tree). The founders were nobody's act. Nothing here is invented: no act without a tree or a
// cutting behind it. A tree is in the orchard from the block it was `born`, whatever generation it starts at.

const recordOf = (t) => t.record ?? t.grafts;

/** Newest first: { kind: 'plant' | 'cut' | 'gift' | 'graft', block, tree, name, owner, from?, fromName?, giver?, wish? }. */
export function actsOf(trees) {
  const names = new Map(trees.map((t) => [t.id, t.name]));
  const acts = [];
  for (const t of trees) {
    if (t.founder) continue;
    const kind = t.how === 'cut' ? 'cut' : t.how === 'gift' ? 'gift' : 'plant';
    const parent = t.parent ? { from: t.parent, fromName: names.get(t.parent) ?? `tree ${t.parent}` } : {};
    acts.push({ kind, block: t.born ?? t.plantedAt, tree: t.id, name: t.name, owner: t.owner, giver: t.giver, wish: t.wish, ...parent });
    for (const g of recordOf(t)) acts.push({ kind: 'graft', block: g.height, tree: t.id, name: t.name, owner: t.owner, from: g.from, fromName: names.get(g.from) ?? `tree ${g.from}` });
  }
  return acts.sort((a, b) => b.block - a.block || b.tree - a.tree || (a.kind === 'graft' ? -1 : 1));
}

/** The trees born by block `at`, each with the cuttings that were on it then, to be grown to their age at that block. */
export function orchardAt(trees, at) {
  const onThen = (g) => g.height <= at && (!g.prunedAt || g.prunedAt > at);
  return trees.filter((t) => t.founder || (t.born ?? t.plantedAt) <= at).map((t) => ({ ...t, height: at, grafts: recordOf(t).filter(onThen) }));
}

/** The blocks a rewind can go between: just before the first act, up to now. Null where there is no act. */
export function rewindRange(acts, now) {
  if (!acts.length) return null;
  const first = Math.min(...acts.map((a) => a.block));
  return { min: Math.max(0, first - 1), max: Math.max(now, first) };
}

/** Every tree of the orchard, read page by page. */
export async function readOrchard(chain, size = 24, most = 40) {
  const first = await chain.list(0, size);
  const trees = [...first.trees];
  for (let page = 1; page < most && page * size < first.total; page++) trees.push(...(await chain.list(page * size, size)).trees);
  return { trees, height: first.height };
}
