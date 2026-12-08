// One tree picture, drawn by the app's own 3D renderer. Served only by the dev server that scripts/plates.mjs starts;
// the production build does not include it. ?id=<entry of src/plates.js>&cx=&gy=&h=&w= frame the tree in the window.
import { engineFor } from '../src/scene3d/engine.js';
import { artFor } from '../src/scene3d/art.js';
import { PLATES, grownOf } from '../src/plates.js';

const q = new URLSearchParams(location.search);
const id = q.get('id');
const num = (name, other) => Number(q.get(name) ?? other);
const plate = PLATES[id];
const grown = grownOf(id);
const frame = plate.frame ? grownOf(plate.frame) : grown; // a young tree keeps the scale of the grown one

const W = window.innerWidth;
const H = window.innerHeight;
const b = frame.bounds;
const scale = Math.min((H * num('h', 0.8)) / -b.minY, (W * num('w', 0.9)) / (b.maxX - b.minX));
const fit = { scale, x: W * num('cx', 0.5) - ((b.minX + b.maxX) / 2) * scale, groundLine: H * num('gy', 0.9) };

await artFor(num('phone', 0) === 1); // the engine is built with its painted art
const engine = engineFor();
const drawn = new Promise((ready) => engine.attach(document.getElementById('box'), { onReady: ready, onFrame: () => {} }));
engine.layout({ W, H, phone: num('phone', 0) === 1 }, fit, frame);
await engine.show(grown, { key: id });
await drawn;
await new Promise((r) => setTimeout(r, 2200));
engine.wake();
await new Promise((r) => setTimeout(r, 600));

if (plate.mark) {
  const i = grown.segments.findIndex((s) => s.wood === 0 && s.id === plate.mark);
  if (i < 0) throw new Error(`no branch ${plate.mark}`);
  const mids = engine.built.mids;
  const [x, y] = engine.project([mids[i * 3], mids[i * 3 + 1], mids[i * 3 + 2]]);
  const r = Math.max(18, Math.round(grown.segments[i].len * fit.scale * 0.2));
  const ring = (stroke, width) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="none" stroke="${stroke}" stroke-width="${width}"/>`;
  document.getElementById('mark').innerHTML = ring('#0a1b25', 8) + ring('#f4e7c4', 4);
}
document.documentElement.dataset.plate = 'ready';
