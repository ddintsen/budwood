// The sky of the blue hour with its painted cloud bands and the afterglow, the light that comes from the sky, the
// lights (the low sun behind the crown, a cool fill, and the lantern's warm key that orbits with the lens), and the
// air: haze that thickens beyond the tree, warm toward the sunset. One sun direction for the whole scene.
import { BackSide, Box3, Color, DataTexture, DirectionalLight, HemisphereLight, Mesh, MirroredRepeatWrapping, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, SpotLight, Vector3, ClampToEdgeWrapping, LinearFilter, RGBAFormat } from 'three';
import { uniforms } from './shared.js';
import { ungrade } from './look.js';
import { unit } from './depth.js';

const DEG = Math.PI / 180;

export function sunDirection({ az, el }) {
  return new Vector3(Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG), Math.cos(az * DEG) * Math.cos(el * DEG)).normalize();
}

/** The linear colour that shows on screen as `hex`, for things that carry no light. */
export const shown = (hex) => new Color().setRGB(...ungrade(hex));

/** Shared uniforms of the haze. */
export const air = {
  uAirColour: { value: new Color('#2b7e99') },
  uAirSun: { value: new Color('#e8a68c') },
  uAirStart: { value: 27 },
  uAirRate: { value: 0.011 },
  uAirKeep: { value: 0.35 }, // share of a colour's own hue that survives the haze
};

/** Replaces three's fog with the haze, on any material that has fog (call from onBeforeCompile). */
export function aerial(shader) {
  if (!shader.fragmentShader.includes('#include <fog_fragment>')) return;
  Object.assign(shader.uniforms, air, { uAirSunView: uniforms.uSunView });
  shader.vertexShader = shader.vertexShader
    .replace('#include <fog_pars_vertex>', '#include <fog_pars_vertex>\nvarying vec3 vAirPos;')
    .replace('#include <fog_vertex>', '#include <fog_vertex>\nvAirPos = mvPosition.xyz;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nvarying vec3 vAirPos;\nuniform vec3 uAirColour;\nuniform vec3 uAirSun;\nuniform float uAirStart;\nuniform float uAirRate;\nuniform float uAirKeep;\nuniform vec3 uAirSunView;')
    .replace(
      '#include <fog_fragment>',
      `#ifdef USE_FOG
  {
    float haze = 1.0 - exp(-max(length(vAirPos) - uAirStart, 0.0) * uAirRate);
    float toSun = pow(max(dot(normalize(vAirPos), uAirSunView), 0.0), 18.0);
    vec3 own = gl_FragColor.rgb;
    vec3 hazedColour = mix(own, mix(uAirColour, uAirSun, toSun * 0.65), haze);
    hazedColour += (own - vec3(dot(own, vec3(0.2126, 0.7152, 0.0722)))) * haze * uAirKeep;
    gl_FragColor.rgb = max(hazedColour, 0.0);
  }
#endif`,
    );
}

/** A material that only needs the haze. */
export function hazed(material, key = 'hazed') {
  material.onBeforeCompile = aerial;
  material.customProgramCacheKey = () => key;
  return material;
}

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SKY_FRAG = /* glsl */ `
uniform vec3 uType[5];
uniform vec3 uTree[5];
uniform vec3 uZenith;
uniform vec3 uBelow;
uniform vec3 uGlow;
uniform float uGlowAz;
uniform float uLift;
uniform vec3 uCloudLit;
uniform vec3 uCloudShade;
uniform sampler2D tCloud;
uniform float uCloud;
uniform float uWindTime;
varying vec3 vDir;

vec3 byElevation(vec3 c[5], float el) {
  vec3 r = mix(c[0], c[1], clamp(el / 2.0, 0.0, 1.0));
  r = mix(r, c[2], clamp((el - 2.0) / 2.0, 0.0, 1.0));
  r = mix(r, c[3], clamp((el - 4.0) / 6.0, 0.0, 1.0));
  r = mix(r, c[4], clamp((el - 10.0) / 10.0, 0.0, 1.0));
  return mix(r, uZenith, smoothstep(20.0, 60.0, el));
}

void main() {
  vec3 d = normalize(vDir);
  float el = degrees(asin(clamp(d.y, -1.0, 1.0)));
  float az = degrees(atan(d.x, -d.z)); // 0 straight ahead at the front view, positive to the right
  float side = smoothstep(-26.0, 6.0, az) * (1.0 - smoothstep(38.0, 105.0, az));
  float hz = el - uLift; // the horizon's bands
  vec3 c = mix(byElevation(uType, hz), byElevation(uTree, hz), side);

  // the afterglow low behind the tree, and its faint bloom up the sky
  vec2 g = vec2((az - uGlowAz) / 15.0, (hz - 0.8) / 1.5);
  c = mix(c, uGlow, exp(-dot(g, g)) * 0.92);
  vec2 wide = g * vec2(0.45, 0.28);
  c += (uGlow - c) * exp(-dot(wide, wide)) * 0.07;

  // painted bands of cloud, brushed across the sky; quieter behind the words
  if (el > 0.4 && el < 32.0) {
    float u = az / 66.0 + 0.37 + uWindTime * 0.00035;
    float v = clamp((el - 1.2) / 21.0, 0.0, 1.0);
    float paint = texture2D(tCloud, vec2(u, v)).r;
    float fine = texture2D(tCloud, vec2(u * 2.13 + 0.41, clamp(v * 1.7 - 0.18, 0.0, 1.0))).r;
    float body = paint * 0.78 + fine * 0.22;
    float calm = mix(0.52, 1.0, max(smoothstep(-30.0, -6.0, az), smoothstep(15.0, 19.0, el)));
    float cover = smoothstep(0.43, 0.7, body) * smoothstep(0.7, 2.6, el) * (1.0 - smoothstep(19.0, 30.0, el)) * uCloud * calm;
    vec3 cloudColour = mix(uCloudShade, uCloudLit, smoothstep(0.6, 0.9, body));
    float near = exp(-pow((az - uGlowAz) / 26.0, 2.0)) * (1.0 - smoothstep(1.0, 6.5, el));
    cloudColour = mix(cloudColour, uGlow, near * smoothstep(0.55, 0.85, body) * 0.7);
    c = mix(c, cloudColour, cover);
  }
  c = mix(c, uBelow, smoothstep(-0.2, -2.6, el));
  gl_FragColor = vec4(c, 1.0);
}`;

/** Soft streaks until the painted bands arrive (and instead of them if they do not). */
function streaks(w = 256, h = 128) {
  const data = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const band = Math.sin(j * 0.21 + Math.sin(i * 0.049) * 1.7) * Math.sin(j * 0.073 + 1.9);
      const n = unit(i >> 3, j >> 1, 41) * 0.16;
      const c = Math.round(Math.max(0, Math.min(1, 0.46 + band * 0.26 + n)) * 255);
      data.set([c, c, c, 255], (j * w + i) * 4);
    }
  }
  const t = new DataTexture(data, w, h, RGBAFormat);
  t.wrapS = MirroredRepeatWrapping;
  t.wrapT = ClampToEdgeWrapping;
  t.magFilter = t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

function skyMaterial(look, clouds) {
  const c = (hex) => ({ value: shown(hex) });
  const list = (hexes) => ({ value: hexes.map(shown) });
  const s = look.sky;
  return new ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: BackSide,
    depthWrite: false,
    uniforms: {
      uType: list(s.type),
      uTree: list(s.tree),
      uZenith: c(s.zenith),
      uBelow: c(s.below),
      uGlow: c(s.glow),
      uGlowAz: { value: s.glowAz },
      uLift: { value: s.lift ?? 0 },
      uCloudLit: c(s.cloudLit),
      uCloudShade: c(s.cloudShade),
      tCloud: clouds,
      uCloud: { value: s.cloud },
      uWindTime: uniforms.uWindTime,
    },
  });
}

/** The sky dome, which travels with the camera. Returns { mesh, clouds: the shared painted-cloud uniform }. */
export function createSky(look, painted = null) {
  const clouds = { value: painted ?? streaks() };
  const mesh = new Mesh(new SphereGeometry(380, 64, 32), skyMaterial(look, clouds));
  mesh.frustumCulled = false;
  mesh.renderOrder = -500;
  return { mesh, clouds };
}

/** Light from the sky itself, for every physically based material: rendered once from the sky shader. */
export function skyProbe(renderer, look, clouds) {
  const scene = new Scene();
  const dome = new Mesh(new SphereGeometry(380, 48, 24), skyMaterial(look, clouds));
  scene.add(dome);
  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.02, 1, 500);
  pmrem.dispose();
  dome.geometry.dispose();
  dome.material.dispose();
  return target;
}

export function createLights(look, quality) {
  const dir = sunDirection(look.rim);
  const rim = new DirectionalLight(look.rim.colour, look.rim.intensity);
  rim.castShadow = true;
  rim.shadow.mapSize.set(quality.shadow, quality.shadow);
  rim.shadow.radius = look.rim.shadowRadius;
  rim.shadow.bias = -0.0006;
  rim.shadow.normalBias = 0.022;
  const fill = new HemisphereLight(look.fill.sky, look.fill.ground, look.fill.intensity);
  const key = new SpotLight(look.key.colour, look.key.intensity, look.key.range ?? 0, look.key.angle * DEG, look.key.penumbra, 2);
  if (quality.keyShadow) {
    key.castShadow = true;
    key.shadow.mapSize.set(quality.keyShadow, quality.keyShadow);
    key.shadow.radius = 3.5;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.03;
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 40;
  }
  for (const light of [rim, fill, key]) light.layers.enableAll();

  /** The key keeps its place beside the lens as it orbits; `k` 0..1 lets its light climb the trunk; `at`: [x, z] of what it lights. */
  function turn(yaw, k = 1, at = [0, 0]) {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const [x, y, z] = look.key.from;
    key.position.set(at[0] + x * c + z * s, y, at[1] - x * s + z * c);
    const [tx, ty, tz] = look.key.to;
    key.target.position.set(at[0] + tx, 0.35 + (ty - 0.35) * k, at[1] + tz);
    key.target.updateMatrixWorld();
    key.intensity = look.key.intensity * (0.12 + 0.88 * k);
  }
  turn(0);

  /** Fits the sun's shadow map to the tree (a box in world units) and to the shadow it lays on the ground. */
  function fit(min, max) {
    const centre = new Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    const points = [];
    for (let k = 0; k < 8; k++) {
      const p = new Vector3(k & 1 ? max[0] : min[0], k & 2 ? max[1] : min[1], k & 4 ? max[2] : min[2]);
      points.push(p);
      const t = Math.max(p.y, 0) / Math.max(dir.y, 0.08);
      const g = p.clone().addScaledVector(dir, -t);
      const off = g.clone().sub(centre);
      off.y = 0;
      if (off.length() > 16) off.setLength(16);
      points.push(new Vector3(centre.x + off.x, 0, centre.z + off.z));
    }
    const box = new Box3().setFromPoints(points);
    const mid = box.getCenter(new Vector3());
    const z = dir.clone();
    const x = new Vector3(0, 1, 0).cross(z).normalize();
    const y = z.clone().cross(x);
    let ex = 0;
    let ey = 0;
    let ez = 0;
    for (const p of points) {
      const q = p.clone().sub(mid);
      ex = Math.max(ex, Math.abs(q.dot(x)));
      ey = Math.max(ey, Math.abs(q.dot(y)));
      ez = Math.max(ez, Math.abs(q.dot(z)));
    }
    rim.position.copy(mid).addScaledVector(dir, ez + 8);
    rim.target.position.copy(mid);
    rim.target.updateMatrixWorld();
    const cam = rim.shadow.camera;
    cam.left = -ex - 0.4;
    cam.right = ex + 0.4;
    cam.top = ey + 0.4;
    cam.bottom = -ey - 0.4;
    cam.near = 1;
    cam.far = ez * 2 + 18;
    cam.updateProjectionMatrix();
  }

  return { rim, fill, key, dir, fit, turn };
}
