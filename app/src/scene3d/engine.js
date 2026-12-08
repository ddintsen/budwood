// The engine of the 3D scene: one renderer, one place and one lens, kept alive across the screens of the app. A screen
// attaches it to its own box, shows a tree in it, tells it where the words stand, and hangs its tags and rings on
// points of the wood, which the engine projects after every frame. The first screen is composed as a stage: a level
// lens with its centre where the art direction puts the trunk, and the grower's table in the lens's own space.
import { Fog, Matrix4, NoToneMapping, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { LOOK, QUALITY } from './look.js';
import { uniforms, sway, gust } from './shared.js';
import { air, createLights, createSky, shown, skyProbe } from './atmosphere.js';
import { createLand } from './land.js';
import { createTable, groundLantern } from './table.js';
import { createKeeper } from './keeper.js';
import { artNow } from './art.js';
import { takeContext } from './support.js';
import { createPipeline, LAYER } from './pipeline.js';
import { createKit, makeTree, treeQuality } from './tree.js';
import { build } from './builder.js';
import { createRig } from './rig.js';
import { K } from './geometry.js';
import { reduced } from '../scene/measure.js';

const DEG = Math.PI / 180;
// where the first screen's lantern stands, [x, z] from the trunk: left of it and a little behind, so the trunk's shadow
// falls toward the viewer and to the right
const LAMP = { wide: [-1.9, -2.4], narrow: [-1.8, -2.0] };
const smooth = (a, b, x) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export const pivotOf = (grown) => ((grown.bounds.minX + grown.bounds.maxX) / 2) * K;

function createEngine({ phone, calm, look = LOOK }) {
  // the context that answered "can this browser draw 3D" is used, not a second one made
  const { canvas, context } = takeContext();
  const renderer = new WebGLRenderer({ canvas, context, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' });
  renderer.toneMapping = NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.info.autoReset = false;
  // asking a program for its log makes the page wait for that program: only while developing
  renderer.debug.checkShaderErrors = !!import.meta.env.DEV;
  const quality = phone ? QUALITY.phone : QUALITY.wide;

  const scene = new Scene();
  scene.fog = new Fog(0xffffff, 1, 2); // switches the haze on; atmosphere.js gives it its own formula
  air.uAirColour.value.copy(shown(look.air.colour));
  air.uAirSun.value.copy(shown(look.air.sun));
  air.uAirRate.value = look.air.rate;
  air.uAirKeep.value = look.air.keep;
  uniforms.uSunColor.value.set(look.rim.colour);
  uniforms.uWind.value = calm ? 0 : 1;
  uniforms.uWindTime.value = calm ? 4.2 : 0;

  const camera = new PerspectiveCamera(30, 1, 0.3, 800);
  const art = artNow(); // painted surfaces and the sky's light, asked for when the page started
  const sky = createSky(look, art.clouds);
  sky.mesh.layers.set(LAYER.far);
  scene.add(sky.mesh);
  const probe = art.probe ?? { texture: skyProbe(renderer, look, sky.clouds).texture, scale: 1 };
  scene.environment = probe.texture;
  scene.environmentIntensity = look.probe * probe.scale;
  const lights = createLights(look, quality);
  scene.add(lights.rim, lights.rim.target, lights.fill, lights.key, lights.key.target);
  const land = createLand({ quality, look, phone, art, onPlanted: () => (st.dirty = true) });
  scene.add(land.group, land.close);
  const table = createTable(look);
  table.group.visible = false;
  scene.add(table.group);
  const lantern = groundLantern(look);
  lantern.group.visible = false;
  scene.add(lantern.group);
  const pipeline = createPipeline(renderer, quality, look);
  scene.add(pipeline.backdrop);
  const kit = createKit(look, art);
  const rig = createRig({ calm });

  const st = { director: null, tree: null, built: null, view: null, host: null, dirty: true, raf: 0, last: 0, t0: performance.now(), growStart: 0, growTotal: 0, pending: null, serial: 0, frame: 0, scale: 1, thinned: false, slow: false, times: [], sized: '', arrivedAt: 0, windFrom: 0, lost: false, readyFor: null };
  const tmp = new Vector3();
  const shift = new Matrix4();

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    st.lost = true;
    cancelAnimationFrame(st.raf);
    st.host?.onLost?.();
  });

  function resize() {
    const v = st.view;
    if (!v) return;
    const most = st.thinned ? Math.min(quality.dpr, 1.15) : quality.dpr;
    const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, most)) * st.scale;
    const key = `${v.W}x${v.H}@${dpr.toFixed(3)}`;
    if (key === st.sized) return;
    st.sized = key;
    renderer.setPixelRatio(dpr);
    renderer.setSize(v.W, v.H, false);
    pipeline.setSize(v.W, v.H, dpr);
  }

  /**
   * env: the page as measured; fit: where the tree stands on it (screen px); grown: the tree laid out. stage: the
   * composed first screen ({ narrow, f, distance, eye, px, py }) instead of a fit.
   */
  function layout(env, fit, grown, { pick = false, stage = null } = {}) {
    const { W, H } = env;
    if (stage) {
      const fov = (2 * Math.atan(H / 2 / stage.f)) / DEG;
      st.view = { W, H, stage: true, narrow: stage.narrow, fov, f: stage.f, distance: stage.distance, eye: stage.eye, horizon: stage.py / H, pivot: 0, axisX: stage.px };
    } else {
      const narrow = env.phone;
      const fov = narrow ? 31 : 27;
      const ppu = fit.scale / K;
      const distance = H / 2 / (Math.tan((fov * DEG) / 2) * ppu);
      const horizon = narrow ? 0.57 : 0.6;
      const eye = Math.max(0.6, (fit.groundLine - horizon * H) / ppu);
      const pivot = pivotOf(grown);
      st.view = { W, H, stage: false, narrow, fov, f: ppu * distance, distance, eye, horizon, pivot, axisX: fit.x + (pivot / K) * fit.scale };
    }
    const v = st.view;
    air.uAirStart.value = v.distance * look.air.start;
    rig.limit(pick ? 24 : 40);
    resize();
    table.group.visible = v.stage;
    lantern.group.visible = !!v.stage;
    if (v.stage) table.setLayout(v.narrow);
    const lens = { W, H, axisX: v.axisX, horizonPx: v.horizon * H, f: v.f, narrow: v.narrow, stage: v.stage };
    // the still's render is larger than any screen: its near grass stands at the corners of a screen of a usual shape
    if (window.__stillRender && v.stage) Object.assign(lens, v.narrow ? { W: 375, H: 812, axisX: 188, horizonPx: 500 } : { W: 1600, H: 900, axisX: 800, horizonPx: 606 });
    land.setLens(lens);
    st.dirty = true;
  }

  /** Grows a tree into the scene. plan: see growth.js. A tree that arrives while another is moving waits. */
  async function show(grown, { plan = null, key = '' } = {}) {
    if (st.growStart && !plan && key === st.key) {
      st.pending = { grown, key };
      return;
    }
    if (!plan && st.tree && st.grown === grown) {
      st.key = key;
      st.pending = null;
      st.dirty = true;
      st.host?.onTree?.(st.built, grown);
      return;
    }
    // another tree: the old one leaves at once, so no screen ever shows the wrong tree under its words
    if (key !== st.key && st.tree) {
      st.tree.group.visible = false;
      st.dirty = true;
    }
    st.key = key;
    st.pending = null;
    const serial = (st.serial += 1);
    const built = await build(grown, treeQuality(phone), plan);
    if (serial !== st.serial || st.lost) return;
    const next = makeTree(built, kit);
    if (st.tree) {
      scene.remove(st.tree.group);
      st.tree.dispose();
    }
    st.tree = next;
    st.built = built;
    st.grown = grown;
    scene.add(next.group);
    lights.fit(built.box.min, built.box.max);
    land.setTree(grown, built.box, pivotOf(grown));
    if (plan && built.total && !calm) {
      uniforms.uGrowTime.value = 0;
      st.growStart = performance.now();
      st.growTotal = built.total + 700;
    } else {
      uniforms.uGrowTime.value = 1e9;
      st.growStart = 0;
    }
    st.dirty = true;
    st.host?.onTree?.(built, grown);
  }

  function place(cam) {
    const v = st.view;
    camera.fov = v.fov;
    camera.aspect = v.W / v.H;
    const d = v.distance * cam.dolly;
    camera.position.set(v.pivot + d * Math.sin(cam.yaw), v.eye + cam.lift, d * Math.cos(cam.yaw));
    camera.lookAt(v.pivot, v.eye + cam.lift * 0.35, 0);
    camera.setViewOffset(v.W, v.H, v.W / 2 - v.axisX, v.H / 2 - v.horizon * v.H, v.W, v.H);
    camera.updateMatrixWorld();
    sky.mesh.position.copy(camera.position);
    uniforms.uSunView.value.copy(lights.dir).transformDirection(camera.matrixWorldInverse);
    // the table and the blades at the corners keep their place on the page; the table gives a little as the tree turns
    if (table.group.visible) {
      const parallax = (-12 * (cam.yaw / (40 * DEG)) * 9.5) / v.f;
      table.group.matrix.copy(camera.matrixWorld).multiply(shift.makeTranslation(parallax, 0, 0));
      table.group.matrixWorldNeedsUpdate = true;
    }
    land.close.matrix.copy(camera.matrixWorld);
    land.close.matrixWorldNeedsUpdate = true;
  }

  /** The arrival: the lantern's wick catches, then its light climbs the trunk as the lens draws in. */
  function light(now, cam) {
    const since = calm ? 60 : (now - st.arrivedAt) / 1000;
    const wick = smooth(0.4, 1.3, since);
    const climb = smooth(0.6, 2.4, since);
    lights.turn(cam.yaw, climb);
    // on the first screen the lantern is seen at the foot of the tree, going round with the lens
    let at = null;
    if (st.view?.stage) {
      const [x, z] = st.view.narrow ? LAMP.narrow : LAMP.wide;
      const sin = Math.sin(cam.yaw);
      const cos = Math.cos(cam.yaw);
      at = [x * cos + z * sin, -x * sin + z * cos];
      lantern.group.position.set(at[0], 0, at[1]);
      lantern.group.rotation.y = cam.yaw;
      lantern.tick(calm ? 4.2 : now / 1000, wick);
    }
    land.setPool(cam.yaw, 0.15 + 0.85 * wick, at, !!at);
    table.tick(calm ? 4.2 : now / 1000, wick);
  }

  function draw(now) {
    renderer.info.reset();
    pipeline.render(scene, camera, { sun: null, shafts: 0, seed: calm ? 7 : (Math.floor((now / 1000) * 24) % 61) * 17.3, shadows: !phone || st.frame % 2 === 0 || st.dirty, near: true });
    st.frame += 1;
  }

  // the first picture waits for the far orchard and for its programs, so the page stays usable while they are built
  function warm() {
    if (st.warm) return true;
    if (!st.warming && land.planted) {
      const done = () => {
        st.warm = true;
        st.dirty = true;
        if (st.growStart) st.growStart = performance.now();
      };
      st.warming = pipeline.prepare(scene, camera)?.then(done, done);
    }
    return false;
  }

  // a slow device gets a smaller picture and less grass; one still too slow gets the flat drawing instead
  function watch(dt) {
    if (calm || st.frame < 90 || document.hidden) return;
    st.times.push(dt);
    if (st.times.length < 90) return;
    const sorted = [...st.times].sort((a, b) => a - b);
    const typical = sorted[45];
    st.times = [];
    if (typical > 0.033 && !st.thinned) {
      st.thinned = true;
      land.thin(0.5);
      resize();
    } else if (typical > 0.05) {
      st.slow = true;
      st.host?.onLost?.();
    } else if (typical > 0.024 && st.scale > 0.7) {
      st.scale = Math.max(0.68, st.scale - 0.16);
      resize();
    }
  }

  // ---- a page that directs its own shots (the story): it adds its own things and says each frame where the lens stands
  function directed(now, dt, elapsed) {
    const v = st.director.frame(now, dt);
    if (!v) return;
    st.view = { W: v.W, H: v.H, narrow: v.narrow, horizon: v.py / v.H, axisX: v.px };
    resize();
    camera.fov = v.fov;
    camera.aspect = v.W / v.H;
    camera.position.set(...v.eye);
    camera.lookAt(v.eye[0], v.eye[1], v.eye[2] - 1); // a level lens: trunks stand upright, the horizon at py
    camera.setViewOffset(v.W, v.H, v.W / 2 - v.px, v.H / 2 - v.py, v.W, v.H);
    camera.updateMatrixWorld();
    sky.mesh.position.copy(camera.position);
    uniforms.uSunView.value.copy(lights.dir).transformDirection(camera.matrixWorldInverse);
    air.uAirStart.value = v.distance * look.air.start;
    land.setLens({ W: v.W, H: v.H, axisX: v.px, horizonPx: v.py, f: v.f, narrow: v.narrow, stage: false });
    if (!calm) {
      const seconds = (now - st.t0) / 1000;
      uniforms.uWindTime.value = seconds;
      uniforms.uWind.value = gust(seconds);
    }
    lights.turn(0, 1, v.key);
    land.setPool(0, v.pool[2], v.pool);
    pipeline.exposure(v.exposure);
    if (!warm()) return;
    draw(now);
    st.dirty = false;
    st.director.after?.(v);
    if (st.host && st.readyFor !== st.host) {
      st.readyFor = st.host;
      st.host.onReady?.();
    }
    watch(elapsed);
  }

  /**
   * Lends the lens to a page. make(pieces) returns { frame(now, dt) -> view | null, after?(view), dispose() }.
   * Returns { point(world), release() }.
   */
  function direct(box, host, make) {
    const hidden = st.tree?.group;
    if (hidden) hidden.visible = false;
    table.group.visible = false;
    lantern.group.visible = false;
    uniforms.uGrowTime.value = 1e9;
    st.growStart = 0;
    st.sized = '';
    const d = make({ scene, kit, land, lights, renderer, quality, phone, calm, look });
    st.director = d;
    attach(box, host);
    return {
      /** Screen px of a world point as the lens stands now (no wind added: the caller has moved it already). */
      point(p) {
        tmp.set(p[0], p[1], p[2]).project(camera);
        return [((tmp.x + 1) / 2) * st.view.W, ((1 - tmp.y) / 2) * st.view.H];
      },
      release() {
        if (st.director !== d) return;
        st.director = null;
        d.dispose();
        if (hidden) hidden.visible = true;
        pipeline.exposure(look.grade.exposure);
        lights.turn(0);
        land.setPool(0, 1);
        uniforms.uGrowTime.value = 1e9;
        if (st.tree && st.built) {
          lights.fit(st.built.box.min, st.built.box.max);
          land.setTree(st.grown, st.built.box, pivotOf(st.grown));
        }
        st.view = null;
        st.sized = '';
        detach(host);
      },
    };
  }

  function loop(now) {
    st.raf = requestAnimationFrame(loop);
    const elapsed = Math.max(0, (now - st.last) / 1000);
    const dt = Math.min(0.05, elapsed);
    st.last = now;
    if (st.director) {
      directed(now, dt, elapsed);
      return;
    }
    if (!st.view || !st.tree || !warm()) return;
    if (st.readyFor === st.host && !document.hidden && window.scrollY > st.view.H) return; // the first screen has scrolled away
    if (!st.arrivedAt && st.host) {
      // over its own still the scene takes up as it stands (lit, in place); elsewhere it arrives
      st.arrivedAt = st.host.still ? now - 60000 : now;
      st.windFrom = now;
      if (st.host.still) rig.s.born = now;
      else rig.arrive(now);
    }
    const cam = rig.step(now, dt);
    let growing = false;
    if (st.growStart) {
      const t = now - st.growStart;
      if (t < st.growTotal) {
        uniforms.uGrowTime.value = t;
        growing = true;
      } else {
        uniforms.uGrowTime.value = 1e9;
        st.growStart = 0;
        st.dirty = true;
        if (st.pending) show(st.pending.grown, { key: st.pending.key });
      }
    }
    if (calm && !st.dirty && !growing && !cam.moved) return;
    if (!calm) {
      const seconds = (now - st.t0) / 1000;
      uniforms.uWindTime.value = seconds;
      uniforms.uWind.value = (gust(seconds) + cam.gale) * smooth(0, 2.4, (now - st.windFrom) / 1000); // the air stirs, it does not jump
    }
    place(cam);
    stand(now);
    light(now, cam);
    draw(now);
    st.dirty = false;
    st.host?.onFrame?.(cam);
    if (st.host && st.readyFor !== st.host) {
      st.readyFor = st.host;
      st.host.onReady?.();
    }
    watch(elapsed);
  }

  const point = [0, 0];
  /** Screen px of a point of the tree, moving with the wind as the shaders move it. */
  function project(p) {
    const q = sway(p, uniforms.uWindTime.value, uniforms.uWind.value);
    tmp.set(q[0], q[1], q[2]).project(camera);
    point[0] = ((tmp.x + 1) / 2) * st.view.W;
    point[1] = ((1 - tmp.y) / 2) * st.view.H;
    return point;
  }

  /** Screen px of a point of the wood seen from the front at rest: where a tag is hung. */
  function rest(p) {
    const v = st.view;
    const depth = v.distance - p[2];
    return [v.axisX + ((p[0] - v.pivot) * v.f) / depth, v.horizon * v.H - ((p[1] - v.eye) * v.f) / depth];
  }

  function attach(box, host) {
    box.appendChild(canvas);
    st.host = host;
    st.dirty = true;
    if (!st.raf && !st.lost) {
      st.last = performance.now();
      st.raf = requestAnimationFrame(loop);
    }
  }

  function detach(host) {
    st.pose = '';
    st.mate?.hideAll();
    if (st.host !== host) return;
    st.host = null;
    cancelAnimationFrame(st.raf);
    st.raf = 0;
    st.growStart = 0;
    st.pending = null;
    uniforms.uGrowTime.value = 1e9;
    canvas.remove();
  }

  const stats = () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, scale: st.scale, thinned: st.thinned, size: [canvas.width, canvas.height], phone, calm, frames: st.frame });

  // ---- the keeper standing by a tree outside the story: he changes what he holds, with a small hop
  function companion(pose) {
    st.pose = pose || '';
    st.hop = performance.now();
    if (st.pose && !st.mate) {
      st.mate = createKeeper();
      scene.add(st.mate.group);
      st.mate.ready.then(() => (st.dirty = true));
    }
    st.dirty = true;
  }
  function stand(now) {
    if (!st.mate) return;
    st.mate.hideAll();
    const v = st.view;
    if (!st.pose || !v || v.stage || st.director) return;
    const since = (now - st.hop) / 420;
    st.mate.show(st.pose, { at: v.narrow ? [v.pivot + 1.15, 2.1] : [v.pivot + 1.7, 2.3], gain: v.narrow ? 1.15 : 1.35, eye: camera.position.toArray(), time: now / 1000, alive: calm ? 0 : 1, bob: !calm && since < 1 ? Math.sin(Math.PI * since) * 0.2 : 0 });
  }

  const engine = {
    canvas,
    companion,
    rig,
    layout,
    show,
    project,
    rest,
    attach,
    detach,
    direct,
    stats,
    get built() {
      return st.built;
    },
    get grown() {
      return st.grown;
    },
    get lost() {
      return st.lost;
    },
    get slow() {
      return st.slow;
    },
    get warm() {
      return !!st.tree && !st.lost;
    },
    /** The lens has been told where the tree stands. */
    get placed() {
      return !!st.view;
    },
    wake() {
      st.dirty = true;
    },
  };
  return engine;
}

let engine = null;

/** The one engine of the page, made on first use (and again if the browser took its context away). */
export function engineFor() {
  if (engine?.slow) throw new Error('this device draws the orchard too slowly');
  if (engine && !engine.lost) return engine;
  engine = createEngine({ phone: document.documentElement.clientWidth < 700, calm: reduced() });
  globalThis.__scene = engine;
  return engine;
}

export const engineWarm = () => !!engine?.warm;
