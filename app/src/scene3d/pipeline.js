// The picture is made in three depths, as a long lens would make it: the far world is drawn small and blurred and
// laid behind; the tree and the ground around it are drawn sharp over it with several samples a pixel; the few things
// very close to the lens are drawn apart, blurred and laid on top. Then the light: bloom, shafts of sun through the
// gaps in the crown, a curve that rolls off highlights and keeps the blossom's own hue, a grade, a vignette, grain.
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  HalfFloatType,
  InstancedMesh,
  LinearFilter,
  Mesh,
  NoBlending,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three';

export const LAYER = { main: 0, far: 1, near: 2 };

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const BLUR = /* glsl */ `
uniform sampler2D tMap;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(tMap, vUv) * 0.227027;
  c += (texture2D(tMap, vUv + uStep * 1.384615) + texture2D(tMap, vUv - uStep * 1.384615)) * 0.316216;
  c += (texture2D(tMap, vUv + uStep * 3.230769) + texture2D(tMap, vUv - uStep * 3.230769)) * 0.070270;
  gl_FragColor = c;
}`;

const BRIGHT = /* glsl */ `
uniform sampler2D tMap;
uniform vec2 uTexel;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tMap, vUv + uTexel * vec2(-0.5, -0.5)).rgb + texture2D(tMap, vUv + uTexel * vec2(0.5, -0.5)).rgb
         + texture2D(tMap, vUv + uTexel * vec2(-0.5, 0.5)).rgb + texture2D(tMap, vUv + uTexel * vec2(0.5, 0.5)).rgb;
  c = min(c * 0.25, vec3(14.0));
  float br = max(c.r, max(c.g, c.b));
  float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  soft = soft * soft / (4.0 * uKnee + 1e-4);
  gl_FragColor = vec4(c * max(soft, br - uThreshold) / max(br, 1e-4), 1.0);
}`;

const DOWN = /* glsl */ `
uniform sampler2D tMap;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec3 s = texture2D(tMap, vUv).rgb * 4.0;
  s += texture2D(tMap, vUv - uTexel).rgb + texture2D(tMap, vUv + uTexel).rgb;
  s += texture2D(tMap, vUv + vec2(uTexel.x, -uTexel.y)).rgb + texture2D(tMap, vUv - vec2(uTexel.x, -uTexel.y)).rgb;
  gl_FragColor = vec4(s / 8.0, 1.0);
}`;

const UP = /* glsl */ `
uniform sampler2D tMap;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec2 h = uTexel;
  vec3 s = texture2D(tMap, vUv + vec2(-h.x * 2.0, 0.0)).rgb + texture2D(tMap, vUv + vec2(h.x * 2.0, 0.0)).rgb;
  s += texture2D(tMap, vUv + vec2(0.0, h.y * 2.0)).rgb + texture2D(tMap, vUv + vec2(0.0, -h.y * 2.0)).rgb;
  s += (texture2D(tMap, vUv + vec2(-h.x, h.y)).rgb + texture2D(tMap, vUv + vec2(h.x, h.y)).rgb
      + texture2D(tMap, vUv + vec2(h.x, -h.y)).rgb + texture2D(tMap, vUv + vec2(-h.x, -h.y)).rgb) * 2.0;
  gl_FragColor = vec4(s / 12.0, 1.0);
}`;

// where the sky shows through (the sharp layer wrote no coverage there) near the sun
const OPEN = /* glsl */ `
uniform sampler2D tMain;
uniform sampler2D tFar;
uniform vec2 uSun;
uniform float uAspect;
varying vec2 vUv;
void main() {
  float open = 1.0 - clamp(texture2D(tMain, vUv).a, 0.0, 1.0);
  vec3 sky = texture2D(tFar, vUv).rgb;
  float lum = dot(sky, vec3(0.299, 0.587, 0.114));
  vec2 d = (vUv - uSun) * vec2(uAspect, 1.0);
  float glow = exp(-dot(d, d) * 0.9);
  gl_FragColor = vec4(vec3(open * smoothstep(0.3, 1.1, lum) * glow), 1.0);
}`;

const RADIAL = /* glsl */ `
uniform sampler2D tMap;
uniform vec2 uSun;
uniform float uReach;
varying vec2 vUv;
void main() {
  vec2 stride = (uSun - vUv) * uReach / 14.0;
  vec2 p = vUv;
  float sum = 0.0;
  float total = 0.0;
  float w = 1.0;
  for (int i = 0; i < 14; i++) {
    sum += texture2D(tMap, p).r * w;
    total += w;
    w *= 0.93;
    p += stride;
  }
  gl_FragColor = vec4(vec3(sum / total), 1.0);
}`;

const FINAL = /* glsl */ `
uniform sampler2D tMain;
uniform sampler2D tBloom;
uniform sampler2D tShafts;
uniform sampler2D tNear;
uniform float uBloom;
uniform float uShafts;
uniform vec3 uShaftColour;
uniform float uExposure;
uniform float uContrast;
uniform float uSaturation;
uniform vec3 uShadows;
uniform vec3 uHighs;
uniform vec3 uFloor;
uniform float uVignette;
uniform float uGrain;
uniform float uSeed;
uniform float uAspect;
uniform vec3 uTint;
uniform float uMist;
uniform float uDrift;
uniform vec3 uMistColour;
varying vec2 vUv;
// Khronos PBR neutral: highlights roll off, hues below them stay what the data says
vec3 neutral(vec3 c) {
  const float start = 0.8 - 0.04;
  const float desat = 0.15;
  float x = min(c.r, min(c.g, c.b));
  c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
  float peak = max(c.r, max(c.g, c.b));
  if (peak < start) return c;
  float d = 1.0 - start;
  float next = 1.0 - d * d / (peak + d - start);
  c *= next / peak;
  float g = 1.0 - 1.0 / (desat * (peak - next) + 1.0);
  return mix(c, vec3(next), g);
}
vec3 toDisplay(vec3 c) { return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, step(c, vec3(0.0031308))); }
float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float soft(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(rnd(i), rnd(i + vec2(1.0, 0.0)), f.x), mix(rnd(i + vec2(0.0, 1.0)), rnd(i + vec2(1.0, 1.0)), f.x), f.y);
}
// billows of cloud: four octaves of soft noise, 0..1
float billow(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * soft(p);
    p = p * 2.03 + 7.1;
    a *= 0.5;
  }
  return s / 0.9375;
}
void main() {
  vec3 c = texture2D(tMain, vUv).rgb;
  c += texture2D(tBloom, vUv).rgb * uBloom;
  c += uShaftColour * texture2D(tShafts, vUv).r * uShafts;
  vec4 n = texture2D(tNear, vUv);
  c = n.rgb + c * (1.0 - n.a);
  c = toDisplay(clamp(neutral(c * uExposure), 0.0, 1.0)) * uTint; // the hour warms or cools the picture
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c += uShadows * (1.0 - smoothstep(0.0, 0.6, l)) + uHighs * smoothstep(0.4, 1.0, l);
  c = mix(vec3(l), c, uSaturation);
  c = (c - 0.5) * uContrast + 0.5;
  c = uFloor + clamp(c, 0.0, 1.0) * (1.0 - uFloor); // the night never goes to black
  // in cloud the lens flies through it (owner, 10 Dec 2026: «не хватает каких-то облаков... летающих, парящих»): banks
  // of cloud come at the lens out of the distance, open round it and pass, four on the way at any time, each lit from
  // above and blue in its shade; their thick billows show first, as wisps crossing the picture, and the haze closes
  // behind them last, so the frame is whole cloud only at the height of the passage
  if (uMist > 0.002) {
    vec2 q0 = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.44);
    vec3 sunlit = min(uMistColour * 1.2 + 0.04, vec3(1.0));
    vec3 shaded = uMistColour * vec3(0.7, 0.78, 0.9);
    float way = uDrift * 0.92;
    float n = floor(way);
    float r = fract(way);
    // the haze behind the banks: never one flat colour
    float far = billow(q0 * 1.3 + vec2(uDrift * 0.03, uDrift * 0.012));
    vec3 cloud = mix(shaded, sunlit, 0.42 + 0.34 * far + 0.16 * vUv.y);
    float cover = smoothstep(0.5, 1.0, uMist);
    for (int k = 0; k < 4; k++) {
      float f = (r + float(k)) * 0.25; // this bank's way from far (0) to the lens (1); k = 3 is the nearest
      float id = n - float(k);
      float z = mix(2.9, 0.3, f * f); // far banks are small, the near one fills the frame
      vec2 p = q0 * z + vec2(id * 7.31, id * 3.17);
      float b = billow(p);
      float top = billow(p + vec2(0.05, 0.2));
      float w = smoothstep(0.0, 0.2, f) * (1.0 - smoothstep(0.78, 1.0, f)); // out of the haze, and thin as it passes
      float d = smoothstep(0.12, 0.78, uMist * 2.2 - (1.0 - b) * 1.15) * w;
      float lit = clamp(0.56 + (b - top) * 3.6, 0.0, 1.0);
      cloud = mix(cloud, mix(shaded, sunlit, lit), d);
      cover += d * (1.0 - cover);
    }
    c = mix(c, cloud, cover);
  }
  vec2 q = (vUv - 0.5) * vec2(min(uAspect, 1.6), 1.0);
  c *= 1.0 - uVignette * (1.0 - 0.75 * uMist) * smoothstep(0.38, 1.02, length(q));
  c += (rnd(gl_FragCoord.xy + uSeed) - 0.5) * uGrain * (1.0 - 0.5 * l);
  gl_FragColor = vec4(c, 1.0);
}`;

function target(w, h, { samples = 0, depth = false } = {}) {
  return new WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: HalfFloatType, magFilter: LinearFilter, minFilter: LinearFilter, depthBuffer: depth, stencilBuffer: false, samples });
}

export function createPipeline(renderer, quality, look) {
  const triangle = new BufferGeometry();
  triangle.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  triangle.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const stage = new Scene();
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new Mesh(triangle);
  quad.frustumCulled = false;
  stage.add(quad);

  const material = (fragmentShader, uniforms, extra = {}) => new ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: NoBlending, ...extra });
  const m = {
    blur: material(BLUR, { tMap: { value: null }, uStep: { value: new Vector2() } }),
    bright: material(BRIGHT, { tMap: { value: null }, uTexel: { value: new Vector2() }, uThreshold: { value: look.light.threshold }, uKnee: { value: look.light.knee } }),
    down: material(DOWN, { tMap: { value: null }, uTexel: { value: new Vector2() } }),
    up: material(UP, { tMap: { value: null }, uTexel: { value: new Vector2() } }, { blending: AdditiveBlending, transparent: true }),
    open: material(OPEN, { tMain: { value: null }, tFar: { value: null }, uSun: { value: new Vector2() }, uAspect: { value: 1 } }),
    radial: material(RADIAL, { tMap: { value: null }, uSun: { value: new Vector2() }, uReach: { value: 0.8 } }),
    final: material(FINAL, {
      tMain: { value: null },
      tBloom: { value: null },
      tShafts: { value: null },
      tNear: { value: null },
      uBloom: { value: look.light.bloom },
      uShafts: { value: 0 },
      uShaftColour: { value: new Color(look.light.shaftColour) },
      uExposure: { value: look.grade.exposure },
      uContrast: { value: look.grade.contrast },
      uSaturation: { value: look.grade.saturation },
      uShadows: { value: new Vector3(...look.grade.shadows) },
      uHighs: { value: new Vector3(...look.grade.highs) },
      uFloor: { value: new Vector3(...[1, 3, 5].map((i) => parseInt(look.grade.floor.slice(i, i + 2), 16) / 255)) },
      uVignette: { value: window.__stillRender ? 0 : look.grade.vignette }, // the still gets its own afterwards, for a usual screen
      uGrain: { value: window.__stillRender ? 0 : look.grade.grain },
      uSeed: { value: 0 },
      uAspect: { value: 1.6 },
      uTint: { value: new Vector3(1, 1, 1) },
      uMist: { value: 0 },
      uDrift: { value: 0 },
      uMistColour: { value: new Vector3(0.81, 0.89, 0.96) },
    }),
  };

  const draw = (mat, to, clear = true) => {
    quad.material = mat;
    renderer.setRenderTarget(to);
    renderer.autoClear = clear;
    renderer.render(stage, flat);
    renderer.autoClear = true;
  };

  let rt = null;
  const size = { w: 1, h: 1, dpr: 1 };
  const focus = { soft: 1 };

  // the blurred far world is the sharp pass's background: drawn first, writing no coverage
  const backdrop = new Mesh(
    triangle,
    new ShaderMaterial({
      uniforms: { tMap: { value: null }, uSize: { value: new Vector2(1, 1) } },
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D tMap; uniform vec2 uSize; void main() { gl_FragColor = vec4(texture2D(tMap, gl_FragCoord.xy / uSize).rgb, 0.0); }',
      depthTest: false,
      depthWrite: false,
    }),
  );
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -1000;

  function release() {
    if (!rt) return;
    for (const t of [rt.far, rt.farB, rt.main, rt.near, rt.nearB, rt.nearS, rt.openA, rt.openB, ...rt.bloom]) t.dispose();
    rt = null;
  }

  function setSize(w, h, dpr) {
    release();
    size.w = Math.round(w * dpr);
    size.h = Math.round(h * dpr);
    size.dpr = dpr;
    const fw = Math.round(size.w * quality.farScale);
    const fh = Math.round(size.h * quality.farScale);
    const bloom = [];
    for (let i = 0, bw = size.w >> 1, bh = size.h >> 1; i < quality.bloomLevels; i++, bw >>= 1, bh >>= 1) bloom.push(target(bw, bh));
    rt = {
      far: target(fw, fh, { depth: true, samples: quality.farSamples }),
      farB: target(fw, fh),
      main: target(size.w, size.h, { depth: true, samples: quality.samples }),
      nearS: target(fw, fh, { depth: true }),
      near: target(fw, fh),
      nearB: target(fw, fh),
      openA: target(size.w >> 2, size.h >> 2),
      openB: target(size.w >> 2, size.h >> 2),
      bloom,
    };
    backdrop.material.uniforms.tMap.value = rt.far.texture;
    backdrop.material.uniforms.uSize.value.set(size.w, size.h);
    m.final.uniforms.uAspect.value = w / h;
    m.open.uniforms.uAspect.value = w / h;
  }

  // blur a layer in place: horizontal into `via`, vertical back into `to`
  function blur(from, via, to, radius) {
    const u = m.blur.uniforms;
    u.tMap.value = from.texture;
    u.uStep.value.set(radius / from.width, 0);
    draw(m.blur, via);
    u.tMap.value = via.texture;
    u.uStep.value.set(0, radius / via.height);
    draw(m.blur, to);
  }

  /** o: { sun: Vector2 (uv) or null, shafts 0..1, seed, shadows (redraw the shadow map), near (has a near layer) } */
  function render(scene, camera, o) {
    if (!rt) return;
    const unit = size.h / 900; // blur radii are given for a 900 px high picture
    renderer.setClearColor(0x000000, 0);
    // the far world, small and soft
    camera.layers.set(LAYER.far);
    renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(rt.far);
    renderer.clear();
    renderer.render(scene, camera);
    if (quality.farBlur && focus.soft > 0.04) {
      const far = look.lens.farBlur * focus.soft * Math.max(unit * quality.farScale * 2, 0.5);
      blur(rt.far, rt.farB, rt.far, far);
      blur(rt.far, rt.farB, rt.far, far * 1.9);
    }
    // the tree and the ground, sharp, over it
    camera.layers.set(LAYER.main);
    renderer.shadowMap.needsUpdate = !!o.shadows;
    renderer.setRenderTarget(rt.main);
    renderer.clear();
    renderer.render(scene, camera);
    // what is very near the lens, soft (not on a phone, which keeps the layer empty)
    if (quality.near) {
      camera.layers.set(LAYER.near);
      renderer.setRenderTarget(rt.nearS);
      renderer.clear();
      if (o.near) renderer.render(scene, camera);
      const near = look.lens.nearBlur * Math.max(unit * quality.farScale * 2, 0.5);
      blur(rt.nearS, rt.nearB, rt.near, near);
      blur(rt.near, rt.nearB, rt.near, near * 1.8);
    }
    camera.layers.set(LAYER.main);
    // bloom
    const b = rt.bloom;
    m.bright.uniforms.tMap.value = rt.main.texture;
    m.bright.uniforms.uTexel.value.set(1 / size.w, 1 / size.h);
    draw(m.bright, b[0]);
    for (let i = 1; i < b.length; i++) {
      m.down.uniforms.tMap.value = b[i - 1].texture;
      m.down.uniforms.uTexel.value.set(1 / b[i - 1].width, 1 / b[i - 1].height);
      draw(m.down, b[i]);
    }
    for (let i = b.length - 1; i > 0; i--) {
      m.up.uniforms.tMap.value = b[i].texture;
      m.up.uniforms.uTexel.value.set(0.5 / b[i].width, 0.5 / b[i].height);
      draw(m.up, b[i - 1], false);
    }
    // shafts of sun
    let shafts = 0;
    if (quality.shafts && o.sun && o.shafts > 0) {
      m.open.uniforms.tMain.value = rt.main.texture;
      m.open.uniforms.tFar.value = rt.far.texture;
      m.open.uniforms.uSun.value.copy(o.sun);
      draw(m.open, rt.openA);
      m.radial.uniforms.uSun.value.copy(o.sun);
      m.radial.uniforms.tMap.value = rt.openA.texture;
      m.radial.uniforms.uReach.value = 0.72;
      draw(m.radial, rt.openB);
      m.radial.uniforms.tMap.value = rt.openB.texture;
      m.radial.uniforms.uReach.value = 0.16;
      draw(m.radial, rt.openA);
      shafts = look.light.shafts * o.shafts;
    }
    const f = m.final.uniforms;
    f.tMain.value = rt.main.texture;
    f.tBloom.value = b[0].texture;
    f.tShafts.value = rt.openA.texture;
    f.tNear.value = rt.near.texture;
    f.uShafts.value = shafts;
    f.uSeed.value = o.seed ?? 0;
    draw(m.final, null);
  }

  // The browser keeps asking a program how far its build has got until it is done. One thrown away before that (a tree
  // replaced, a page left) would make every such ask warn in the console, so it is deleted only once it is built.
  const gl = renderer.getContext();
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  if (parallel) {
    const drop = gl.deleteProgram.bind(gl);
    gl.deleteProgram = (program) => {
      const when = () => (gl.isContextLost() || gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR) ? drop(program) : setTimeout(when, 20));
      when();
    };
  }

  // renderer.compileAsync, but it stops waiting for a program that was thrown away while it was being built: three's
  // own wait never ends for one.
  function compiled(...what) {
    const waiting = renderer.compile(...what);
    return new Promise((resolve) => {
      const check = () => {
        for (const material of waiting) {
          const program = renderer.properties.get(material).currentProgram;
          if (!program?.program || program.isReady()) waiting.delete(material);
        }
        if (waiting.size) setTimeout(check, 10);
        else resolve();
      };
      setTimeout(check, 10);
    });
  }

  // The shadow pass draws with programs of its own, which compileAsync does not see: left alone they link inside the
  // first frame. Stand-ins that wear each caster's depth material as the shadow pass would set it make them ready too.
  const SHADOW_SIDE = { 0: 1, 1: 0, 2: 2 };
  function shadows(scene, camera) {
    const stand = new Group();
    scene.traverse((o) => {
      const depth = o.customDepthMaterial;
      if (!depth || !o.castShadow) return;
      depth.side = o.material.shadowSide ?? SHADOW_SIDE[o.material.side];
      depth.map = o.material.map;
      depth.alphaTest = o.material.alphaTest;
      const proxy = o.isInstancedMesh ? new InstancedMesh(o.geometry, depth, 1) : new Mesh(o.geometry, depth);
      proxy.frustumCulled = false;
      stand.add(proxy);
    });
    if (!stand.children.length) return null;
    renderer.setRenderTarget(rt.nearS);
    camera.layers.set(LAYER.main);
    // the shadow pass sees the lights but no fog, and the fog is part of a program's identity
    const fog = scene.fog;
    scene.fog = null;
    const ready = compiled(stand, camera, scene);
    scene.fog = fog;
    return ready;
  }

  /**
   * Builds the programs before the first frame, without holding the page where the browser can compile in parallel
   * (KHR_parallel_shader_compile). Left to the first frame, some forty programs link in one blocking step. Returns
   * null until the targets exist.
   */
  function prepare(scene, camera) {
    if (!rt) return null;
    const waits = [];
    for (const [layer, to] of [[LAYER.far, rt.far], [LAYER.main, rt.main], ...(quality.near ? [[LAYER.near, rt.nearS]] : [])]) {
      camera.layers.set(layer);
      renderer.setRenderTarget(to);
      waits.push(compiled(scene, camera));
    }
    camera.layers.set(LAYER.main);
    waits.push(shadows(scene, camera));
    for (const [mat, to] of [[m.blur, rt.farB], [m.bright, rt.bloom[0]], [m.down, rt.bloom[0]], [m.up, rt.bloom[0]], [m.final, null]]) {
      quad.material = mat;
      renderer.setRenderTarget(to);
      waits.push(compiled(stage, flat));
    }
    renderer.setRenderTarget(null);
    return Promise.all(waits);
  }

  function dispose() {
    release();
    for (const mat of Object.values(m)) mat.dispose();
    backdrop.material.dispose();
    triangle.dispose();
  }

  /** The exposure of the grade: the story darkens it toward night. */
  const exposure = (v) => (m.final.uniforms.uExposure.value = v);

  /** The hour's grade (hours.js): h is the row of numbers, from its start. */
  function grade(h) {
    const f = m.final.uniforms;
    f.uExposure.value = h[0];
    f.uSaturation.value = h[1];
    f.uContrast.value = h[2];
    f.uTint.value.set(h[3], h[4], h[5]);
    f.uShadows.value.set(h[6], h[7], h[8]);
    f.uHighs.value.set(h[9], h[10], h[11]);
    if (!window.__stillRender) f.uVignette.value = h[12];
    f.uBloom.value = h[13];
    f.uMistColour.value.set(h[25], h[26], h[27]);
  }
  /** How far the frame has gone to haze, 0..1. */
  /** How far out of focus the far orchard is drawn: 1 as the look has it, 0 sharp (the lens has walked in among it). */
  const soften = (v) => (focus.soft = v);
  const mist = (v, seconds = 0) => {
    m.final.uniforms.uMist.value = v;
    m.final.uniforms.uDrift.value = seconds;
  };

  return { setSize, render, prepare, backdrop, dispose, size, exposure, grade, mist, soften };
}
