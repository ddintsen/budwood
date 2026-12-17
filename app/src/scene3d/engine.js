// The engine of the 3D scene: one renderer, one place and one lens, kept alive across the screens of the app. A screen
// attaches it to its own box, shows a tree in it, tells it where the words stand, and hangs its tags and rings on
// points of the wood, which the engine projects after every frame. The first screen is composed as a stage: a level
// lens with its centre where the art direction puts the trunk, and a lantern at its foot.
import { Fog, NoToneMapping, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { LOOK, LOOKS, QUALITY } from './look.js';
import { uniforms, sway, gust } from './shared.js';
import { air, createLights, createSky, skyProbe } from './atmosphere.js';
import { createLand } from './land.js';
import { groundLantern } from './table.js';
import { createCast } from './gnome.js';
import { artNow } from './art.js';
import { takeContext } from './support.js';
import { createPipeline, LAYER } from './pipeline.js';
import { createKit, makeTree, treeQuality } from './tree.js';
import { build } from './builder.js';
import { createRig } from './rig.js';
import { K } from './geometry.js';
import { hourOf } from './hours.js';
import { reduced, smallDevice } from '../scene/measure.js';

const DEG = Math.PI / 180;
// where the first screen's lantern stands, [x, z] from the trunk: left of it and a little behind, so the trunk's shadow
// falls toward the viewer and to the right
const LAMP = { wide: [-1.9, -2.4], narrow: [-1.8, -2.0] };
/** What of a view is eased when a screen lays itself out anew. */
const VIEW = ['fov', 'f', 'distance', 'eye', 'horizon', 'pivot', 'axisX'];
const smooth = (a, b, x) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export const pivotOf = (grown) => ((grown.bounds.minX + grown.bounds.maxX) / 2) * K;

/** The box the page's one orchard is drawn in: behind every screen, for as long as the page lives. */
function worldBox() {
  let el = document.getElementById('world');
  if (!el) {
    el = document.createElement('div');
    el.id = 'world';
    el.setAttribute('aria-hidden', 'true');
    document.body.prepend(el);
  }
  return el;
}

function createEngine({ phone, calm, look = LOOK, fixed = false }) {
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
  // the haze and the sun's colour are shared by every engine: each one sets its own before it draws
  // ...and the hour of the place the page is at (hours.js): its numbers as they stand now, eased toward the hour asked for
  const hr = hourOf(look, 'day');
  const hour = { name: 'day', from: null, to: null, at: 0, ms: 0 };
  // ...and what is shown: that hour with night fallen over it as far as the page's end asks (nightfall, below)
  const out = hr.slice();
  const fall = { now: 0, to: 0, at: 0, dusk: null, night: null };
  const applyAir = () => {
    const m = st.mist;
    air.uAirColour.value.setRGB(out[14], out[15], out[16]);
    air.uAirSun.value.setRGB(out[17], out[18], out[19]);
    // in cloud the haze closes in from far to near, so the orchard goes into it, not under a flat fade
    air.uAirRate.value = out[20] * (1 + 26 * m * m);
    air.uAirKeep.value = out[21] * (1 - m);
    if (st.view && !st.director) air.uAirStart.value = (st.eased ?? st.view).distance * look.air.start * (1 - 0.96 * m);
    uniforms.uSunColor.value.setRGB(out[22], out[23], out[24]);
  };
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
  const lantern = groundLantern(look);
  lantern.group.visible = false;
  scene.add(lantern.group);
  const cast = createCast({ calm });
  scene.add(cast.group);
  const pipeline = createPipeline(renderer, quality, look);
  scene.add(pipeline.backdrop);
  const kit = createKit(look, art);
  const rig = createRig({ calm });

  const st = { director: null, tree: null, built: null, view: null, eased: null, was: null, wasAt: 0, host: null, dirty: true, raf: 0, last: 0, t0: performance.now(), growStart: 0, growTotal: 0, scrubTotal: 0, pending: null, serial: 0, building: 0, waiters: [], frame: 0, scale: 1, thinned: false, slow: false, times: [], sized: '', arrivedAt: 0, windFrom: 0, lost: false, readyFor: null, mist: 0, soft: 1, on: false, skew: 0 };
  const tmp = new Vector3();
  applyAir();

  /** The light of the place: eased to over `ms`, or there at once when the frame is in cloud (or nothing is drawn yet). */
  function setHour(name, ms = 1600) {
    if (name === hour.name) return;
    hour.name = name;
    const to = hourOf(look, name);
    if (ms <= 0 || calm || st.mist > 0.85 || !st.frame) {
      for (let i = 0; i < hr.length; i++) hr[i] = to[i];
      hour.to = null;
    } else Object.assign(hour, { from: hr.slice(), to, at: 0, ms });
    st.dirty = true;
  }
  function lightNow(now) {
    if (hour.to) {
      if (!hour.at) hour.at = now;
      const k = Math.min(1, (now - hour.at) / hour.ms);
      const e = k * k * (3 - 2 * k);
      for (let i = 0; i < hr.length; i++) hr[i] = hour.from[i] + (hour.to[i] - hour.from[i]) * e;
      if (k >= 1) hour.to = null;
      st.dirty = true;
    }
    // night follows the page's end, it does not jump to it: a wheel's step is a step of light otherwise
    if (fall.now !== fall.to) {
      const dt = Math.min(0.1, (now - (fall.at || now)) / 1000);
      fall.now = calm || !st.frame ? fall.to : fall.now + (fall.to - fall.now) * Math.min(1, dt * 7 + 0.02);
      if (Math.abs(fall.to - fall.now) < 0.003) fall.now = fall.to;
      st.dirty = true;
    }
    fall.at = now;
    if (fall.now > 0) {
      fall.dusk ||= hourOf(look, 'dusk');
      fall.night ||= hourOf(look, 'night');
      // the first half of the way is the sun going down, the second the dark coming
      const a = Math.min(1, fall.now * 2);
      const b = Math.max(0, fall.now * 2 - 1);
      for (let i = 0; i < hr.length; i++) {
        const d = hr[i] + (fall.dusk[i] - hr[i]) * a;
        out[i] = d + (fall.night[i] - d) * b;
      }
    } else for (let i = 0; i < hr.length; i++) out[i] = hr[i];
    pipeline.grade(out);
    pipeline.mist(st.mist, (now - st.t0) / 1000);
    lights.rim.color.setRGB(out[22], out[23], out[24]);
    lights.rim.intensity = look.rim.intensity * out[28];
    lights.fill.intensity = look.fill.intensity * out[29];
    scene.environmentIntensity = look.probe * probe.scale * out[29];
  }
  /** Night falls over the place as its page ends: 0 the hour as it is, 0.5 dusk, 1 night. */
  function nightfall(t) {
    fall.to = Math.min(Math.max(t, 0), 1);
    if (fall.to !== fall.now) st.dirty = true;
  }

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
    const before = st.eased ?? st.view;
    if (stage) {
      const fov = (2 * Math.atan(H / 2 / stage.f)) / DEG;
      st.view = { W, H, stage: true, narrow: stage.narrow, fov, f: stage.f, distance: stage.distance, eye: stage.eye, horizon: stage.py / H, pivot: 0, axisX: stage.px };
    } else {
      const narrow = env.phone;
      const fov = narrow ? 31 : 27;
      const ppu = fit.scale / K;
      const distance = H / 2 / (Math.tan((fov * DEG) / 2) * ppu);
      const horizon = env.horizon ?? (narrow ? 0.57 : 0.6);
      const eye = Math.max(0.6, (fit.groundLine - horizon * H) / ppu);
      const pivot = pivotOf(grown);
      st.view = { W, H, stage: false, narrow, fov, f: ppu * distance, distance, eye, horizon, pivot, axisX: fit.x + (pivot / K) * fit.scale };
    }
    const v = st.view;
    // the same screen laid out anew in plain sight (its words have moved, its tree has changed): the lens passes over
    const seen = before && before.W === W && before.H === H && !calm && st.mist < 0.85 && st.frame > 0;
    const moved = seen && VIEW.some((f) => Math.abs(before[f] - v[f]) > 1e-3);
    if (moved) Object.assign(st, { was: { ...before }, wasAt: 0 });
    else if (!seen) st.was = st.eased = null;
    air.uAirStart.value = v.distance * look.air.start;
    rig.limit(pick ? 24 : 40);
    resize();
    lantern.group.visible = !!v.stage;
    const lens = { W, H, axisX: v.axisX, horizonPx: v.horizon * H, f: v.f, narrow: v.narrow, stage: v.stage };
    // the still's render is larger than any screen: its near grass stands at the corners of a screen of a usual shape
    if (window.__stillRender && v.stage) Object.assign(lens, v.narrow ? { W: 375, H: 812, axisX: 188, horizonPx: 500 } : { W: 1600, H: 900, axisX: 800, horizonPx: 606 });
    land.setLens(lens);
    st.dirty = true;
  }

  /** Grows a tree into the scene. plan: see growth.js. A tree that arrives while another is moving waits. */
  async function show(grown, { plan = null, key = '', scrub = false } = {}) {
    if (st.growStart && !plan && key === st.key) {
      st.pending = { grown, key };
      return;
    }
    // a tree the scroll grows is built with the plan of a whole life, and the scroll is its clock
    if (scrub && !plan && !calm) plan = { mode: 'life' };
    else scrub = false;
    if (!plan && st.tree && st.grown === grown && !st.scrubTotal) {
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
    st.building = serial;
    const done = () => {
      if (st.building !== serial) return;
      st.building = 0;
      st.waiters.splice(0).forEach((f) => f());
    };
    let built;
    try {
      built = await build(grown, treeQuality(phone), plan);
    } catch (error) {
      done();
      throw error;
    }
    if (serial !== st.serial || st.lost) return done();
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
    st.scrubTotal = scrub && built.total ? built.total : 0;
    if (plan && built.total && !calm && !scrub) {
      uniforms.uGrowTime.value = 0;
      st.growStart = performance.now();
      st.growTotal = built.total + 700;
    } else {
      uniforms.uGrowTime.value = 1e9;
      st.growStart = 0;
    }
    st.dirty = true;
    st.host?.onTree?.(built, grown);
    done();
  }

  /** Resolves once the tree last asked for stands in the scene. */
  const settled = () => (st.building ? new Promise((resolve) => st.waiters.push(resolve)) : Promise.resolve());

  function place(cam) {
    const v = st.eased ?? st.view;
    camera.fov = v.fov;
    camera.aspect = v.W / v.H;
    const d = v.distance * cam.dolly;
    // the lens orbits the trunk, or a place the path names (cx, cz from the trunk)
    const cx = v.pivot + (cam.cx ?? 0);
    const cz = cam.cz ?? 0;
    camera.position.set(cx + d * Math.sin(cam.yaw), v.eye + cam.lift, cz + d * Math.cos(cam.yaw));
    // an upright screen looks higher still when it looks up, so the tree stays under the words
    camera.lookAt(cx, v.eye + cam.lift * 0.35 + (cam.tilt ?? 0) * (v.narrow ? 1.55 : 1), cz);
    if (cam.roll) camera.rotateZ(cam.roll);
    camera.setViewOffset(v.W, v.H, v.W / 2 - v.axisX - (cam.shift ?? 0) * v.W, v.H / 2 - v.horizon * v.H, v.W, v.H);
    camera.updateMatrixWorld();
    sky.mesh.position.copy(camera.position);
    uniforms.uSunView.value.copy(lights.dir).transformDirection(camera.matrixWorldInverse);
    // the blades at the corners keep their place on the page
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
    // the gnomes of this part of the page's path: the keeper by the lantern, the others on their spots
    let scene = '';
    for (const [from, name] of st.cast ?? []) if (cam.k >= from) scene = name;
    if (cast.play(scene)) st.dirty = true;
    if (cast.place(at, cam.yaw, calm ? 4.2 : now / 1000)) st.dirty = true;
  }

  function draw(now, exposure = null) {
    lightNow(now);
    applyAir();
    if (exposure !== null) pipeline.exposure(exposure); // a director's own (the night)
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
    if (calm || st.frame < 90 || document.hidden || st.skew) return; // a pumped page says nothing about the machine's speed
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
    if (!warm()) return;
    draw(now, v.exposure);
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
    lantern.group.visible = false;
    cast.group.visible = false;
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
        cast.group.visible = true;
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
    frame(now + st.skew);
  }

  /** Runs `ms` of the scene at once, sixty frames to the second, on its own clock: for looking at a page that is given
      no frames of its own (a browser pane that is out of sight). Nothing on the site calls it. */
  function pump(ms = 1000) {
    let t = performance.now() + st.skew;
    for (let left = ms; left > 0; left -= 16) frame((t += 16));
    st.skew += ms;
  }

  function frame(now) {
    if (st.held) return; // a screen that is out of sight asks for no frames
    const elapsed = Math.max(0, (now - st.last) / 1000);
    const dt = Math.min(0.05, elapsed);
    st.last = now;
    if (st.director) {
      directed(now, dt, elapsed);
      return;
    }
    if (!st.view || !st.tree || !warm()) return;
    if (!st.arrivedAt && st.host) {
      // over its own still the scene takes up as it stands (lit, in place); elsewhere it arrives
      st.arrivedAt = st.host.still ? now - 60000 : now;
      st.windFrom = now;
      if (st.host.still) rig.s.born = now;
      else rig.arrive(now);
    }
    const cam = rig.step(now, dt);
    if (Math.abs(cam.mist - st.mist) > 1e-4) {
      st.mist = cam.mist;
      st.dirty = true;
    }
    if (Math.abs(cam.soft - st.soft) > 1e-3) {
      st.soft = cam.soft;
      pipeline.soften(cam.soft);
      st.dirty = true;
    }
    // a view that changed in plain sight is passed over to
    if (st.was) {
      if (!st.wasAt) st.wasAt = now;
      const k = (now - st.wasAt) / 1000;
      if (k >= 1) st.was = st.eased = null;
      else {
        const e = k * k * (3 - 2 * k);
        st.eased = { ...st.view };
        for (const f of VIEW) st.eased[f] = st.was[f] + (st.view[f] - st.was[f]) * e;
      }
      st.dirty = true;
    }
    let growing = false;
    if (st.scrubTotal && !st.growStart) {
      const g = cam.grow >= 0.999 ? 1e9 : Math.max(0, cam.grow) * st.scrubTotal;
      if (g !== uniforms.uGrowTime.value) {
        uniforms.uGrowTime.value = g;
        growing = true;
      }
    }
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
    if (calm && !st.dirty && !growing && !cam.moved && !hour.to) return;
    if (!calm) {
      const seconds = (now - st.t0) / 1000;
      uniforms.uWindTime.value = seconds;
      uniforms.uWind.value = (gust(seconds) + cam.gale) * smooth(0, 2.4, (now - st.windFrom) / 1000); // the air stirs, it does not jump
    }
    place(cam);
    light(now, cam);
    draw(now);
    st.dirty = false;
    if (fixed && !st.on) {
      st.on = true;
      worldBox().classList.add('on');
    }
    st.host?.onFrame?.(cam);
    if (!st.building && st.host && st.readyFor !== st.host) {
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
    // the page's one orchard keeps its own box behind every screen; any other scene is drawn in the box it is given
    const into = fixed ? worldBox() : box;
    if (canvas.parentNode !== into) into.appendChild(canvas);
    st.host = host;
    st.dirty = true;
    if (!st.raf && !st.lost) {
      st.last = performance.now();
      st.raf = requestAnimationFrame(loop);
    }
  }

  function detach(host) {
    if (st.host !== host) return;
    st.host = null;
    if (fixed) {
      // the orchard stays, and goes on being drawn: the next screen takes it up as it stands
      st.pending = null;
      return;
    }
    cancelAnimationFrame(st.raf);
    st.raf = 0;
    st.growStart = 0;
    st.pending = null;
    uniforms.uGrowTime.value = 1e9;
    canvas.remove();
  }

  const stats = () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, scale: st.scale, thinned: st.thinned, size: [canvas.width, canvas.height], phone, calm, frames: st.frame });

  const engine = {
    canvas,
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
    settled,
    /** Which gnomes are out and how far up each has come (for the checks). */
    cast: () => cast.state(),
    /** The gnomes of the page: [[from, scene], ...] along its path (gnome.js, SCENES), or null for none. */
    casting(list) {
      st.cast = list;
      st.dirty = true;
    },
    hour: setHour,
    nightfall,
    /** How far the frame has gone to haze, 0..1. */
    get mist() {
      return st.mist;
    },
    /** It has drawn at least one frame. */
    get drawn() {
      return st.on || st.frame > 0;
    },
    wake() {
      st.dirty = true;
    },
    /** Out of sight: no frames are drawn (and the clock does not run on) until it is let go. */
    hold(on) {
      st.held = !!on;
      if (!on) {
        st.last = performance.now();
        st.dirty = true;
      }
    },
  };
  engine.pump = pump;
  return engine;
}

const engines = {};

/**
 * The engine of the page, made on first use (and again if the browser took its context away). The footer's night
 * orchard has an engine of its own, so a tree on the screen above and the orchard below never share one canvas.
 */
export function engineFor(kind = 'main') {
  let engine = engines[kind];
  if (engine?.slow) throw new Error('this device draws the orchard too slowly');
  if (engine && !engine.lost) return engine;
  engine = engines[kind] = createEngine({ phone: smallDevice(), calm: reduced(), look: LOOKS[kind] ?? LOOK, fixed: kind === 'main' });
  if (kind === 'main') globalThis.__scene = engine;
  return engine;
}

export const engineWarm = () => !!engines.main?.warm;
