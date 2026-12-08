// The light of the sky, ready filtered. three.js would make it in the browser from the sky shader, which costs over a
// second of blocked page on Windows (four large programs compiled on the main thread). It is the same sky every time,
// so scripts/bake-probe.mjs makes it once and this reads it back: a cube of 64 px faces with one level per roughness.
// File: float32 scale, uint32 size, then for each level (size, size/2 ... 1) the six faces as sRGB bytes RGBA.
import { CubeTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, SRGBColorSpace, UnsignedByteType } from 'three';

/** Returns { texture (for scene.environment), scale (multiply scene.environmentIntensity by it) }. */
export function probeFrom(buffer) {
  const view = new DataView(buffer);
  const scale = view.getFloat32(0, true);
  const size = view.getUint32(4, true);
  let at = 8;
  const face = (n) => {
    const rgba = new Uint8Array(buffer, at, n * n * 4);
    at += n * n * 4;
    return new DataTexture(rgba, n, n, RGBAFormat, UnsignedByteType);
  };
  const levels = [];
  for (let n = size; n >= 1; n >>= 1) levels.push({ width: n, height: n, image: [0, 1, 2, 3, 4, 5].map(() => face(n)) });
  const texture = new CubeTexture(levels[0].image);
  texture.mipmaps = levels.slice(1);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = false;
  texture.isPMREMTexture = true; // three samples it by roughness as it is
  texture.needsUpdate = true;
  return { texture, scale };
}
