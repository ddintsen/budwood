// Grows the tree's meshes off the page's thread, so a new block never stalls the picture; and the far orchard, so the
// first screen is not held while eight trees are grown.
import { buildTree } from './geometry.js';
import { growthFor } from './growth.js';
import { foundersData } from './founders.js';
import { LOOK } from './look.js';

function buffers(value, out = new Set()) {
  if (ArrayBuffer.isView(value)) out.add(value.buffer);
  else if (value && typeof value === 'object') for (const v of Object.values(value)) buffers(v, out);
  return out;
}

self.onmessage = (e) => {
  const { id, grown, quality, plan, founders } = e.data;
  try {
    let built;
    if (founders) built = foundersData(LOOK, founders.narrow);
    else {
      const growth = growthFor(grown, plan);
      built = buildTree(grown, quality, growth);
      built.total = growth?.total ?? 0;
    }
    self.postMessage({ id, built }, [...buffers(built)]);
  } catch (error) {
    self.postMessage({ id, error: String(error?.stack || error) });
  }
};
