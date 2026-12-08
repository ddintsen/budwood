// The meadow's noise, drawn once into a tiling texture. Computed in the shader it made the two ground programs take
// almost four seconds to compile on Windows (the compiler unrolls the loop at every one of ten calls); read from a
// texture it costs nothing, and a far field no longer shimmers because the texture has its smaller copies.
// Red: four octaves of value noise (the same weights as before). Green: one octave. It repeats every PERIOD units.
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, UnsignedByteType } from 'three';
import { unit } from './depth.js';

const PERIOD = 16;
const SIZE = 256;

function lattice(cells, seed) {
  const grid = new Float32Array(cells * cells);
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) grid[j * cells + i] = unit(i, j, seed);
  return grid;
}

/** One octave sampled over the whole tile, added into `out` with weight `a`. */
function octave(out, cells, seed, a) {
  const grid = lattice(cells, seed);
  const at = new Array(SIZE);
  for (let i = 0; i < SIZE; i++) {
    const x = (i * cells) / SIZE;
    const f = x - Math.floor(x);
    at[i] = [Math.floor(x) % cells, (Math.floor(x) + 1) % cells, f * f * (3 - 2 * f)];
  }
  for (let j = 0; j < SIZE; j++) {
    const [y0, y1, fy] = at[j];
    for (let i = 0; i < SIZE; i++) {
      const [x0, x1, fx] = at[i];
      const top = grid[y0 * cells + x0] + (grid[y0 * cells + x1] - grid[y0 * cells + x0]) * fx;
      const low = grid[y1 * cells + x0] + (grid[y1 * cells + x1] - grid[y1 * cells + x0]) * fx;
      out[j * SIZE + i] += (top + (low - top) * fy) * a;
    }
  }
}

let made = null;

/** The uniform every ground shader reads: { value: texture }. Made on first use. */
export function noiseUniform() {
  if (made) return made;
  const fbm = new Float32Array(SIZE * SIZE);
  const one = new Float32Array(SIZE * SIZE);
  for (let k = 0, a = 0.5; k < 4; k++, a /= 2) octave(fbm, PERIOD << k, 61 + k, a / 0.9375);
  octave(one, PERIOD, 67, 1);
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let q = 0; q < SIZE * SIZE; q++) {
    data[q * 4] = Math.round(fbm[q] * 255);
    data[q * 4 + 1] = Math.round(one[q] * 255);
    data[q * 4 + 3] = 255;
  }
  const t = new DataTexture(data, SIZE, SIZE, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  made = { value: t };
  return made;
}

/** GLSL: gNoise(p) and gFbm(p), read from tNoise. */
export const NOISE = /* glsl */ `
uniform sampler2D tNoise;
float gNoise(vec2 p) { return texture2D(tNoise, p / ${PERIOD}.0).g; }
float gFbm(vec2 p) { return texture2D(tNoise, p / ${PERIOD}.0).r; }
`;
