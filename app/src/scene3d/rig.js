// How the lens moves. It follows a path that the page gives it (shots.js): the scroll walks it from stop to stop. It
// arrives (drawing in from a little farther off while the lantern catches), breathes with a slow turn while nobody
// touches it, leans a little with the pointer, and orbits the tree when dragged, with weight and soft limits. A touch
// stills the breathing for twelve seconds and the tree stays where it was left. Between two pages it flies: up out of
// the crown into the haze, and down onto the first stop of the next page's path. With reduced motion the lens only goes
// where it is put: it stands on the stop nearest to the scroll and cuts to the next.
const DEG = Math.PI / 180;
const INTRO = 3200;
const FROM = 29 / 25.64; // the arrival begins this much farther off
const PAUSE = 12000;
const BLEND = 1100; // ms for the lens to pass from one path to another on the same page
const ease = (k) => 1 - (1 - k) ** 3;
const mix = (a, b, t) => a + (b - a) * t;
const soft = (t) => t * t * (3 - 2 * t);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** What a stop of a path says: dolly (share of the screen's own distance), lift (world units), turn and roll (degrees),
 * shift (share of the width the picture slides), tilt (world units the lens looks above the eye line), cx and cz (where
 * the lens orbits, from the trunk), mist (0..1, the frame gone to haze), grow (0..1, how much of the tree has grown),
 * soft (how far out of focus the far orchard is: 1 as the first screen has it, 0 sharp). */
const REST = { dolly: 1, lift: 0, turn: 0, shift: 0, tilt: 0, roll: 0, cx: 0, cz: 0, mist: 0, grow: 1, soft: 1 };
const FIELDS = Object.keys(REST);
export const stop = (k, o = {}) => ({ k, ...REST, ...o });
const HOME = [stop(0)];

/** What the flight between two pages adds at its height. */
const OUT = { lift: 7.5, tilt: 4.6, dolly: 0.8, roll: 4.5 };

/** The lens for a place on a path: eased between the two stops it lies between. */
export function along(path, k, out = {}) {
  let i = 0;
  while (i < path.length - 2 && k > path[i + 1].k) i++;
  const a = path[i];
  const b = path[Math.min(i + 1, path.length - 1)];
  const t = b === a ? 0 : soft(clamp((k - a.k) / (b.k - a.k)));
  for (const f of FIELDS) out[f] = mix(a[f], b[f], t);
  return out;
}

/** The stop nearest to a place on the path. */
function nearest(path, k) {
  let best = path[0];
  for (const p of path) if (Math.abs(p.k - k) < Math.abs(best.k - k)) best = p;
  return best.k;
}

export function createRig({ calm }) {
  const s = {
    yaw: 0, vel: 0, drag: false, lastX: 0, touched: false, lastInput: 0, limit: 40 * DEG, intro: -1,
    px: 0, py: 0, sx: 0, sy: 0, sway: 0, born: 0, stir: 0, gale: 0,
    path: HOME, dip: 0, dipTo: 0, way: { ...REST }, was: null, blendAt: 0,
    fly: 0, flight: null, side: 1,
    out: { yaw: 0, dolly: 1, lift: 0, shift: 0 }, changed: true,
  };
  return {
    s,
    arrive(now) {
      s.born = now;
      s.intro = calm ? -1 : now;
    },
    limit(deg) {
      s.limit = deg * DEG;
      s.changed = true;
    },
    down(x, now) {
      s.drag = true;
      s.lastX = x;
      s.vel = 0;
      s.touched = true;
      s.lastInput = now;
    },
    move(x, width, now) {
      if (!s.drag) return;
      const d = (-(x - s.lastX) / Math.max(width, 320)) * 2.2;
      s.lastX = x;
      s.yaw = Math.max(-s.limit * 1.1, Math.min(s.limit * 1.1, s.yaw + d));
      s.vel = d * 30 + s.vel * 0.4;
      s.lastInput = now;
      s.changed = true;
    },
    up(now) {
      if (!s.drag) return;
      s.drag = false;
      s.lastInput = now;
    },
    touch(now) {
      s.touched = true;
      s.lastInput = now;
    },
    turnTo(deg, now) {
      s.yaw = deg * DEG;
      s.vel = 0;
      s.touched = true;
      s.lastInput = now;
      s.changed = true;
    },
    point(nx, ny) {
      // a quick hand stirs the air: the branches and grass answer the pointer
      s.stir = Math.min(2.4, s.stir + Math.hypot(nx - s.px, ny - s.py) * 7);
      s.px = nx;
      s.py = ny;
    },
    /** The path the scroll walks from now on. Seen through haze (or with `cut`) the lens is simply there; otherwise it
     * passes over from where it stands. */
    path(points, { cut = false } = {}) {
      if (points === s.path) return;
      const hidden = cut || calm || s.fly > 0.85 || !s.born;
      s.was = hidden ? null : { ...s.way };
      s.blendAt = 0; // taken from the clock of the next frame
      s.path = points?.length ? points : HOME;
      if (hidden) {
        s.yaw = 0;
        s.vel = 0;
        s.touched = false;
        s.dip = s.dipTo;
      }
      s.changed = true;
    },
    /** How far along its path the page has been scrolled. */
    scroll(k) {
      const p = s.path;
      s.dipTo = clamp(k, p[0].k, p[p.length - 1].k);
      s.changed = true;
    },
    /** The lens is there at once, with no easing (a new page under the haze). */
    snap() {
      s.dip = s.dipTo;
      s.was = null;
      s.changed = true;
    },
    /** The flight between pages: 1 is up in the haze, 0 is on the page's own path. side: which way the lens banks. */
    fly(to, ms, side = s.side) {
      s.side = side;
      if (calm || ms <= 0) {
        s.fly = to;
        s.flight = null;
      } else s.flight = { from: s.fly, to, at: 0, ms };
      s.changed = true;
    },
    get flying() {
      return s.fly;
    },
    /** One frame: returns where the lens stands and whether it moved. */
    step(now, dt) {
      const before = s.out;
      if (!s.drag) {
        if (Math.abs(s.vel) > 0.002) {
          s.yaw += s.vel * dt;
          s.vel *= Math.exp(-3.2 * dt);
        } else s.vel = 0;
        if (s.yaw > s.limit) s.yaw += (s.limit - s.yaw) * Math.min(1, dt * 8);
        else if (s.yaw < -s.limit) s.yaw += (-s.limit - s.yaw) * Math.min(1, dt * 8);
      }
      let intro = 1;
      if (s.intro >= 0) {
        intro = ease(Math.min((now - s.intro) / INTRO, 1));
        if (intro >= 1) s.intro = -1;
      }
      const idle = !calm && !s.drag && (!s.touched || now - s.lastInput > PAUSE) ? 1 : 0;
      s.sway += (idle - s.sway) * Math.min(1, dt * (idle ? 0.5 : 4));
      const t = (now - s.born) / 1000;
      s.sx += (s.px - s.sx) * Math.min(1, dt * 2.4);
      s.sy += (s.py - s.sy) * Math.min(1, dt * 2.4);
      const lean = calm || s.drag ? 0 : 1;
      const yaw = s.yaw + s.sway * Math.sin((t * Math.PI * 2) / 18) * 3.5 * DEG - s.sx * 4 * DEG * lean;
      s.stir *= Math.exp(-1.7 * dt);
      s.gale += ((calm ? 0 : s.stir) - s.gale) * Math.min(1, dt * 4);
      // along the path
      if (calm) s.dip = nearest(s.path, s.dipTo);
      else s.dip += (s.dipTo - s.dip) * Math.min(1, dt * 5);
      const way = along(s.path, s.dip, s.way);
      let passing = false;
      if (s.was) {
        if (!s.blendAt) s.blendAt = now;
        const k = (now - s.blendAt) / BLEND;
        if (k >= 1) s.was = null;
        else {
          const e = soft(k);
          for (const f of FIELDS) way[f] = mix(s.was[f], way[f], e);
          passing = true;
        }
      }
      // between two pages
      let flying = false;
      if (s.flight) {
        const f = s.flight;
        if (!f.at) f.at = now;
        const k = clamp((now - f.at) / f.ms);
        const e = f.to > f.from ? k * k * k : 1 - (1 - k) ** 4;
        s.fly = mix(f.from, f.to, e);
        if (k >= 1) s.flight = null;
        flying = true;
      }
      const v = s.fly;
      const dolly = (1 + (FROM - 1) * (1 - intro)) * way.dolly * mix(1, OUT.dolly, v);
      const lift = s.sy * 0.16 * lean + way.lift + OUT.lift * v;
      const turn = way.turn * DEG;
      s.out = { yaw: yaw + turn, dolly, lift, shift: way.shift };
      const moved = s.changed || passing || flying || Math.abs(s.dip - s.dipTo) > 1e-4 || Math.abs(yaw + turn - before.yaw) > 1e-6 || Math.abs(dolly - before.dolly) > 1e-6 || Math.abs(lift - before.lift) > 1e-6;
      s.changed = false;
      return {
        yaw: yaw + turn,
        own: yaw, // the turn the visitor gave it, without the path's
        dolly,
        lift,
        shift: way.shift,
        tilt: way.tilt + OUT.tilt * v,
        roll: (way.roll + OUT.roll * v * s.side) * DEG,
        cx: way.cx,
        cz: way.cz,
        mist: Math.max(way.mist, soft(clamp((v - 0.3) / 0.62))),
        grow: way.grow,
        soft: way.soft,
        fly: v,
        gale: s.gale,
        moved,
        k: s.dip,
      };
    },
  };
}
