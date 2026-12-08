// The orchard in the blue hour: a painted meadow with the lantern's warm pool lying on it, grass in clumps that lean
// with the wind, petals fallen under the crown and petals in the air, the eight founder trees of the realm standing
// back toward the horizon (grown here by the same rules the realm runs, each in its own blossom and leaf), painted
// hills, and dark blades at the corners of the lens. Nothing is downloaded but the painted textures of art.js, and
// until they arrive their places are taken by textures made here. The same tree always gives the same place.
import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  ClampToEdgeWrapping,
  Color,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  BackSide,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  MirroredRepeatWrapping,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  Vector3,
} from 'three';
import { uniforms, windGlsl } from './shared.js';
import { aerial, hazed, shown, sunDirection } from './atmosphere.js';
import { LAYER } from './pipeline.js';
import { unit } from './depth.js';
import { foundersFor } from './builder.js';
import { founderSpot, swell } from './founders.js';
export { founderSpot, swell };
import { maps, periodic } from './textures.js';
import { NOISE, noiseUniform } from './noise.js';
import { BLOSSOM_HEX } from '../rules.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp = (x) => Math.min(Math.max(x, 0), 1);

/** Seeded numbers for placing things: the nth of series s. */
const rnd = (s, n) => unit(s, n, 977);

function dataTexture(data, w, h, wrapS = RepeatWrapping, wrapT = RepeatWrapping) {
  const t = new DataTexture(data, w, h, RGBAFormat, UnsignedByteType);
  t.wrapS = wrapS;
  t.wrapT = wrapT;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** The warm pool of the lantern's light on the ground: how much of it a point takes. */
const POOL = /* glsl */ `
uniform vec2 uPoolAt;
uniform float uPoolOn;
uniform float uLampOn; // 1 when a lantern stands at uPoolAt: the trunk, at the origin, then cuts its light
float trunkShade(vec2 g) {
  vec2 away = -uPoolAt / max(length(uPoolAt), 0.5);
  float along = dot(g, away);
  float across = abs(g.x * away.y - g.y * away.x);
  float wide = 0.34 * (1.0 + max(along, 0.0) / max(length(uPoolAt), 1.0) * 0.7);
  return smoothstep(0.0, 0.4, along) * (1.0 - smoothstep(wide * 0.7, wide * 1.15, across)) * (1.0 - smoothstep(11.0, 18.0, along));
}
float poolAt(vec2 g, float ragged) {
  // a lantern's light runs further toward the viewer (the lens sees that ground at a grazing angle)
  vec2 q = (g - uPoolAt) * mix(vec2(0.17, 0.25), vec2(0.14, g.y > uPoolAt.y ? 0.095 : 0.2), uLampOn);
  return exp(-max(dot(q, q) + ragged, 0.0) * mix(1.8, 1.4, uLampOn)) * uPoolOn * (1.0 - 0.92 * trunkShade(g) * uLampOn);
}
`;

/** The long shadow the low sun lays from the tree: its crown as a soft, broken ellipsoid, and the trunk under it. */
const LONG = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uCrownAt;
uniform vec3 uCrownSize;
uniform float uTreeOn;
float longShadow(vec2 g, float ragged) {
  vec3 q = (vec3(g.x, 0.0, g.y) - uCrownAt) / uCrownSize;
  vec3 s = normalize(uSunDir / uCrownSize);
  float miss = length(q + s * max(-dot(q, s), 0.0)) + (ragged - 0.5) * 0.75;
  float crown = (1.0 - smoothstep(0.5, 1.12, miss)) * (0.72 + 0.28 * smoothstep(0.35, 0.65, gNoise(g * 1.9)));
  vec2 away = -normalize(uSunDir.xz);
  float along = dot(g, away);
  float across = abs(g.x * away.y - g.y * away.x);
  float reach = uCrownAt.y * length(uSunDir.xz) / max(uSunDir.y, 0.05);
  float trunk = (1.0 - smoothstep(0.1, 0.3 + max(along, 0.0) * 0.014, across)) * smoothstep(-0.1, 0.5, along) * (1.0 - smoothstep(reach * 0.75, reach * 1.1, along));
  return max(crown, trunk) * uTreeOn;
}
`;

// ---------------------------------------------------------------- ground

/** Meadow floor made here until the painted one arrives: short strokes of grass and darker earth. */
function turfTexture() {
  const patch = periodic(5, 5, 31);
  const tuft = periodic(23, 23, 32);
  const fine = periodic(97, 41, 33);
  const grain = periodic(128, 128, 34);
  const { map } = maps(256, 256, 1, (u, v) => {
    const s = 0.4 + (patch(u, v) - 0.5) * 0.34 + (tuft(u, v) - 0.5) * 0.3 + (fine(u + v * 0.3, v) - 0.5) * 0.34 + (grain(u, v) - 0.5) * 0.12;
    return [s, s];
  });
  return map;
}

function groundMaterial(look, painted, pool, sun, fade) {
  const c = (h) => ({ value: new Color(h) });
  const m = new MeshStandardMaterial({ roughness: 0.96, metalness: 0, transparent: fade, depthWrite: true });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      tGround: painted,
      uDeep: c(look.ground.deep),
      uMidG: c(look.ground.mid),
      uLight: c(look.ground.light),
      uSoil: c(look.ground.soil),
      uPoolDim: c(look.ground.pool),
      uPoolHot: c(look.ground.hot),
      uPoolAt: pool.at,
      uPoolOn: pool.on,
      uLampOn: pool.lamp,
      uSheen: c(look.ground.sheen),
      uMist: { value: shown(look.ground.mist) },
      tNoise: noiseUniform(),
      ...sun.long,
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGround;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vGround;\nuniform sampler2D tGround;\nuniform vec3 uDeep;\nuniform vec3 uMidG;\nuniform vec3 uLight;\nuniform vec3 uSoil;\nuniform vec3 uPoolDim;\nuniform vec3 uPoolHot;\nuniform vec3 uSheen;\nuniform vec3 uMist;\nfloat groundPaint;\nfloat groundSunk;\nfloat groundMist;\n${NOISE}${POOL}${LONG}`)
      .replace(
        '#include <color_fragment>',
        `{
  vec2 g = vGround.xz;
  vec3 p1 = texture2D(tGround, g / 3.4).rgb;
  vec3 p2 = texture2D(tGround, vec2(g.y, -g.x) / 2.3 + 0.37).rgb;
  vec3 paint = mix(p1, p2, smoothstep(0.38, 0.62, gFbm(g * 0.55 + 11.0)));
  vec3 broadly = texture2D(tGround, vec2(g.x / 15.0, g.y / 9.0) + 0.61).rgb;
  paint = mix(paint, broadly, smoothstep(9.0, 24.0, length(g)) * 0.75);
  float l = dot(paint, vec3(0.299, 0.587, 0.114));
  float broad = gFbm(g * 0.2);
  vec3 col = mix(uDeep, uMidG, smoothstep(0.22, 0.52, l + (broad - 0.5) * 0.5));
  col = mix(col, uLight, smoothstep(0.52, 0.8, l) * smoothstep(0.36, 0.72, broad));
  float umber = smoothstep(0.015, 0.1, paint.r - paint.g);
  float r = length(g);
  float n = gFbm(g * 4.4 + 3.0);
  float earth = max(1.0 - smoothstep(0.36, 1.25, r + (n - 0.5) * 0.95), umber * 0.3);
  col = mix(col, uSoil * (0.55 + l * 1.25), earth);
  // far off the meadow is read as strips of field and hedge, brushed across
  float distant = smoothstep(14.0, 58.0, r);
  float fields = gFbm(g * vec2(0.035, 0.12) + 4.0);
  col *= mix(1.0, 0.4 + 1.3 * smoothstep(0.32, 0.68, fields), distant);
  col = mix(col, uDeep * 0.55, smoothstep(0.58, 0.68, gFbm(g * vec2(0.016, 0.21) + 9.0)) * smoothstep(28.0, 52.0, r) * 0.85);
  col *= mix(vec3(1.0), vec3(0.8, 1.0, 1.16), smoothstep(2.0, 12.0, r)); // away from the lantern the ground keeps the evening's blue
  float mist = max(exp(-pow((r - 66.0 - (gFbm(g * 0.045) - 0.5) * 34.0) / 7.0, 2.0)), exp(-pow((r - 128.0 - (gFbm(g * 0.03 + 5.0) - 0.5) * 50.0) / 12.0, 2.0)));
  groundMist = mist * smoothstep(0.3, 0.7, gFbm(g * vec2(0.03, 0.11) + 31.0));
  groundSunk = longShadow(g, gFbm(g * 0.8 + 21.0));
  col *= 1.0 - groundSunk * 0.62;
  diffuseColor.rgb = col;
  diffuseColor.a = ${fade ? '1.0 - smoothstep(22.0, 29.0, r + (broad - 0.5) * 4.0)' : '1.0'};
  groundPaint = l;
}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
{
  float lit = poolAt(vGround.xz, (gFbm(vGround.xz * 0.85) - 0.5) * 0.5);
  totalEmissiveRadiance += mix(uPoolDim, uPoolHot, smoothstep(0.62, 1.0, lit)) * pow(lit, mix(2.0, 1.35, uLampOn)) * clamp(groundPaint * 1.5 - 0.16, mix(0.06, 0.2, uLampOn), 0.9) * mix(1.05, 1.7, uLampOn);
  totalEmissiveRadiance += uMist * groundMist * 0.7;
  // the last of the sun grazes the meadow where the tree does not stand in its way
  totalEmissiveRadiance += uSheen * (1.0 - groundSunk) * clamp(groundPaint - 0.18, 0.0, 0.6) * 0.13 * (1.0 - smoothstep(30.0, 90.0, length(vGround.xz)) * 0.6);
}`,
      );
    aerial(shader);
    shader.uniforms.uAirColour = sun.air;
    shader.uniforms.uAirSun = sun.airSun;
  };
  m.customProgramCacheKey = () => (fade ? 'ground-near' : 'ground-far');
  return m;
}

function ground(look, painted, pool, sun) {
  const near = new Mesh(new CircleGeometry(30, 96).rotateX(-Math.PI / 2), groundMaterial(look, painted, pool, sun, true));
  near.receiveShadow = true;
  near.renderOrder = -2;
  const plane = new PlaneGeometry(520, 520, 130, 130).rotateX(-Math.PI / 2);
  const p = plane.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, swell(p.getX(i), p.getZ(i)) - 0.02);
  plane.computeVertexNormals();
  const far = new Mesh(plane, groundMaterial(look, painted, pool, sun, false));
  far.layers.set(LAYER.far);
  return { near, far };
}

// ---------------------------------------------------------------- grass

/** One blade: a tapering strip, t up it (y 0..1), side -0.5..0.5. */
function bladeGeometry() {
  const g = new BufferGeometry();
  const pos = [-0.5, 0, 0, 0.5, 0, 0, -0.44, 0.36, 0, 0.44, 0.36, 0, -0.3, 0.7, 0, 0.3, 0.7, 0, 0, 1, 0];
  const nor = [];
  for (let i = 0; i < 7; i++) nor.push(pos[i * 3] * 0.9, 1, 0.45);
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
  return g;
}

function grassMaterial(look, pool, sun) {
  const c = (h) => ({ value: new Color(h) });
  const m = new MeshStandardMaterial({ roughness: 0.84, metalness: 0, side: DoubleSide });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uBase: c(look.grass.base), uTip: c(look.grass.tip), uWarm: c(look.grass.warm), uSheen: c(look.ground.sheen), uPoolAt: pool.at, uPoolOn: pool.on, uLampOn: pool.lamp, tNoise: noiseUniform(), ...sun.long });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${windGlsl}${POOL}${NOISE}${LONG}\nattribute vec4 aBlade;\nattribute vec2 aHue;\nvarying float vUp;\nvarying vec2 vHue;\nvarying float vPool;\nvarying float vSunk;`)
      .replace(
        '#include <begin_vertex>',
        `float t = position.y;
vec3 transformed = vec3(position.x * aBlade.y, t * aBlade.x * (1.0 - aBlade.z * aBlade.z * 0.3 * t), aBlade.z * t * t * aBlade.x);
vec3 root = instanceMatrix[3].xyz;
float gust = sin(uWindTime * 2.0 + root.x * 0.9 + root.z * 0.6 + aBlade.w) * 0.45 + sin(uWindTime * 0.7 + root.x * 0.24 - root.z * 0.19) * 0.85;
transformed += transpose(mat3(instanceMatrix)) * (vec3(0.04, 0.0, 0.021) * gust * uWind * t * t * (0.5 + aBlade.x * 2.0));
vUp = t;
vHue = aHue;
vPool = poolAt(root.xz, 0.0) * mix(1.0, 1.9, uLampOn); // a lantern's light stands up in the blades
vSunk = longShadow(root.xz, gFbm(root.xz * 0.8 + 21.0));`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uBase;\nuniform vec3 uTip;\nuniform vec3 uWarm;\nuniform vec3 uSheen;\nuniform vec3 uSunView;\nuniform vec3 uSunColor;\nvarying float vUp;\nvarying vec2 vHue;\nvarying float vPool;\nvarying float vSunk;\nvec3 bladeColour;')
      .replace('#include <color_fragment>', 'bladeColour = mix(uBase, uTip, smoothstep(0.05, 1.0, vUp) * (0.55 + 0.45 * vHue.x)) * vHue.y; bladeColour = mix(bladeColour, uWarm * vHue.y, min(vPool, 1.0) * smoothstep(0.2, 1.0, vUp) * (0.35 + 0.65 * vHue.x)); bladeColour *= 1.0 - vSunk * 0.55; diffuseColor.rgb = bladeColour;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += bladeColour * (uSunColor * pow(max(dot(normalize(-vViewPosition), uSunView), 0.0), 3.0) * vUp * 0.8 + vec3(0.66, 0.42, 0.15) * vPool * vUp);\ntotalEmissiveRadiance += uSheen * (1.0 - vSunk) * vUp * vUp * (0.3 + vHue.x) * 0.075;');
    aerial(shader);
    shader.uniforms.uAirColour = sun.air;
    shader.uniforms.uAirSun = sun.airSun;
  };
  m.customProgramCacheKey = () => 'grass';
  return m;
}

/** Is a point of the ground in the lens's view at some turn of the tree? */
function inView(x, z, lens) {
  for (const deg of [0, -22, 22, -42, 42]) {
    const c = Math.cos(deg * DEG);
    const s = Math.sin(deg * DEG);
    const dx = x - lens.D * s;
    const dz = z - lens.D * c;
    const depth = -dx * s - dz * c;
    const side = dx * c - dz * s;
    if (depth > 9 && depth < 62 && side > -lens.left * depth - 0.6 && side < lens.right * depth + 0.6) return true;
  }
  return false;
}

/** Grass in clumps, thickest between the lens and the tree and thinning away; kept off the bare earth at the foot. */
function grass(count, look, pool, sun, phone) {
  const m = new InstancedMesh(bladeGeometry(), grassMaterial(look, pool, sun), count);
  const blade = new Float32Array(count * 4);
  const hue = new Float32Array(count * 2);
  const o = new Object3D();
  const lens = phone ? { D: 33.8, left: 0.19, right: 0.19 } : { D: 25.64, left: 0.6, right: 0.36 };
  let n = 0;
  for (let c = 0; n < count && c < count * 3; c++) {
    const front = rnd(20, c) < 0.66;
    const r = 0.55 + Math.pow(rnd(21, c), front ? 0.8 : 1.05) * (front ? 15 : 33);
    const a = front ? (rnd(22, c) - 0.5) * Math.PI * 1.5 : rnd(22, c) * TAU;
    const cx = Math.sin(a) * r * 1.1;
    const cz = Math.cos(a) * r;
    if (!inView(cx, cz, lens)) continue;
    const tall = rnd(23, c) < 0.05 ? 1.45 : 1;
    const warm = Math.pow(rnd(24, c), 1.6);
    const size = (0.75 + rnd(25, c) * 0.5) * (1 + clamp((r - 12) / 20) * 0.45); // far clumps are broader, so they still read
    const blades = 7 + Math.floor(rnd(26, c) * 9);
    for (let b = 0; b < blades && n < count; b++, n++) {
      const key = c * 17 + b;
      const spread = 0.03 + rnd(27, key) * 0.16;
      const dir = rnd(28, key) * TAU;
      const x = cx + Math.cos(dir) * spread;
      const z = cz + Math.sin(dir) * spread;
      const foot = clamp((Math.hypot(x, z) - 0.4) / 1.6);
      const height = (0.19 + Math.pow(rnd(29, key), 1.5) * 0.24) * size * tall * (0.35 + 0.65 * foot) * (Math.hypot(x, z) < 4 ? 0.7 : 1);
      o.position.set(x, -0.015, z);
      o.rotation.set(0, -dir + Math.PI / 2 + (rnd(30, key) - 0.5) * 1.4, 0);
      o.updateMatrix();
      m.setMatrixAt(n, o.matrix);
      blade.set([height, 0.022 + rnd(31, key) * 0.022, 0.2 + rnd(32, key) * 0.65, rnd(33, key) * TAU], n * 4);
      hue.set([clamp(warm + (rnd(34, key) - 0.5) * 0.3), 0.7 + rnd(35, key) * 0.55], n * 2);
    }
  }
  m.count = n;
  m.geometry.setAttribute('aBlade', new InstancedBufferAttribute(blade, 4));
  m.geometry.setAttribute('aHue', new InstancedBufferAttribute(hue, 2));
  m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}

/** A clump of grass seen from afar: a fan of fine blades with soft edges. */
function clumpTexture(size = 64) {
  const data = new Uint8Array(size * size * 4);
  const blades = [];
  for (let k = 0; k < 26; k++) blades.push({ x: 0.5 + (rnd(120, k) - 0.5) * 0.5, lean: (rnd(121, k) - 0.5) * 0.55, tall: 0.45 + rnd(122, k) * 0.53, wide: 0.014 + rnd(123, k) * 0.016, l: 0.55 + rnd(124, k) * 0.45 });
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = (i + 0.5) / size;
      const up = (j + 0.5) / size; // data textures count rows from the foot
      let cover = 0;
      let light = 0.6;
      for (const b of blades) {
        if (up > b.tall) continue;
        const t = up / b.tall;
        const at = b.x + b.lean * t * t;
        const a = clamp((b.wide * (1 - t * 0.85) - Math.abs(x - at)) / 0.012 + 0.5);
        if (a > cover) ((cover = a), (light = b.l * (0.45 + 0.55 * t)));
      }
      const c = Math.round(clamp(light) * 255);
      data.set([c, c, c, Math.round(cover * 255)], (j * size + i) * 4);
    }
  }
  return dataTexture(data, size, size, ClampToEdgeWrapping, ClampToEdgeWrapping);
}

/** Clumps from the middle distance to where the haze takes them: upright cards that keep facing the lens. */
function meadow(count, look, map, sun, phone) {
  const lens = phone ? { D: 33.8, left: 0.19, right: 0.19 } : { D: 25.64, left: 0.6, right: 0.36 };
  const material = new MeshBasicMaterial({ map, alphaTest: 0.35, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      'vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);\nmvPosition.xy += position.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));\ngl_Position = projectionMatrix * mvPosition;',
    );
    aerial(shader);
    shader.uniforms.uAirColour = sun.air;
    shader.uniforms.uAirSun = sun.airSun;
  };
  material.customProgramCacheKey = () => 'meadow';
  const card = new PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const m = new InstancedMesh(card, material, count);
  const cool = ['#102a30', '#18373a', '#224644', '#2f5750'].map(shown);
  const lit = shown('#54684f');
  const o = new Object3D();
  let n = 0;
  for (let i = 0; n < count && i < count * 9; i++) {
    const r = 9 + Math.pow(rnd(130, i), 0.85) * 35;
    const a = rnd(131, i) * TAU;
    const x = Math.sin(a) * r * 1.2;
    const z = Math.cos(a) * r - 4;
    if (!inView(x, z, lens)) continue;
    const knit = Math.sin(x * 0.46 + Math.sin(z * 0.31) * 2.2) * Math.sin(z * 0.38 + Math.sin(x * 0.17) * 2.6); // drifts with bare ground between
    if (knit + (rnd(137, i) - 0.5) * 0.7 < -0.05) continue;
    const size = 0.34 + rnd(132, i) * 0.46 + Math.max(knit, 0) * 0.22;
    o.position.set(x, swell(x, z) - 0.04, z);
    o.scale.set(size * (1.1 + rnd(133, i) * 0.6), size * (0.55 + rnd(134, i) * 0.35), 1);
    o.updateMatrix();
    m.setMatrixAt(n, o.matrix);
    const colour = cool[Math.floor(rnd(135, i) * cool.length)].clone();
    if (rnd(136, i) < 0.07) colour.lerp(lit, 0.7);
    m.setColorAt(n, colour);
    n += 1;
  }
  m.count = n;
  m.frustumCulled = false;
  return m;
}

// ---------------------------------------------------------------- petals

/** A single loose petal, cupped, 1 long. */
function petalGeometry() {
  const g = new BufferGeometry();
  const pos = [0, -0.5, 0, -0.34, -0.12, 0.09, 0.34, -0.12, 0.09, -0.4, 0.26, 0.15, 0, 0.14, 0.02, 0.4, 0.26, 0.15, -0.16, 0.52, 0.2, 0, 0.42, 0.12, 0.16, 0.52, 0.2];
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex([0, 2, 4, 0, 4, 1, 1, 4, 3, 2, 5, 4, 3, 4, 6, 4, 7, 6, 4, 5, 8, 4, 8, 7]);
  g.computeVertexNormals();
  return g;
}

function petalSkin(key, vertex, extra = {}) {
  const m = new MeshStandardMaterial({ roughness: 0.7, metalness: 0, side: DoubleSide });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, extra);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${windGlsl}\nattribute vec3 aTint;\nvarying vec3 vTint;\n${vertex.head ?? ''}`)
      .replace('#include <beginnormal_vertex>', vertex.normal ?? '#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>', `${vertex.begin}\nvTint = aTint;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSunView;\nuniform vec3 uSunColor;\nvarying vec3 vTint;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vTint;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vTint * uSunColor * (0.04 + 0.6 * pow(max(dot(normalize(-vViewPosition), uSunView), 0.0), 3.0));');
    aerial(shader);
  };
  m.customProgramCacheKey = () => key;
  return m;
}

const tintOf = (hexes, q) => {
  const c = new Color(hexes[Math.floor(rnd(60, q) * hexes.length)]);
  c.lerp(new Color('#fff4ee'), rnd(61, q) * 0.22);
  return c.multiplyScalar(0.8 + rnd(59, q) * 0.3);
};

/** Petals fallen under the crown (its axis at x = cx), in the colours of the tree's own blossom. */
function litter(count, colours, reach, cx) {
  const m = new InstancedMesh(petalGeometry(), petalSkin('litter', { begin: 'vec3 transformed = vec3(position);' }), count);
  const tint = new Float32Array(count * 3);
  const o = new Object3D();
  for (let i = 0; i < count; i++) {
    const r = 0.3 + Math.pow(rnd(62, i), 0.8) * reach * (rnd(63, i) < 0.86 ? 1 : 2.4);
    const a = rnd(64, i) * TAU;
    o.position.set(cx + Math.cos(a) * r * 1.15, 0.014 + rnd(65, i) * 0.07 * Math.min(r, 1), Math.sin(a) * r * 1.1 + 0.4);
    o.rotation.set(-Math.PI / 2 + (rnd(66, i) - 0.5) * 0.8, 0, rnd(67, i) * TAU, 'YXZ');
    o.scale.setScalar(0.07 + rnd(68, i) * 0.05);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    tint.set(tintOf(colours, i).toArray(), i * 3);
  }
  m.geometry.setAttribute('aTint', new InstancedBufferAttribute(tint, 3));
  m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}

const DRIFT = {
  head: 'attribute vec4 aDrift;\nattribute vec2 aFall;\nuniform float uTop;',
  normal: `float fallT = fract(aDrift.w + uWindTime * aFall.x);
float spin = uWindTime * aFall.y + aDrift.w * 37.0;
vec3 axis = normalize(vec3(sin(aDrift.w * 51.0), 0.35, cos(aDrift.w * 51.0)));
float cs = cos(spin), sn = sin(spin);
mat3 tumble = mat3(cs) + sn * mat3(0.0, axis.z, -axis.y, -axis.z, 0.0, axis.x, axis.y, -axis.x, 0.0) + (1.0 - cs) * outerProduct(axis, axis);
vec3 objectNormal = tumble * vec3(normal);
#ifdef USE_TANGENT
vec3 objectTangent = vec3(tangent.xyz);
#endif`,
  begin: `float h = uTop * (1.0 - fallT) + 0.04;
vec3 transformed = tumble * (position * aDrift.z) + vec3(
  aDrift.x + sin(uWindTime * 0.8 + aDrift.w * 20.0) * 0.3 + fallT * 1.7 - 0.7,
  h,
  aDrift.y + cos(uWindTime * 0.63 + aDrift.w * 31.0) * 0.26 + fallT * 0.6);`,
};

/** Petals in the air, drifting down through and beside the crown at .35 to .6 units a second. */
function drift(count, colours, box) {
  const top = { value: Math.max(box.max[1], 1.5) };
  const g = petalGeometry();
  const m = new InstancedMesh(g, petalSkin('drift', DRIFT, { uTop: top }), count);
  const d = new Float32Array(count * 4);
  const fall = new Float32Array(count * 2);
  const tint = new Float32Array(count * 3);
  const half = Math.max((box.max[0] - box.min[0]) / 2, 1) * 0.95; // petals stay with the crown: lone specks in the open sky read as dirt
  const mid = (box.max[0] + box.min[0]) / 2;
  const id = new Matrix4();
  for (let i = 0; i < count; i++) {
    m.setMatrixAt(i, id);
    d.set([mid + (rnd(70, i) - 0.5) * 2 * half, (rnd(71, i) - 0.5) * 4.4 + 0.6, 0.09 + rnd(72, i) * 0.05, rnd(73, i)], i * 4);
    fall.set([(0.35 + rnd(74, i) * 0.25) / top.value, 1.1 + rnd(75, i) * 2.4], i * 2);
    tint.set(tintOf(colours, i + 5000).toArray(), i * 3);
  }
  g.setAttribute('aDrift', new InstancedBufferAttribute(d, 4));
  g.setAttribute('aFall', new InstancedBufferAttribute(fall, 2));
  g.setAttribute('aTint', new InstancedBufferAttribute(tint, 3));
  m.frustumCulled = false;
  return m;
}

// ---------------------------------------------------------------- the founders

/** A tuft for a far tree: a few small five-petal flowers (or leaves) close together, with a soft edge. */
function tuftTexture(leafy = false, size = 64) {
  const data = new Uint8Array(size * size * 4);
  const dots = [];
  const count = leafy ? 17 : 13;
  for (let k = 0; k < count; k++) {
    const a = rnd(80, k) * TAU;
    const r = Math.sqrt(rnd(81, k)) * 0.34;
    dots.push({ x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r * 0.86, r: leafy ? 0.11 + rnd(82, k) * 0.06 : 0.1 + rnd(82, k) * 0.07, turn: rnd(84, k) * TAU, l: 0.62 + rnd(83, k) * 0.38 });
  }
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = (i + 0.5) / size;
      const y = (j + 0.5) / size;
      let light = 0.62;
      let cover = 0;
      for (const d of dots) {
        const dx = x - d.x;
        const dy = y - d.y;
        const angle = Math.atan2(dy, dx) - d.turn;
        let edge;
        if (leafy) {
          const along = Math.cos(angle);
          const across = Math.sin(angle);
          edge = Math.hypot((along * Math.hypot(dx, dy)) / d.r, (across * Math.hypot(dx, dy)) / (d.r * 0.42));
        } else edge = Math.hypot(dx, dy) / (d.r * (0.52 + 0.48 * Math.abs(Math.cos(angle * 2.5)) ** 0.5));
        if (edge < 1.1) {
          const a = Math.min(1, (1.1 - edge) / 0.22);
          if (a > cover * 0.5) {
            light = d.l * (leafy ? 1 : 0.8 + 0.2 * Math.min(edge, 1)) * (0.92 + (0.5 - y) * 0.3);
            if (!leafy && edge < 0.24) light *= 0.72;
          }
          cover = Math.max(cover, a);
        }
      }
      const c = Math.round(clamp(light) * 255);
      data.set([c, c, c, Math.round(cover * 255)], (j * size + i) * 4);
    }
  }
  return dataTexture(data, size, size, ClampToEdgeWrapping, ClampToEdgeWrapping);
}

/** Billboards that keep facing the lens: the instance's place and size, flat in view space. */
function tuftMaterial(map, key) {
  const m = new MeshBasicMaterial({ map, alphaTest: 0.4, side: DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
mvPosition.xy += position.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
gl_Position = projectionMatrix * mvPosition;`,
    );
    aerial(shader);
  };
  m.customProgramCacheKey = () => key;
  return m;
}

/** The far orchard as three.js objects, from foundersData(). */
function founders(look, plane, maps_, air_, data) {
  const group = new Group();
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(data.wood.position, 3));
  g.setAttribute('normal', new BufferAttribute(data.wood.normal, 3));
  g.setIndex(new BufferAttribute(data.wood.index, 1));
  const wooden = new MeshBasicMaterial({ color: shown('#0c161c') });
  wooden.onBeforeCompile = (shader) => {
    aerial(shader);
    shader.uniforms.uAirColour = air_.air;
    shader.uniforms.uAirSun = air_.airSun;
  };
  wooden.customProgramCacheKey = () => 'far-wood';
  const trunk = new Mesh(g, wooden);
  group.add(trunk);
  // each stands on its own long shadow, so none floats on the evening air
  const away = sunDirection(look.rim).setY(0).normalize().negate();
  const dark = hazed(new MeshBasicMaterial({ map: maps_.shade, color: shown('#07151d'), transparent: true, opacity: 0.7, depthWrite: false }), 'far-shadow');
  const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  for (const [x, z] of data.spots) {
    for (const [reach, wide, back] of [[11, 2.4, 4.2], [3.4, 2.2, 0]]) {
      const m = new Mesh(flat, dark);
      m.position.set(x + away.x * back, swell(x, z) + 0.05, z + away.z * back);
      m.scale.set(reach, 1, wide);
      m.rotation.y = Math.atan2(-away.z, away.x);
      group.add(m);
    }
  }
  const o = new Object3D();
  const colour = new Color();
  for (const [list, material] of [
    [data.leaf, tuftMaterial(maps_.leaf, 'tuft-leaf')],
    [data.bloom, tuftMaterial(maps_.bloom, 'tuft-bloom')],
  ]) {
    const count = list.at.length / 4;
    const instances = new InstancedMesh(plane, material, count);
    for (let i = 0; i < count; i++) {
      o.position.fromArray(list.at, i * 4);
      o.scale.setScalar(list.at[i * 4 + 3]);
      o.updateMatrix();
      instances.setMatrixAt(i, o.matrix);
      instances.setColorAt(i, colour.fromArray(list.colour, i * 3));
    }
    group.add(instances);
  }
  group.traverse((m) => {
    m.frustumCulled = false;
    m.layers.set(LAYER.far);
  });
  return group;
}

/** A soft round patch, for the shadows under the far trees. */
function shadeTexture(size = 64) {
  const data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const d = Math.hypot((i + 0.5) / size - 0.5, (j + 0.5) / size - 0.5) * 2;
      data.set([255, 255, 255, Math.round((1 - clamp((d - 0.2) / 0.8)) ** 1.4 * 255)], (j * size + i) * 4);
    }
  }
  return dataTexture(data, size, size, ClampToEdgeWrapping, ClampToEdgeWrapping);
}

// ---------------------------------------------------------------- hills

/** Long low hills made here until the painted ones arrive: light on the crests, darker slopes. */
function hillsTexture(w = 512, h = 128) {
  const hedge = periodic(61, 17, 41);
  const wide = periodic(7, 5, 42);
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w; i++) {
    const u = i / w;
    const top = 0.56 + Math.sin(u * TAU * 1.5 + 0.7) * 0.2 + Math.sin(u * TAU * 3.7 + 2) * 0.09 + (wide(u, 0.3) - 0.5) * 0.14;
    const second = 0.3 + Math.sin(u * TAU * 2.2 + 4) * 0.13 + Math.sin(u * TAU * 5.1) * 0.05;
    for (let j = 0; j < h; j++) {
      const v = (j + 0.5) / h;
      const crest = v < second ? clamp(1 - (second - v) * 5) : clamp(1 - (top - v) * 4.5);
      const l = 0.25 + crest * 0.55 + (hedge(u, v) - 0.5) * 0.22;
      const c = Math.round(clamp(l) * 255);
      data.set([c, c, c, v < top ? 255 : 0], (j * w + i) * 4);
    }
  }
  return dataTexture(data, w, h, MirroredRepeatWrapping, ClampToEdgeWrapping);
}

function hills(look, painted) {
  const group = new Group();
  const bands = [
    { r: 232, bottom: -8, height: 19, colours: look.hills.far, map: painted.hills, repeat: 5, shift: -0.21, order: -400 },
    { r: 190, bottom: -8, height: 14, colours: look.hills.near, map: painted.hillsNear, repeat: 6, shift: -0.59, order: -399 },
  ];
  for (const b of bands) {
    const g = new CylinderGeometry(b.r, b.r, b.height, 160, 1, true).translate(0, b.height / 2 + b.bottom, 0);
    const m = new Mesh(
      g,
      new ShaderMaterial({
        side: BackSide,
        uniforms: { tHills: b.map, uLow: { value: shown(b.colours[0]) }, uHigh: { value: shown(b.colours[1]) }, uRepeat: { value: b.repeat }, uShift: { value: b.shift } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform sampler2D tHills; uniform vec3 uLow; uniform vec3 uHigh; uniform float uRepeat; uniform float uShift; varying vec2 vUv;
void main() {
  vec4 t = texture2D(tHills, vec2(vUv.x * uRepeat + uShift, vUv.y));
  if (t.a < 0.5) discard;
  gl_FragColor = vec4(mix(uLow, uHigh, smoothstep(0.22, 0.78, t.r)), 1.0);
}`,
      }),
    );
    m.renderOrder = b.order;
    m.frustumCulled = false;
    m.layers.set(LAYER.far);
    group.add(m);
  }
  return group;
}

// ---------------------------------------------------------------- blades at the corners of the lens

/** Dark grass close to the lens in the two lower corners, in the lens's own space (soft: it is the near layer). */
function cornerGrass(frame) {
  const { W, H, axisX, horizonPx, f } = frame;
  const d = 9.2;
  const unitsPerPx = d / f;
  const pos = [];
  const col = [];
  const idx = [];
  const dark = shown('#0b1c21');
  const tipCool = shown('#1d4143');
  const tipWarm = shown('#56492a');
  const corners = [
    { from: -0.02, to: 0.13, warm: true, n: 90 },
    { from: 0.865, to: 1.02, warm: false, n: 90 },
  ];
  corners.forEach((corner, k) => {
    for (let i = 0; i < corner.n; i++) {
      const share = rnd(140 + k, i);
      const sx = (corner.from + (corner.to - corner.from) * share) * W;
      const outer = k === 0 ? 1 - share : share; // taller toward the frame's edge
      const tall = (36 + rnd(142, k * 500 + i) * 80) * (0.35 + outer * 0.85);
      const sy = H + 26 + rnd(143, k * 500 + i) * 30;
      const lean = (rnd(144, k * 500 + i) - 0.5) * tall * 0.75;
      const wide = 3.2 + rnd(145, k * 500 + i) * 4.4;
      const z = -d - rnd(146, k * 500 + i) * 0.6;
      const first = pos.length / 3;
      const tip = (corner.warm && rnd(147, i) < 0.4 ? tipWarm : tipCool).clone().multiplyScalar(0.7 + rnd(148, k * 500 + i) * 0.6);
      [0, 0.4, 0.75, 1].forEach((t) => {
        const cx = sx + lean * t * t;
        const cy = sy - tall * t;
        const half = (wide / 2) * (1 - t * t * 0.95);
        for (const side of [-1, 1]) {
          pos.push((cx + side * half - axisX) * unitsPerPx, (horizonPx - cy) * unitsPerPx, z);
          const c = dark.clone().lerp(tip, t);
          col.push(c.r, c.g, c.b, t);
        }
      });
      for (let s = 0; s < 3; s++) {
        const a = first + s * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('aShade', new BufferAttribute(new Float32Array(col), 4));
  g.setIndex(idx);
  const m = new Mesh(
    g,
    new ShaderMaterial({
      side: DoubleSide,
      uniforms: { uWindTime: uniforms.uWindTime, uWind: uniforms.uWind },
      vertexShader: `attribute vec4 aShade; uniform float uWindTime; uniform float uWind; varying vec3 vColour;
void main() {
  vColour = aShade.rgb;
  vec3 p = position;
  p.x += sin(uWindTime * 1.5 + position.x * 4.0 + position.z * 9.0) * 0.016 * aShade.a * aShade.a * uWind;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,
      fragmentShader: 'varying vec3 vColour; void main() { gl_FragColor = vec4(vColour, 1.0); }',
    }),
  );
  m.frustumCulled = false;
  m.layers.set(LAYER.near);
  return m;
}

// ---------------------------------------------------------------- the place

/**
 * Returns { group, close, setTree(grown, box, pivotX), setLens(frame), setPool(yaw, k), thin(share),
 * dispose }.
 * `close` is placed in the lens's own space by the engine. frame: { W, H, axisX, horizonPx, f (focal length in px),
 * narrow, stage (the composed first screen) }.
 */
export function createLand({ quality, look, phone, art = {}, onPlanted = null }) {
  const group = new Group();
  const close = new Group();
  close.matrixAutoUpdate = false;
  const turf = art.ground ? null : turfTexture();
  const silhouette = art.hills && art.hillsNear ? null : hillsTexture();
  const painted = { ground: { value: art.ground ?? turf }, hills: { value: art.hills ?? silhouette }, hillsNear: { value: art.hillsNear ?? silhouette } };
  const own = [turf, silhouette].filter(Boolean);
  const pool = { at: { value: new Vector2(-2.3, 2.9) }, on: { value: 1 }, lamp: { value: 0 } };
  // the low sun and the air over the ground, shared by the meadow and its grass
  const sun = {
    long: { uSunDir: { value: sunDirection(look.rim) }, uCrownAt: { value: new Vector3(0, 3, 0) }, uCrownSize: { value: new Vector3(2, 1.4, 1.6) }, uTreeOn: { value: 0 } },
    air: { value: shown(look.ground.air) },
    airSun: { value: shown(look.ground.airSun) },
  };
  const { near, far } = ground(look, painted.ground, pool, sun);
  const blades = grass(quality.grass, look, pool, sun, phone);
  const planted = blades.count;
  group.add(near, far, blades, hills(look, painted));
  const tufts = { bloom: tuftTexture(false), leaf: tuftTexture(true), shade: shadeTexture() };
  const clump = clumpTexture();
  own.push(tufts.bloom, tufts.leaf, tufts.shade, clump);
  const afar = meadow(phone ? 520 : 1700, look, clump, sun, phone);
  group.add(afar);
  const plane = new PlaneGeometry(1, 1);

  let orchard = null;
  let orchardNarrow = null;
  let planting = null; // the far orchard on its way from the worker
  let corners = null;
  let cornerKey = '';

  const release = (object) => {
    object.traverse((o) => {
      if (o.geometry !== plane) o.geometry?.dispose?.();
      o.material?.dispose?.();
    });
  };

  function setLens(frame) {
    if (frame.narrow !== orchardNarrow) {
      const narrow = !!frame.narrow;
      orchardNarrow = frame.narrow;
      const wanted = foundersFor(narrow).then((data) => {
        if (planting !== wanted) return;
        if (orchard) (group.remove(orchard), release(orchard));
        orchard = founders(look, plane, tufts, sun, data);
        group.add(orchard);
        planting = null;
        onPlanted?.();
      });
      planting = wanted;
      wanted.catch((error) => {
        console.warn('the far orchard did not grow', error);
        if (planting === wanted) planting = null;
      });
    }
    const key = quality.near && frame.stage ? [frame.W, frame.H, Math.round(frame.axisX), Math.round(frame.horizonPx), Math.round(frame.f)].join() : '';
    if (key !== cornerKey) {
      if (corners) (close.remove(corners), release(corners));
      corners = key ? cornerGrass(frame) : null;
      if (corners) close.add(corners);
      cornerKey = key;
    }
  }

  let petals = null;
  let petalKey = '';
  function disposePetals() {
    for (const p of petals ?? []) (group.remove(p), release(p));
    petals = null;
  }

  function setTree(grown, box, pivot) {
    const top = Math.max(box.max[1], 0.4);
    sun.long.uCrownAt.value.set((box.min[0] + box.max[0]) / 2, top * 0.7, 0);
    const across = Math.max((box.max[0] - box.min[0]) / 2, 0.3);
    sun.long.uCrownSize.value.set(across * 0.92, top * 0.31, across * 0.75);
    sun.long.uTreeOn.value = 1;
    // petals in the colours of the blossom, each as often as the tree has it
    const colours = grown.flowers.map((f) => BLOSSOM_HEX[grown.woods[f.wood].blossom]);
    if (!colours.length) colours.push(BLOSSOM_HEX[grown.woods[0]?.blossom ?? 0]);
    const next = `${[...new Set(colours)].join()}|${Math.round(box.max[1] * 2)}|${Math.round((box.max[0] - box.min[0]) * 2)}|${Math.round(pivot * 2)}`;
    if (next === petalKey) return;
    petalKey = next;
    disposePetals();
    const reach = Math.max((box.max[0] - box.min[0]) / 2, 0.8) * 0.95;
    const much = Math.min(grown.flowers.length / 120, 1);
    petals = [litter(Math.max(24, Math.round(quality.litter * much)), colours, reach, pivot), drift(Math.max(8, Math.round(quality.drift * much)), colours, box)];
    group.add(...petals);
  }

  /** No tree at the middle of the ground: neither its long shadow nor its petals (the story's night). */
  function clearTree() {
    sun.long.uTreeOn.value = 0;
    petalKey = '';
    disposePetals();
  }

  /**
   * The lantern's pool on the ground stays to the left of the trunk as the lens orbits; k 0..1 as the wick catches.
   * at: a spot [x, z] of its own (the story). lamp: a lantern is seen standing at that spot.
   */
  function setPool(yaw, k, at = null, lamp = false) {
    const x = -2.3;
    const z = 2.9;
    if (at) pool.at.value.set(at[0], at[1]);
    else pool.at.value.set(x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw));
    pool.on.value = k;
    pool.lamp.value = lamp ? 1 : 0;
  }

  /** A slow device keeps only a share of the grass. */
  function thin(share) {
    blades.count = Math.round(planted * share);
    afar.count = Math.round(afar.instanceMatrix.count * share);
  }

  function dispose() {
    disposePetals();
    release(group);
    release(close);
    own.forEach((t) => t.dispose());
    plane.dispose();
  }

  /** A few clumps of the same grass at these spots [x, z, width], most of them in front: for someone who stands there. */
  function boots(spots) {
    const clumps = 11;
    const per = 8;
    const n = spots.length * clumps * per;
    const m = new InstancedMesh(bladeGeometry(), blades.material, n);
    const blade = new Float32Array(n * 4);
    const hue = new Float32Array(n * 2);
    const o = new Object3D();
    let i = 0;
    spots.forEach(([x, z, width], k) => {
      for (let c = 0; c < clumps; c++) {
        const front = c < 8;
        const cx = x + (front ? (c + rnd(60, k * 20 + c)) / 8 - 0.5 : rnd(60, k * 20 + c) - 0.5) * width;
        const cz = z + (front ? 0.24 + rnd(61, k * 20 + c) * 0.42 : -0.22 - rnd(61, k * 20 + c) * 0.3);
        const warm = Math.pow(rnd(62, k * 20 + c), 1.4);
        for (let b = 0; b < per; b++, i++) {
          const key = k * 200 + c * 11 + b;
          const spread = 0.02 + rnd(63, key) * 0.12;
          const dir = rnd(64, key) * TAU;
          const px = cx + Math.cos(dir) * spread;
          const pz = cz + Math.sin(dir) * spread * 0.6;
          o.position.set(px, swell(px, pz) - 0.015, pz);
          o.rotation.set(0, -dir + Math.PI / 2 + (rnd(65, key) - 0.5) * 1.4, 0);
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
          blade.set([0.09 + Math.pow(rnd(66, key), 1.6) * (front ? 0.17 : 0.25), 0.018 + rnd(67, key) * 0.018, 0.2 + rnd(68, key) * 0.6, rnd(69, key) * TAU], i * 4);
          hue.set([clamp(warm + (rnd(70, key) - 0.5) * 0.3), 0.75 + rnd(71, key) * 0.5], i * 2);
        }
      }
    });
    m.geometry.setAttribute('aBlade', new InstancedBufferAttribute(blade, 4));
    m.geometry.setAttribute('aHue', new InstancedBufferAttribute(hue, 2));
    m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  }

  return {
    group,
    close,
    setTree,
    clearTree,
    boots,
    setLens,
    setPool,
    thin,
    dispose,
    /** No tree of the far orchard is still on its way. */
    get planted() {
      return !planting;
    },
  };
}
