// Materials of the tree, built on three's physically based material so that the lights, their shadows, the sky's
// light and the haze come for free; the shader is extended for the things only this tree does: wind that moves wood,
// blossom and leaf together, growth along the limbs, light coming through petals and leaves, blossom shaded by the
// crown around it, and bark coloured from its painted grain, with lichen on the side away from the lantern.
// The shadow pass gets the same vertex motion, so shadows move with what casts them.
import { MeshStandardMaterial, MeshDepthMaterial, RGBADepthPacking, DoubleSide, Color, DataTexture, RGBAFormat, Vector3 } from 'three';
import { uniforms, windGlsl } from './shared.js';
import { aerial } from './atmosphere.js';

const woodVertex = /* glsl */ `
  vec3 transformed = vec3(position);
  float gk = aGrow.y > aGrow.x ? easeOut((uGrowTime - aGrow.x) / (aGrow.y - aGrow.x)) : 1.0;
  transformed = mix(aCentre, transformed, gk);
  transformed += swayAt(aCentre);
`;

// an instanced part (flower, bud, leaf): pops open at its time, rides the wind of its place, flutters a little
const partVertex = (flutter) => /* glsl */ `
  float gk = aStart < 0.0 ? 1.0 : easeOut((uGrowTime - aStart) / 380.0);
  vec3 transformed = vec3(position) * (aStart >= 0.0 && uGrowTime < aStart ? 0.0 : mix(0.35, 1.0, gk));
  float fl = sin(uWindTime * 2.6 + aPhase + position.x * 3.0) * ${flutter} * uWind;
  transformed.z += fl * length(position.xy);
  vec3 origin = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 push = swayAt(origin);
  transformed += transpose(mat3(instanceMatrix)) * push / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz);
`;

const srgb = /* glsl */ `vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }`;

const through = /* glsl */ `
uniform vec3 uSunView;
uniform vec3 uSunColor;
uniform float uThrough;
vec3 lightThrough(vec3 colour, vec3 n, vec3 view) {
  float back = max(dot(-n, uSunView), 0.0);
  float halo = pow(max(dot(-view, uSunView), 0.0), 3.0);
  return colour * uSunColor * (back * 0.7 + halo * 0.85 + 0.05) * uThrough;
}
`;

function extend(material, key, { vertexHead, begin, fragmentHead = '', colour = '', emissive = '', extra = {} }) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, extra);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${windGlsl}\n${vertexHead}`).replace('#include <begin_vertex>', begin);
    if (fragmentHead) shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${fragmentHead}`);
    if (colour) shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', colour);
    if (emissive) shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${emissive}`);
    aerial(shader);
  };
  material.customProgramCacheKey = () => key;
  return material;
}

function depthFor(key, vertexHead, begin) {
  return extend(new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide }), `${key}-depth`, { vertexHead, begin });
}

const woodHead = /* glsl */ `
attribute vec3 aCentre;
attribute vec2 aGrow;
attribute vec3 aWood;
varying vec3 vWood;
varying vec3 vWorldN;
varying vec3 vWorldP;
`;

/** Bark: its painted grain mapped to the colours of the blue hour, age in the young wood, lichen on the shade side. */
export function barkMaterial({ map, normalMap, deep = '#1f1a1f', mid = '#4b352c', pale = '#8c6a52', moss = '#6d8f7c', roughness = 0.82 }) {
  const m = new MeshStandardMaterial({ map, normalMap, roughness, metalness: 0 });
  m.normalScale.set(2.4, 2.4);
  extend(m, 'bark', {
    vertexHead: woodHead,
    begin: `${woodVertex}
  vWood = aWood;
  vWorldN = normalize(mat3(modelMatrix) * normal);
  vWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
    fragmentHead: /* glsl */ `
uniform vec3 uDeep;
uniform vec3 uMidBark;
uniform vec3 uPale;
uniform vec3 uMoss;
uniform vec3 uLichenDir;
varying vec3 vWood;
varying vec3 vWorldN;
varying vec3 vWorldP;
float h13(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.71))) * 43758.55); }
float n3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h13(i), h13(i + vec3(1,0,0)), f.x), mix(h13(i + vec3(0,1,0)), h13(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h13(i + vec3(0,0,1)), h13(i + vec3(1,0,1)), f.x), mix(h13(i + vec3(0,1,1)), h13(i + vec3(1,1,1)), f.x), f.y), f.z);
}`,
    colour: /* glsl */ `
  vec3 grain = diffuseColor.rgb;
  float l = pow(clamp(dot(grain, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0), 0.4545);
  vec3 bark = mix(uDeep * 0.72, uMidBark, smoothstep(0.22, 0.45, l));
  bark = mix(bark, uPale * 1.25, smoothstep(0.47, 0.72, l));
  bark = mix(bark, bark * vec3(1.2, 0.9, 0.84), (1.0 - vWood.x) * 0.65);
  bark *= mix(0.82, 1.18, vWood.z) * vWood.y;
  float patchy = n3(vWorldP * 2.7) * 0.65 + n3(vWorldP * 9.5) * 0.35;
  float shadeSide = smoothstep(-0.15, 0.6, dot(vWorldN, uLichenDir));
  float sage = smoothstep(0.004, 0.05, grain.g - grain.r);
  float lichen = clamp(sage * 0.9 + smoothstep(0.56, 0.74, patchy) * shadeSide, 0.0, 1.0) * smoothstep(0.15, 0.8, vWood.x);
  bark = mix(bark, uMoss * (0.55 + 0.85 * l), lichen * 0.82);
  diffuseColor.rgb = bark;`,
    emissive: 'totalEmissiveRadiance += vec3(0.012, 0.07, 0.13) * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5) * (0.35 + 0.65 * smoothstep(0.0, 0.7, dot(vWorldN, uLichenDir)));',
    extra: {
      uDeep: { value: new Color(deep) },
      uMidBark: { value: new Color(mid) },
      uPale: { value: new Color(pale) },
      uMoss: { value: new Color(moss) },
      uLichenDir: { value: new Vector3(0.7, 0.45, -0.55).normalize() },
    },
  });
  return { material: m, depth: depthFor('bark', woodHead, woodVertex) };
}

/** Raffia and the cut face: colour per vertex, with a fibre texture. */
export function fibreMaterial({ map, normalMap, roughness = 0.62 }) {
  const head = /* glsl */ `
attribute vec3 aCentre;
attribute vec2 aGrow;
attribute vec3 aTone;
varying vec3 vTone;
`;
  const m = new MeshStandardMaterial({ map, normalMap, roughness, metalness: 0, side: DoubleSide });
  extend(m, 'fibre', {
    vertexHead: head,
    begin: `${woodVertex}\n  vTone = aTone;`,
    fragmentHead: `varying vec3 vTone;\n${srgb}`,
    colour: 'diffuseColor.rgb = (0.45 + diffuseColor.rgb * 1.15) * lin(vTone);',
    emissive: 'totalEmissiveRadiance += lin(vTone) * 0.03;',
  });
  return { material: m, depth: depthFor('fibre', head, woodVertex) };
}

const partHead = () => /* glsl */ `
attribute vec3 aPart;
attribute vec3 aBase;
attribute vec3 aHeart;
attribute float aStart;
attribute float aPhase;
attribute float aShade;
varying vec3 vPart;
varying vec3 vBase;
varying vec3 vHeart;
varying float vPhase;
varying float vShade;
`;
const keep = '\n  vPart = aPart; vBase = aBase; vHeart = aHeart; vPhase = aPhase; vShade = aShade;';
const partVaryings = `varying vec3 vPart;\nvarying vec3 vBase;\nvarying vec3 vHeart;\nvarying float vPhase;\nvarying float vShade;\n${srgb}\n${through}`;

/** A white pixel until a painted texture arrives. */
export function blank() {
  const t = new DataTexture(new Uint8Array([218, 218, 218, 255]), 1, 1, RGBAFormat);
  t.needsUpdate = true;
  return t;
}

/** Petals: deeper at the heart, pale at the tip, painted veins, light through the thin edge; stamens and anthers. */
export function petalMaterial({ roughness = 0.62, transmit = 0.55, pale = 0.2, stamen = '#f0b443' } = {}) {
  const m = new MeshStandardMaterial({ roughness, metalness: 0, side: DoubleSide });
  const painted = { value: blank() };
  extend(m, 'petal', {
    vertexHead: partHead(),
    begin: partVertex('0.04') + keep,
    fragmentHead: partVaryings + '\nuniform float uPale;\nuniform sampler2D tPetal;\nuniform vec3 uStamen;\nvec3 petalColour;\nfloat petalThin;',
    colour: /* glsl */ `
  vec3 base = lin(vBase);
  vec3 heart = lin(vHeart);
  petalThin = 0.0;
  if (vPart.y < 0.5) {
    float u = vPart.x;
    float v = vPart.z;
    float paint = texture2D(tPetal, vec2(0.5 + v * 0.44, 0.05 + u * 0.9)).r;
    vec3 deep = mix(base, heart, 0.22) * 0.86;
    vec3 light = mix(base, vec3(0.96, 0.93, 0.88), uPale);
    petalColour = mix(deep, light, smoothstep(0.06, 0.74, u));
    petalColour = mix(petalColour, heart, (1.0 - smoothstep(0.07, 0.34, u)) * 0.82);
    petalColour *= mix(0.68, 1.1, smoothstep(0.55, 0.93, paint));
    petalColour *= 1.0 - 0.2 * smoothstep(0.5, 1.0, abs(v)) * (1.0 - u * 0.5); // each petal shades its neighbour's edge
    petalThin = smoothstep(0.55, 1.0, max(abs(v), u));
  } else if (vPart.y < 1.5) {
    petalColour = mix(heart, vec3(0.85, 0.8, 0.55), vPart.x);
  } else {
    petalColour = uStamen;
  }
  petalColour *= vShade;
  diffuseColor.rgb = petalColour;`,
    // the evening sky fills the side the lantern does not reach with its own cool light
    emissive: 'totalEmissiveRadiance += lightThrough(petalColour, normal, normalize(vViewPosition)) * (0.7 + 0.5 * petalThin) + petalColour * vec3(0.022, 0.062, 0.13) * (0.45 + 0.55 * vShade);',
    extra: { uThrough: { value: transmit }, uPale: { value: pale }, tPetal: painted, uStamen: { value: new Color(stamen) } },
  });
  return { material: m, depth: depthFor('petal', partHead(), partVertex('0.04') + keep), painted };
}

export function budMaterial({ roughness = 0.58, transmit = 0.35, calyx = '#6a3b2c' } = {}) {
  const m = new MeshStandardMaterial({ roughness, metalness: 0 });
  extend(m, 'bud', {
    vertexHead: partHead(),
    begin: partVertex('0.0') + keep,
    fragmentHead: partVaryings + '\nuniform vec3 uCalyx;\nvec3 budColour;',
    colour: 'budColour = (vPart.y > 1.5 ? uCalyx : mix(lin(vBase) * 0.82, lin(vBase) * 1.06, smoothstep(0.3, 0.9, vPart.x))) * mix(1.0, vShade, 0.6); diffuseColor.rgb = budColour;',
    emissive: 'totalEmissiveRadiance += lightThrough(budColour, normal, normalize(vViewPosition)) * 0.9 + budColour * vec3(0.04, 0.09, 0.17);',
    extra: { uThrough: { value: transmit }, uCalyx: { value: new Color(calyx) } },
  });
  return { material: m, depth: depthFor('bud', partHead(), partVertex('0.0') + keep) };
}

/** Leaves: serrated, a pale midrib and side veins, a little gloss, light through them. */
export function leafMaterial({ roughness = 0.52, transmit = 0.35, lit = '#b4c650', shade = '#2a5249' } = {}) {
  const m = new MeshStandardMaterial({ roughness, metalness: 0, side: DoubleSide });
  extend(m, 'leaf', {
    vertexHead: partHead(),
    begin: partVertex('0.08') + keep,
    fragmentHead: partVaryings + '\nuniform vec3 uLit;\nuniform vec3 uShadeLeaf;\nvec3 leafColour;',
    colour: /* glsl */ `
  vec3 own = lin(vBase);
  float mixIn = 0.5 + 0.5 * sin(vPhase * 3.0);
  leafColour = mix(mix(own, uShadeLeaf, 0.45), mix(own, uLit, 0.6), mixIn);
  float rib = 1.0 - smoothstep(0.015, 0.09, abs(vPart.y));
  float veins = smoothstep(0.82, 1.0, sin((vPart.x * 9.0 - abs(vPart.y) * 4.2) * 3.14159)) * (1.0 - rib);
  leafColour *= 0.8 + 0.2 * vPart.x - 0.12 * smoothstep(0.55, 1.0, abs(vPart.y));
  leafColour = mix(leafColour, leafColour * 1.8 + vec3(0.03), rib * 0.65 + veins * 0.22);
  leafColour *= vShade;
  diffuseColor.rgb = leafColour;`,
    emissive: 'totalEmissiveRadiance += lightThrough(leafColour * vec3(1.2, 1.35, 0.55), normal, normalize(vViewPosition));',
    extra: { uThrough: { value: transmit }, uLit: { value: new Color(lit) }, uShadeLeaf: { value: new Color(shade) } },
  });
  return { material: m, depth: depthFor('leaf', partHead(), partVertex('0.08') + keep) };
}
