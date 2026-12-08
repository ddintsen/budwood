// The lantern and the grower's bench. The lantern stands on the ground at the foot of the tree: the one warm light of
// the blue hour, with its flame and halo (its pool and the trunk's shadow in it are land.js). The bench stands to the
// right on its four legs with a coil of raffia and a closed grafting knife; it is placed in the lens's own space
// (engine.js), so it holds still on the page while the tree turns. Made from plain forms and textures computed here;
// nothing is downloaded.
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  Shape,
  ShaderMaterial,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { LOOK } from './look.js';
import { maps, periodic, fibreMaps } from './textures.js';
import { unit } from './depth.js';

/**
 * Camera space, world units: how far the bench stands, its middle, size and tilt toward the lens. Its feet are on the
 * ground (the level lens is EYE above it), so the whole of it is in the frame. Upright screens have no bench: the
 * lantern at the roots and the lit grass hold their lower third.
 */
const EYE = 2.44;
const BENCH = { far: 14.8, x: 3.34, width: 2.7, depth: 1.05, height: 1.0, tilt: 0.23 };
/** Planks: long grain with a few knots, centred near .8 so the plank's colour comes from the material. */
function plankMaps() {
  const warp = periodic(5, 3, 51);
  const lines = periodic(3, 26, 52);
  const fine = periodic(40, 90, 53);
  const stain = periodic(4, 4, 54);
  const knots = [
    [0.23, 0.31, 0.035],
    [0.71, 0.74, 0.026],
  ];
  return maps(512, 128, 2.4, (u, v) => {
    let w = (warp(u, v) - 0.5) * 0.18;
    for (const [ku, kv, r] of knots) {
      const d = Math.hypot((u - ku) * 4, v - kv) / (r * 4);
      if (d < 3) w += Math.exp(-d * d) * 0.16 * Math.sign(v - kv || 1);
    }
    const g = Math.abs(lines(u, v + w) * 2 - 1);
    const f = fine(u, v + w * 0.5);
    let s = 0.62 + Math.min(g * 1.6, 1) * 0.28 + (f - 0.5) * 0.2 + (stain(u, v) - 0.5) * 0.22;
    for (const [ku, kv, r] of knots) {
      const d = Math.hypot((u - ku) * 4, v - kv) / r;
      if (d < 1.6) s *= 0.45 + 0.55 * Math.min(Math.max(d - 0.6, 0), 1);
    }
    return [Math.min(g * 1.4, 1) * 0.7 + f * 0.3, s];
  });
}

/** A flat ribbon along points (raffia): three vertices across, lying with its face up, twisting a little. */
function ribbonGeometry(points, width, twist = 0.35, seed = 1) {
  const pos = [];
  const uv = [];
  const idx = [];
  let arc = 0;
  const up = new Vector3(0, 1, 0);
  points.forEach((p, i) => {
    const a = points[Math.max(i - 1, 0)];
    const b = points[Math.min(i + 1, points.length - 1)];
    const t = b.clone().sub(a).normalize();
    const side = new Vector3().crossVectors(t, up).normalize();
    const face = new Vector3().crossVectors(side, t).normalize();
    const roll = Math.sin(i * 0.23 + seed * 3) * twist;
    const across = side.clone().multiplyScalar(Math.cos(roll)).addScaledVector(face, Math.sin(roll));
    if (i) arc += p.distanceTo(points[i - 1]);
    const w = (width / 2) * (0.8 + 0.35 * unit(i >> 2, seed, 61));
    for (const s of [-1, 0, 1]) {
      const q = p.clone().addScaledVector(across, s * w).addScaledVector(face, s ? 0 : width * 0.12);
      pos.push(q.x, q.y, q.z);
      uv.push(arc / 0.11, (s + 1) / 2);
    }
    if (i) {
      const k = (i - 1) * 3;
      for (const j of [0, 1]) idx.push(k + j, k + 3 + j, k + j + 1, k + j + 1, k + 3 + j, k + 4 + j);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A soft dark patch on the planks: where a thing stands, or the long shadow it throws away from the flame. */
function shadowMaterial(strength) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uStrength: { value: strength }, uOn: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uStrength; uniform float uOn; varying vec2 vUv; void main() { vec2 q = (vUv - 0.5) * 2.0; float a = 1.0 - smoothstep(0.25, 1.0, length(q)); gl_FragColor = vec4(0.012, 0.01, 0.014, a * uStrength * (0.55 + 0.45 * uOn)); }',
  });
}

const GLASS_VERT = /* glsl */ `
varying vec3 vN;
varying vec3 vV;
varying float vY;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = -mv.xyz;
  vY = position.y;
  gl_Position = projectionMatrix * mv;
}`;

const GLASS_FRAG = /* glsl */ `
uniform vec3 uColour;
uniform float uOn;
varying vec3 vN;
varying vec3 vV;
varying float vY;
void main() {
  float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
  float warm = exp(-pow((vY - 0.235) / 0.085, 2.0));
  float streak = smoothstep(0.55, 0.95, dot(normalize(vN), normalize(vec3(-0.6, 0.2, 0.75))));
  vec3 c = uColour * (rim * 0.55 + warm * 0.5 + 0.05) * uOn + vec3(0.16, 0.28, 0.36) * (rim * 0.25 + streak * 0.12);
  gl_FragColor = vec4(c, 1.0);
}`;

const HALO_FRAG = /* glsl */ `
uniform vec3 uColour;
uniform float uOn;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float a = exp(-d * d * 9.0) * 0.34 + exp(-d * d * 2.6) * 0.07;
  gl_FragColor = vec4(uColour * a * uOn * (1.0 - smoothstep(0.8, 1.0, d)), 1.0);
}`;

const lathe = (points, segments = 28) => new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), segments);

/** The wooden haft of a closed grafting knife, lying flat: waisted for the hand, thicker at the heel. */
function haftGeometry() {
  const s = new Shape();
  s.moveTo(-0.128, -0.012);
  s.bezierCurveTo(-0.13, 0.024, -0.1, 0.033, -0.045, 0.028);
  s.bezierCurveTo(0.03, 0.02, 0.085, 0.032, 0.118, 0.022);
  s.bezierCurveTo(0.136, 0.015, 0.135, -0.014, 0.116, -0.021);
  s.bezierCurveTo(0.064, -0.034, 0.002, -0.014, -0.062, -0.024);
  s.bezierCurveTo(-0.1, -0.031, -0.126, -0.027, -0.128, -0.012);
  return new ExtrudeGeometry(s, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.007, bevelSegments: 3, curveSegments: 14 }).rotateX(-Math.PI / 2);
}

/** The lantern, upright, its foot a little below its base point so it sits on the slope. Returns { group, tick }. */
function lantern(look, power = 1) {
  const g = new Group();
  const brass = new MeshStandardMaterial({ color: new Color(look.table.brass), metalness: 0.85, roughness: 0.36, fog: false });
  const on = { value: 1 };
  const add = (geometry, material, y = 0) => {
    const m = new Mesh(geometry, material);
    m.position.y = y;
    g.add(m);
    return m;
  };
  add(lathe([[0, -0.052], [0.156, -0.052], [0.162, 0.022], [0.132, 0.048], [0.138, 0.074], [0.112, 0.092], [0, 0.092]]), brass);
  add(lathe([[0.15, 0.47], [0.158, 0.49], [0.094, 0.552], [0.046, 0.574], [0.05, 0.61], [0.022, 0.632], [0, 0.638]]), brass);
  add(lathe([[0, 0.47], [0.15, 0.47]]), brass);
  for (const y of [0.093, 0.468]) add(new TorusGeometry(0.134, 0.011, 8, 36).rotateX(Math.PI / 2), brass, y);
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    const post = add(new CylinderGeometry(0.0075, 0.0075, 0.385, 8), brass, 0.28);
    post.position.x = Math.sin(a) * 0.134;
    post.position.z = Math.cos(a) * 0.134;
  }
  add(new TorusGeometry(0.066, 0.0085, 8, 32), brass, 0.69);
  add(new CylinderGeometry(0.036, 0.046, 0.05, 20), brass, 0.115);
  add(new CylinderGeometry(0.004, 0.004, 0.045, 6), new MeshBasicMaterial({ color: new Color('#1a0f0a'), fog: false }), 0.16);
  const flame = add(lathe([[0, 0], [0.019, 0.012], [0.029, 0.036], [0.024, 0.068], [0.012, 0.1], [0, 0.132]], 16), new MeshBasicMaterial({ color: new Color(look.table.flame).multiplyScalar(7), fog: false }), 0.168);
  const heat = add(lathe([[0, -0.006], [0.036, 0.02], [0.044, 0.05], [0.03, 0.095], [0, 0.16]], 16), new MeshBasicMaterial({ color: new Color('#ff9a36').multiplyScalar(1.5), transparent: true, opacity: 0.45, blending: AdditiveBlending, depthWrite: false, fog: false }), 0.162);
  const glass = add(
    lathe([[0.108, 0.095], [0.126, 0.18], [0.131, 0.27], [0.121, 0.38], [0.106, 0.462]], 40),
    new ShaderMaterial({ vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG, uniforms: { uColour: { value: new Color(look.lamp.colour) }, uOn: on }, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }),
  );
  glass.renderOrder = 4;
  const halo = add(
    new PlaneGeometry(1.15, 1.15),
    new ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: HALO_FRAG, uniforms: { uColour: { value: new Color(look.key.colour) }, uOn: on }, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending }),
    0.24,
  );
  halo.renderOrder = 20;
  const light = new PointLight(look.lamp.colour, look.lamp.intensity * power, look.lamp.range, 2);
  light.position.set(0.05, 0.29, 0.12);
  light.layers.enableAll();
  g.add(light);

  /** t in seconds, k 0..1 how far the wick has caught. */
  function tick(t, k) {
    const f = 1 + 0.05 * Math.sin(t * 11.3) * Math.sin(t * 7.1 + 1) + 0.022 * Math.sin(t * 23.7 + 2);
    on.value = k * f;
    light.intensity = look.lamp.intensity * power * k * f;
    flame.visible = heat.visible = k > 0.02;
    flame.scale.set(1 - (f - 1) * 0.5, 0.55 + 0.45 * k + (f - 1) * 1.6, 1 - (f - 1) * 0.5);
    flame.rotation.z = Math.sin(t * 5.3) * 0.045 * (f - 0.95) * 10;
    heat.scale.copy(flame.scale);
    heat.rotation.z = flame.rotation.z;
  }
  return { group: g, tick };
}

/** The lantern standing on the ground at the foot of the tree, with the dark where it touches it. */
export function groundLantern(look = LOOK) {
  const group = new Group();
  const lamp = lantern(look, 2.4);
  lamp.group.scale.setScalar(2.4);
  lamp.group.position.y = 0.12;
  group.add(lamp.group);
  const light = lamp.group.children.find((o) => o.isLight);
  light.distance = 8;
  const foot = new Mesh(new PlaneGeometry(1.1, 0.9).rotateX(-Math.PI / 2), shadowMaterial(0.66));
  foot.position.y = 0.015;
  foot.renderOrder = 2;
  group.add(foot);
  return {
    group,
    tick: lamp.tick,
    dispose() {
      group.traverse((o) => {
        o.geometry?.dispose?.();
        o.material?.dispose?.();
      });
    },
  };
}

/**
 * The bench and its things. Returns { group, setLayout(narrow), tick(seconds, lit), dispose }: the group is placed in
 * camera space by the engine.
 */
export function createTable(look = LOOK) {
  const group = new Group();
  group.matrixAutoUpdate = false;
  const planks = plankMaps();
  const fibre = fibreMaps(128);
  const material = {
    plank: new MeshStandardMaterial({ color: new Color(look.table.plank).multiplyScalar(1.12), map: planks.map, normalMap: planks.normalMap, roughness: 0.58, metalness: 0, fog: false }),
    under: new MeshStandardMaterial({ color: new Color(look.table.deep).multiplyScalar(2.6), map: planks.map, roughness: 0.8, fog: false }),
    raffia: new MeshStandardMaterial({ color: new Color(look.table.raffia), map: fibre.map, normalMap: fibre.normalMap, roughness: 0.6, side: DoubleSide, fog: false }),
    haft: new MeshStandardMaterial({ color: new Color('#8a4f2c'), map: planks.map, roughness: 0.36, fog: false }),
    steel: new MeshStandardMaterial({ color: new Color('#c8c4b8'), metalness: 0.9, roughness: 0.3, fog: false }),
    brass: new MeshStandardMaterial({ color: new Color(look.table.brass), metalness: 0.85, roughness: 0.36, fog: false }),
  };
  let spill = null;
  let narrow = null;
  let owned = [];

  function clear() {
    group.clear();
    spill = null;
    for (const o of owned) {
      o.geometry?.dispose?.();
      if (o.material && !Object.values(material).includes(o.material)) o.material.dispose();
    }
    owned = [];
  }

  function setLayout(isNarrow) {
    if (isNarrow === narrow) return;
    narrow = isNarrow;
    clear();
    if (narrow) return;
    const B = BENCH;
    const ground = -EYE;
    const put = (parent, geometry, mat, x, y, z) => {
      const m = new Mesh(geometry, mat);
      m.position.set(x, y, z);
      parent.add(m);
      owned.push(m);
      return m;
    };
    const bench = new Group();
    bench.position.set(B.x, ground, -B.far);
    group.add(bench);
    const top = new Group();
    top.position.y = B.height;
    top.rotation.x = B.tilt; // the near edge dips, so what lies on the top is seen
    bench.add(top);

    // three planks with narrow gaps, their ends a little uneven, each its own run of grain
    const plank = B.depth / 3;
    for (let k = 0; k < 3; k++) {
      const g = new BoxGeometry(B.width + (unit(k, 3, 71) - 0.5) * 0.09, 0.1, plank - 0.014, 24, 1, 2);
      const p = g.attributes.position;
      const uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        const y = p.getY(i);
        const z = p.getZ(i);
        p.setXYZ(i, x, y + Math.sin(x * 7 + k * 2.1) * 0.003, z + Math.sin(x * 5.3 + k) * 0.004);
        uv.setXY(i, x / 1.9 + k * 0.37, (Math.abs(y) > 0.045 ? z : y) / 0.42 + k * 0.21);
      }
      g.computeVertexNormals();
      put(top, g, material.plank, (unit(k, 5, 71) - 0.5) * 0.04, -0.05, -B.depth / 2 + plank * (k + 0.5));
    }
    // legs down to the grass (the back pair longer, as the top leans), an apron, a stretcher near the ground
    const lean = Math.sin(B.tilt);
    for (const z of [B.depth / 2 - 0.13, -B.depth / 2 + 0.13]) {
      const tall = B.height - z * lean - 0.08;
      for (const x of [-B.width / 2 + 0.17, B.width / 2 - 0.17]) put(bench, new BoxGeometry(0.12, tall, 0.12), material.under, x, tall / 2, z);
      put(bench, new BoxGeometry(B.width - 0.34, 0.12, 0.05), material.under, 0, tall - 0.08, z);
    }
    put(bench, new BoxGeometry(B.width - 0.34, 0.06, 0.07), material.under, 0, 0.26, -B.depth / 2 + 0.13);

    const decal = (parent, x, y, z, w, h, strength, turn = 0) => {
      const m = put(parent, new PlaneGeometry(w, h).rotateX(-Math.PI / 2), shadowMaterial(strength), x, y, z);
      m.rotation.y = turn;
      m.renderOrder = 2;
      return m;
    };
    // the dark where it stands
    decal(bench, 0.18, 0.012, 0.05, B.width * 1.35, B.depth * 2.2, 0.62);
    for (const x of [-B.width / 2 + 0.17, B.width / 2 - 0.17]) for (const z of [B.depth / 2 - 0.13, -B.depth / 2 + 0.13]) decal(bench, x, 0.02, z, 0.42, 0.36, 0.75);

    // a coil of raffia with a loose end that hangs over the edge
    const coil = { x: -0.85, z: 0.06, r: 0.2 };
    decal(top, coil.x + 0.08, 0.002, coil.z, coil.r * 3.2, coil.r * 2.6, 0.5);
    for (let k = 0; k < 6; k++) {
      const points = [];
      const r = coil.r * (1 - k * 0.055 + (unit(k, 8, 73) - 0.5) * 0.08);
      for (let i = 0; i <= 44; i++) {
        const a = (i / 44) * Math.PI * 2 + k * 1.3;
        const wob = 1 + 0.05 * Math.sin(a * 3 + k);
        points.push(new Vector3(coil.x + Math.cos(a) * r * wob, 0.014 + k * 0.016 + 0.006 * Math.sin(a * 2 + k * 2), coil.z + Math.sin(a) * r * wob * 0.86));
      }
      put(top, ribbonGeometry(points, coil.r * 0.22, 0.55, k + 2), material.raffia, 0, 0, 0);
    }
    const tail = new CatmullRomCurve3([
      new Vector3(coil.x + coil.r * 0.7, 0.07, coil.z + coil.r * 0.5),
      new Vector3(coil.x + coil.r * 1.5, 0.02, coil.z + coil.r * 1.1),
      new Vector3(coil.x + coil.r * 1.6, 0.012, coil.z + coil.r * 2.2),
      new Vector3(coil.x + coil.r * 1.7, -0.24, B.depth / 2 + 0.02),
      new Vector3(coil.x + coil.r * 1.55, -0.46, B.depth / 2 + 0.03),
    ]);
    put(top, ribbonGeometry(tail.getPoints(40), coil.r * 0.2, 0.8, 11), material.raffia, 0, 0, 0);

    // the grafting knife, closed: a wooden haft with brass pins and a ferrule, the spine of the blade showing
    const knife = new Group();
    knife.position.set(-0.14, 0.004, 0.16);
    knife.rotation.y = -0.35;
    knife.scale.setScalar(2.1);
    top.add(knife);
    decal(top, -0.1, 0.002, 0.18, 0.7, 0.24, 0.5, -0.35);
    put(knife, haftGeometry(), material.haft, 0, 0.011, 0);
    for (const [x, long] of [[-0.108, 0.03], [0.108, 0.02]]) put(knife, new CylinderGeometry(0.031, 0.031, long, 20).rotateZ(Math.PI / 2), material.brass, x, 0.029, x < 0 ? 0.002 : -0.001).scale.set(1, 0.72, 1.02);
    for (const x of [-0.042, 0.052]) put(knife, new CylinderGeometry(0.0066, 0.0066, 0.006, 12), material.brass, x, 0.055, 0.001);
    put(knife, new BoxGeometry(0.178, 0.012, 0.008), material.steel, 0.006, 0.047, -0.026).rotation.y = 0.045;
    put(knife, new BoxGeometry(0.03, 0.012, 0.007), material.steel, 0.104, 0.047, -0.026).rotation.y = -0.5;

    // the lantern's light reaching the bench from the foot of the tree
    spill = new PointLight(look.lamp.colour, 6.5, 6.5, 2);
    spill.position.set(B.x - 1.8, ground + 2.2, -B.far + 1.3);
    spill.layers.enableAll();
    group.add(spill);
  }
  setLayout(false);

  return {
    group,
    setLayout,
    /** One frame: lit 0..1 while the wick catches. */
    tick(seconds, lit = 1) {
      if (spill) spill.intensity = 6.5 * lit;
    },
    dispose() {
      clear();
      for (const m of Object.values(material)) m.dispose();
      [planks.map, planks.normalMap, fibre.map, fibre.normalMap].forEach((t) => t.dispose());
    },
  };
}

/**
 * The same table standing in the world (the story page): level planks on legs down to the grass, the lit lantern at one
 * end and a coil of raffia at the other. Returns { group, light (the lantern's), tick, dispose }; the origin is on the
 * ground under the middle of the top.
 */
export function standingTable(look = LOOK, { width = 2.3, depth = 0.95, height = 0.9, lanternAt = 0.66 } = {}) {
  const group = new Group();
  const planks = plankMaps();
  const fibre = fibreMaps(128);
  const wood = new MeshStandardMaterial({ color: new Color(look.table.plank).multiplyScalar(1.05), map: planks.map, normalMap: planks.normalMap, roughness: 0.6, fog: false });
  const dark = new MeshStandardMaterial({ color: new Color(look.table.deep).multiplyScalar(1.9), map: planks.map, roughness: 0.82, fog: false });
  const raffia = new MeshStandardMaterial({ color: new Color(look.table.raffia), map: fibre.map, normalMap: fibre.normalMap, roughness: 0.6, side: DoubleSide, fog: false });
  const owned = [];
  const put = (geometry, material, x, y, z) => {
    const m = new Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    owned.push(geometry);
    return m;
  };
  const board = depth / 3;
  for (let k = 0; k < 3; k++) {
    const g = new BoxGeometry(width + (unit(k, 3, 91) - 0.5) * 0.06, 0.09, board - 0.012, 20, 1, 2);
    const uv = g.attributes.uv;
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.9 + k * 0.37, (Math.abs(p.getY(i)) > 0.04 ? p.getZ(i) : p.getY(i)) / 0.42 + k * 0.21);
    put(g, wood, (unit(k, 5, 91) - 0.5) * 0.04, height - 0.045, -depth / 2 + board * (k + 0.5));
  }
  for (const z of [depth / 2 - 0.12, -depth / 2 + 0.12]) put(new BoxGeometry(width - 0.34, 0.11, 0.05), dark, 0, height - 0.15, z);
  for (const x of [-width / 2 + 0.17, width / 2 - 0.17]) {
    for (const z of [depth / 2 - 0.13, -depth / 2 + 0.13]) put(new BoxGeometry(0.1, height - 0.09, 0.1), dark, x, (height - 0.09) / 2, z);
  }
  const lamp = lantern(look);
  lamp.group.scale.setScalar(0.84);
  lamp.group.position.set(lanternAt, height + 0.044, -0.08);
  group.add(lamp.group);
  lamp.group.traverse((o) => o.isMesh && owned.push(o.geometry));
  const light = lamp.group.children.find((o) => o.isLight);
  for (let k = 0; k < 5; k++) {
    const points = [];
    const r = 0.15 * (1 - k * 0.06);
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2 + k * 1.3;
      points.push(new Vector3(-width / 2 + 0.34 + Math.cos(a) * r, height + 0.012 + k * 0.012, 0.08 + Math.sin(a) * r * 0.8));
    }
    put(ribbonGeometry(points, 0.03, 0.55, k + 2), raffia, 0, 0, 0).castShadow = false;
  }
  return {
    group,
    light,
    tick: lamp.tick,
    dispose() {
      owned.forEach((g) => g.dispose?.());
      [wood, dark, raffia].forEach((m) => m.dispose());
      [planks.map, planks.normalMap, fibre.map, fibre.normalMap].forEach((t) => t.dispose());
    },
  };
}
