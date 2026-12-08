// Makes the light of the sky once (see src/scene3d/probe.js). Served only by the dev server that scripts/bake-probe.mjs
// starts. Renders the app's own sky, filters it with three's PMREM, reads every level back and packs it small.
import { WebGLRenderer, NoToneMapping } from 'three';
import { LOOK } from '../src/scene3d/look.js';
import { createSky, skyProbe } from '../src/scene3d/atmosphere.js';
import { artFor } from '../src/scene3d/art.js';

const SIZE = 64;

const art = await artFor(false);
const renderer = new WebGLRenderer({ antialias: false });
renderer.toneMapping = NoToneMapping;
const sky = createSky(LOOK);
sky.clouds.value = art.clouds;
const target = skyProbe(renderer, LOOK, sky.clouds);

const gl = renderer.getContext();
gl.getExtension('EXT_color_buffer_float');
const tex = renderer.properties.get(target.texture).__webglTexture;
const frame = gl.createFramebuffer();
gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
const read = (face, level) => {
  const n = target.width >> level;
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + face, tex, level);
  const out = new Float32Array(n * n * 4);
  gl.readPixels(0, 0, n, n, gl.RGBA, gl.FLOAT, out);
  const error = gl.getError();
  if (error) throw new Error(`read face ${face} level ${level}: ${error}`);
  return { n, out };
};

// three flips x when it samples a cube that was not rendered: so faces +x and -x change places, and every face is mirrored
const FROM = [1, 0, 2, 3, 4, 5];
const levels = [];
let peak = 0;
for (let k = 0, n = SIZE; n >= 1; k++, n >>= 1) {
  const level = Math.min(k, target.texture.mipmaps.length - 1);
  const faces = FROM.map((face) => {
    const src = read(face, level);
    const step = src.n / n;
    const out = new Float32Array(n * n * 3);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const mirrored = n - 1 - x;
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let j = 0; j < step; j++) for (let i = 0; i < step; i++) sum += src.out[((y * step + j) * src.n + mirrored * step + i) * 4 + c];
          const v = sum / (step * step);
          out[(y * n + x) * 3 + c] = v;
          peak = Math.max(peak, v);
        }
      }
    }
    return out;
  });
  levels.push(faces);
}

const scale = Math.max(peak, 1e-3);
const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const total = 8 + levels.reduce((s, faces) => s + faces.reduce((t, f) => t + (f.length / 3) * 4, 0), 0);
const bytes = new Uint8Array(total);
new DataView(bytes.buffer).setFloat32(0, scale, true);
new DataView(bytes.buffer).setUint32(4, SIZE, true);
let at = 8;
for (const faces of levels) for (const f of faces) for (let i = 0; i < f.length; i += 3) {
  for (let c = 0; c < 3; c++) bytes[at++] = Math.round(Math.min(1, srgb(Math.max(0, f[i + c] / scale))) * 255);
  bytes[at++] = 255;
}

let text = '';
for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
window.__bake = { data: btoa(text), scale, size: target.width, mips: target.texture.mipmaps.length };
