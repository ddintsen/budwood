// Asks for the 3D scene's code, its painted art and the far orchard as soon as the page knows it can draw them, so
// all are on the way while the first screen is laid out. Resolves to the scene's component once the art is here too
// (or after WAIT, when a slow line would otherwise hold the whole scene for one picture; the code then draws its own
// textures).
import { phoneNow, smallDevice } from '../scene/measure.js';

const WAIT = 15000;

let code = null;

export function preload3D() {
  if (code) return code;
  import('./builder.js').then((b) => b.foundersFor(window.innerHeight > window.innerWidth || phoneNow())).catch(() => {});
  code = Promise.all([
    import('./Scene3D.jsx'),
    import('./art.js').then((a) => Promise.race([a.artFor(smallDevice()), new Promise((done) => setTimeout(done, WAIT))])),
  ]).then(
    ([m]) => m.default,
    (error) => {
      code = null; // a lost connection: the next screen asks again
      throw error;
    },
  );
  return code;
}
