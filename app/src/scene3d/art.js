// The painted surfaces of the blue hour: cloud bands, hills, bark and its relief, one petal, the meadow floor. Made
// with an image generator and prepared by scripts/art.mjs (see docs/design/assets/r7/SOURCES.md), and the light of
// that sky, baked by scripts/bake-probe.mjs. They are asked for as soon as the page starts and decoded off the page's
// thread, so the scene is built with them from its first step. Whatever fails to arrive is left to the code that can
// make its own, so the scene never waits on a picture to exist.
import { ClampToEdgeWrapping, ImageBitmapLoader, LinearFilter, LinearMipmapLinearFilter, MirroredRepeatWrapping, NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader } from 'three';
import { probeFrom } from './probe.js';
import probeUrl from '../assets/r7/probe.bin?url';

const FILES = import.meta.glob('../assets/r7/*.webp', { eager: true, query: '?url', import: 'default' });
const urlOf = (name) => FILES[`../assets/r7/${name}.webp`];

const setup = (wrapS, wrapT, colorSpace) => (t) => {
  t.wrapS = wrapS;
  t.wrapT = wrapT;
  t.colorSpace = colorSpace;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
};

const KINDS = {
  clouds: setup(MirroredRepeatWrapping, ClampToEdgeWrapping, NoColorSpace),
  hills: setup(MirroredRepeatWrapping, ClampToEdgeWrapping, NoColorSpace),
  'hills-near': setup(MirroredRepeatWrapping, ClampToEdgeWrapping, NoColorSpace),
  bark: setup(RepeatWrapping, RepeatWrapping, SRGBColorSpace),
  'bark-normal': setup(RepeatWrapping, RepeatWrapping, NoColorSpace),
  petal: setup(ClampToEdgeWrapping, ClampToEdgeWrapping, NoColorSpace),
  ground: setup(RepeatWrapping, RepeatWrapping, NoColorSpace),
};

// Safari does not honour the options of createImageBitmap reliably: it keeps the ordinary image path.
const safari = typeof navigator !== 'undefined' && /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

function loader() {
  if (typeof createImageBitmap !== 'function' || safari) return (url) => new TextureLoader().loadAsync(url);
  const bitmaps = new ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  return async (url) => {
    const t = new Texture(await bitmaps.loadAsync(url));
    t.flipY = false; // the bitmap was turned as it was decoded
    return t;
  };
}

/** Loads what there is (a phone takes the small copies). Resolves, never rejects. */
async function load(phone) {
  const picture = loader();
  const light = fetch(probeUrl)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
    .then(probeFrom)
    .catch((error) => (console.warn('the sky light did not arrive', error), null));
  const entries = await Promise.all(
    Object.entries(KINDS).map(async ([name, apply]) => {
      const url = (phone && urlOf(`${name}-small`)) || urlOf(name);
      if (!url) return [name, null];
      try {
        // asked once more if it does not come: now and then a first request is lost on the way
        const texture = await picture(url).catch(() => new Promise((ok) => setTimeout(ok, 400)).then(() => picture(url)));
        return [name, apply(texture)];
      } catch (error) {
        console.warn(`painted texture ${name} did not arrive`, error);
        return [name, null];
      }
    }),
  );
  const art = Object.fromEntries(entries);
  return { clouds: art.clouds, hills: art.hills, hillsNear: art['hills-near'], bark: art.bark, barkNormal: art['bark-normal'], petal: art.petal, ground: art.ground, probe: await light };
}

let asked = null;
let arrived = null;

/** The art of this page, asked for once. */
export function artFor(phone) {
  asked ??= load(phone).then((art) => (arrived = art));
  return asked;
}

/** What has arrived so far (nothing, if the engine is asked for before the art). */
export const artNow = () => arrived ?? {};
