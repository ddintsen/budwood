// The keeper in the scene: each pose of the approved sheet as a shallow relief standing on the ground. The depth and
// the normals come from scripts/keeper.mjs; the paint keeps its own light, and the scene adds gently to it: the cool
// sky, the low sun, the lantern. He casts the sun's shadow, has a soft dark where his boots meet the earth, breathes,
// and turns a little toward the cutting, never so far from the lens that the relief reads flat. All of it is still
// under reduced motion.
import { AdditiveBlending, Color, DoubleSide, Group, Mesh, MeshLambertMaterial, NoColorSpace, PlaneGeometry, ShaderMaterial, SRGBColorSpace, TextureLoader, Vector2, Vector3 } from 'three';
import { swell } from './land.js';
import { aerial } from './atmosphere.js';
import { KEEPER_DEEPEST, KEEPER_POSES, KEEPER_UPRIGHT, keeperFormUrl, keeperUrl } from '../story/keeper-poses.js';

/** How tall he stands upright, in world units: about a fifth of a grown tree. */
export const KEEPER_HEIGHT = 2.3;
const PX = KEEPER_HEIGHT / KEEPER_UPRIGHT; // world units per pixel of the sheet
const RELIEF = 0.9; // share of the mapped depth that the mesh takes
const TURN = 0.2; // how far he turns from the lens toward what he is looking at, rad
const LIMIT = 0.3; // and never further than this (17 degrees)

const SWAY = /* glsl */ `
#include <displacementmap_vertex>
{
  float breath = sin(uTime * 1.55) * uAlive;
  float chest = smoothstep(0.12, 0.45, uv.y) * (1.0 - smoothstep(0.72, 0.98, uv.y));
  transformed.y += breath * 0.008 * smoothstep(0.1, 0.6, uv.y);
  transformed.x *= 1.0 + breath * 0.007 * chest;
  transformed.z += breath * 0.014 * chest;
  // the lantern swings a little under the hand
  vec2 q = (uv - uLamp) * uSize;
  float held = uHeld * (1.0 - smoothstep(28.0, 54.0, length(q * vec2(1.0, 0.82))));
  float a = sin(uTime * 1.9) * 0.075 * uAlive;
  vec2 hung = q - vec2(0.0, 54.0);
  transformed.xy += (vec2(cos(a) * hung.x - sin(a) * hung.y, sin(a) * hung.x + cos(a) * hung.y) - hung) * held * uPx;
}
vTan = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));
vBit = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
vFace = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));`;

// The last pass of the picture takes a small toe off every colour before it grades; `untoe` puts it back so that the
// paint arrives as it was painted. The scene's light is added under a soft ceiling, so nothing is lit twice.
const SHADE = /* glsl */ `
vec3 art = diffuseColor.rgb;
vec3 painted = art * mix(vec3(0.46, 0.55, 0.66), vec3(1.0), smoothstep(0.0, 0.22, vMapUv.y));
painted *= mix(vec3(1.0), vec3(0.84, 0.93, 1.07), smoothstep(0.5, 1.0, vMapUv.y) * 0.55);
vec3 more = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * 0.5;
more = more / (1.0 + more / (art * 0.62 + 0.0001));
vec3 colour = painted * 0.8 * uGain + more;
float atLamp = uHeld * (1.0 - smoothstep(0.45, 1.0, length((vMapUv - uLamp) * uSize) / 34.0));
float flame = smoothstep(0.5, 0.85, art.r) * smoothstep(0.24, 0.62, art.g) * (1.0 - smoothstep(0.4, 0.8, art.b));
colour += art * atLamp * flame * 3.4 * uFlicker;
colour += vec3(1.0, 0.56, 0.2) * atLamp * atLamp * art * 0.5 * uFlicker;
float low = min(colour.r, min(colour.g, colour.b));
vec3 outgoingLight = colour + ((low < 0.04 ? sqrt(low / 6.25) : low + 0.04) - low);`;

function skin(art, form, own) {
  const m = new MeshLambertMaterial({ map: art, displacementMap: form, displacementScale: KEEPER_DEEPEST * PX * RELIEF, transparent: true, alphaTest: 0.08 });
  m.shadowSide = DoubleSide;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own, { uForm: { value: form } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uAlive;\nuniform float uHeld;\nuniform float uPx;\nuniform vec2 uLamp;\nuniform vec2 uSize;\nvarying vec3 vTan;\nvarying vec3 vBit;\nvarying vec3 vFace;')
      .replace('#include <displacementmap_vertex>', SWAY);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uForm;\nuniform float uGain;\nuniform float uHeld;\nuniform float uFlicker;\nuniform vec2 uLamp;\nuniform vec2 uSize;\nvarying vec3 vTan;\nvarying vec3 vBit;\nvarying vec3 vFace;')
      .replace('#include <normal_fragment_maps>', '{\n  vec2 lean = texture2D(uForm, vMapUv).gb * 2.0 - 1.0;\n  normal = normalize(vTan * lean.x + vBit * lean.y + vFace * sqrt(max(1.0 - dot(lean, lean), 0.05)));\n}')
      .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', SHADE);
    aerial(shader);
  };
  m.customProgramCacheKey = () => 'keeper';
  return m;
}

const FLAT_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const CONTACT = /* glsl */ `
uniform float uOpacity;
varying vec2 vUv;
void main() {
  float d = length((vUv - 0.5) * 2.0);
  gl_FragColor = vec4(0.0015, 0.0045, 0.008, (1.0 - smoothstep(0.1, 1.0, d)) * 0.84 * uOpacity);
}`;

const HALO = /* glsl */ `
uniform float uOpacity;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float a = (exp(-d * d * 20.0) * 0.34 + exp(-d * d * 3.4) * 0.085) * (1.0 - smoothstep(0.75, 1.0, d));
  gl_FragColor = vec4(vec3(1.0, 0.46, 0.13) * a * uOpacity, 1.0);
}`;

/**
 * All five poses. Returns { group, ready (a promise), show(name, { at: [x, z], opacity, gain, bob, eye, time, alive,
 * flicker }), hideAll(), lantern(name) -> world position of that pose's flame or null, dispose }.
 */
export function createKeeper() {
  const group = new Group();
  const loader = new TextureLoader();
  const owned = [];
  const poses = {};
  const waiting = [];
  const load = (url, colourSpace) => {
    let texture;
    waiting.push(new Promise((done) => (texture = loader.load(url, done, undefined, done))));
    texture.colorSpace = colourSpace;
    texture.anisotropy = 4;
    owned.push(texture);
    return texture;
  };
  for (const [name, p] of Object.entries(KEEPER_POSES)) {
    const w = p.w * PX;
    const h = p.h * PX;
    const art = load(keeperUrl(name), SRGBColorSpace);
    const form = load(keeperFormUrl(name), NoColorSpace);
    const lamp = p.lantern ? [p.lantern[0] / p.w, 1 - p.lantern[1] / p.h] : [-9, -9];
    const own = { uTime: { value: 0 }, uAlive: { value: 0 }, uHeld: { value: p.lantern ? 1 : 0 }, uPx: { value: PX }, uLamp: { value: new Vector2(...lamp) }, uSize: { value: new Vector2(p.w, p.h) }, uGain: { value: 1 }, uFlicker: { value: 1 } };
    const body = skin(art, form, own);
    // the plane is placed so that the middle of his feet is the origin of the pose
    const geometry = new PlaneGeometry(w, h, 56, 104).translate((p.w / 2 - p.foot[0]) * PX, (p.foot[1] - p.h / 2) * PX, 0);
    const mesh = new Mesh(geometry, body);
    mesh.castShadow = true;
    mesh.renderOrder = 6;
    mesh.frustumCulled = false;
    const stance = Math.max(p.stance * PX, 0.6);
    const contact = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new ShaderMaterial({ vertexShader: FLAT_VERT, fragmentShader: CONTACT, transparent: true, depthWrite: false, uniforms: { uOpacity: { value: 1 } } }));
    contact.scale.set(stance * 1.5, 1, 0.78);
    contact.position.set(0, 0.035, 0.1);
    contact.renderOrder = 3;
    const g = new Group();
    g.add(contact, mesh);
    owned.push(geometry, body, contact.geometry, contact.material);
    let halo = null;
    let flame = null;
    if (p.lantern) {
      flame = new Vector3((p.lantern[0] - p.foot[0]) * PX, (p.foot[1] - p.lantern[1]) * PX, 78 * PX * RELIEF);
      halo = new Mesh(new PlaneGeometry(1.3, 1.3), new ShaderMaterial({ vertexShader: FLAT_VERT, fragmentShader: HALO, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uOpacity: { value: 1 } } }));
      halo.position.copy(flame).z += 0.09;
      halo.renderOrder = 8;
      g.add(halo);
      owned.push(halo.geometry, halo.material);
    }
    g.visible = false;
    group.add(g);
    poses[name] = { g, mesh, body, own, contact, halo, flame };
  }
  return {
    group,
    ready: Promise.all(waiting),
    show(name, { at, opacity = 1, gain = 1, bob = 0, eye, time = 0, alive = 0, flicker = 1 }) {
      const p = poses[name];
      p.g.visible = opacity > 0.003;
      p.g.position.set(at[0], swell(at[0], at[1]) + 0.012 + bob, at[1]);
      const toLens = eye ? Math.atan2(eye[0] - at[0], eye[2] - at[1]) : 0;
      const turn = TURN + Math.sin(time * 0.37) * 0.045 * alive;
      p.g.rotation.y = Math.min(Math.max(toLens + turn, toLens - LIMIT), toLens + LIMIT);
      p.body.opacity = opacity;
      p.mesh.castShadow = opacity > 0.6;
      p.contact.material.uniforms.uOpacity.value = opacity;
      if (p.halo) p.halo.material.uniforms.uOpacity.value = opacity * flicker;
      p.own.uGain.value = gain;
      p.own.uTime.value = time;
      p.own.uAlive.value = alive;
      p.own.uFlicker.value = flicker;
    },
    hideAll() {
      for (const p of Object.values(poses)) p.g.visible = false;
    },
    /** The world position of the flame he carries in this pose, or null. */
    lantern(name) {
      const p = poses[name];
      return p.flame ? p.flame.clone().applyEuler(p.g.rotation).add(p.g.position) : null;
    },
    dispose() {
      owned.forEach((o) => o.dispose());
    },
  };
}
