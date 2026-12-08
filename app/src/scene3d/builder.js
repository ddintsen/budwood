// Asks the worker for a tree's meshes (and for the far orchard); builds them here instead if the browser will not run
// the worker.
import { buildTree } from './geometry.js';
import { growthFor } from './growth.js';
import { foundersData } from './founders.js';
import { LOOK } from './look.js';

let worker = null;
let broken = false;
let serial = 0;
const waiting = new Map();

function here({ grown, quality, plan, founders }) {
  if (founders) return foundersData(LOOK, founders.narrow);
  const growth = growthFor(grown, plan);
  const built = buildTree(grown, quality, growth);
  built.total = growth?.total ?? 0;
  return built;
}

function fail() {
  broken = true;
  worker?.terminate();
  worker = null;
  for (const job of waiting.values()) {
    try {
      job.resolve(here(job.request));
    } catch (error) {
      job.reject(error);
    }
  }
  waiting.clear();
}

function start() {
  if (worker || broken) return worker;
  try {
    worker = new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module' });
    worker.onerror = fail;
    worker.onmessage = (e) => {
      const job = waiting.get(e.data.id);
      if (!job) return;
      waiting.delete(e.data.id);
      if (e.data.error) job.reject(new Error(e.data.error));
      else job.resolve(e.data.built);
    };
  } catch {
    broken = true;
  }
  return worker;
}

function ask(request) {
  if (!start()) return Promise.resolve().then(() => here(request));
  const id = (serial += 1);
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject, request });
    worker.postMessage({ id, ...request });
  });
}

/** Returns a promise of buildTree's result, with `total`: the length of its growth motion in ms. */
export const build = (grown, quality, plan = null) => ask({ grown, quality, plan });

const orchards = new Map();

/** A promise of the far orchard (founders.js) for a wide or a narrow frame; asked once for each. */
export function foundersFor(narrow) {
  if (!orchards.has(narrow)) {
    const grown = ask({ founders: { narrow } });
    grown.catch(() => orchards.delete(narrow));
    orchards.set(narrow, grown);
  }
  // each use gets its own copy of the arrays: the meshes keep what they are given
  return orchards.get(narrow).then((data) => ({ ...data, wood: { position: data.wood.position.slice(), normal: data.wood.normal.slice(), index: data.wood.index.slice() } }));
}
