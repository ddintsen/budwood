// How the lens moves: it arrives (drawing in from a little farther off while the lantern catches), breathes with a
// slow turn while nobody touches it, leans a little with the pointer, and orbits the tree when dragged, with weight and
// soft limits. A touch stills the breathing for twelve seconds and the tree stays where it was left. With reduced
// motion the lens only goes where it is put.
const DEG = Math.PI / 180;
const INTRO = 3200;
const FROM = 29 / 25.64; // the arrival begins this much farther off
const PAUSE = 12000;
const ease = (k) => 1 - (1 - k) ** 3;

/** Where the lens stands as the page scrolls, by screens: [screens, dolly (of the first screen's distance), lift, turn in
 * degrees, shift, tilt]. The home page's flight stands somewhere else at every stop: face to the tree; up into the
 * cloud; low at the gate, round to the right; high and wide from the left over the dusk; then down in the grass on the
 * right again, looking up at the sky for the one sentence. */
export const PATH = [
  [0, 1, 0, 0, 0],
  [0.7, 0.6, 1.5, 6, 0, 2.2],
  [1.45, 0.9, 6, -30, 0, 4],
  [2.4, 0.66, 0.1, 32, 0, 0.2],
  [3.1, 0.6, 0.15, 27, 0, 0.2],
  [3.9, 0.5, 0.9, 2, 0, -0.4],
  [4.7, 1.55, 2.7, -37, 0, -3.5],
  [5.7, 1.75, 1.4, -12, 0, -2.6],
  [6.6, 1.9, 0.1, 34, 0, 3.9],
  [8.2, 1.9, 0.1, 22, 0, 3.9],
];
export const JOURNEY_END = 8.2;
const mix = (a, b, t) => a + (b - a) * t;
const soft = (t) => t * t * (3 - 2 * t);
/** The lens for a scroll position: eased between the two places it lies between. */
export function along(k) {
  let i = 0;
  while (i < PATH.length - 2 && k > PATH[i + 1][0]) i++;
  const a = PATH[i];
  const b = PATH[i + 1];
  const t = soft(Math.max(0, Math.min(1, (k - a[0]) / (b[0] - a[0]))));
  return { dolly: mix(a[1], b[1], t), lift: mix(a[2], b[2], t), turn: mix(a[3], b[3], t) * DEG, shift: mix(a[4], b[4], t), tilt: mix(a[5] ?? 0, b[5] ?? 0, t) };
}

export function createRig({ calm }) {
  const s = { yaw: 0, vel: 0, drag: false, lastX: 0, touched: false, lastInput: 0, limit: 40 * DEG, intro: -1, px: 0, py: 0, sx: 0, sy: 0, sway: 0, born: 0, stir: 0, gale: 0, dip: 0, dipTo: 0, out: { yaw: 0, dolly: 1, lift: 0, shift: 0 }, changed: true };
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
    /** How far the page has been scrolled, in screens (0 = the first screen): the lens walks in, then flies the journey. */
    scroll(k) {
      s.dipTo = Math.max(0, Math.min(JOURNEY_END, k));
      s.changed = true;
    },
    /** One frame: returns { yaw, dolly, lift } for the lens and whether it moved. */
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
      s.dip += ((calm ? 0 : s.dipTo) - s.dip) * Math.min(1, dt * 5);
      const way = along(s.dip);
      const dolly = (1 + (FROM - 1) * (1 - intro)) * way.dolly;
      const lift = s.sy * 0.16 * lean + way.lift;
      s.out = { yaw: yaw + way.turn, dolly, lift, shift: way.shift };
      const moved = s.changed || Math.abs(s.dip - s.dipTo) > 1e-4 || Math.abs(yaw + way.turn - before.yaw) > 1e-6 || Math.abs(dolly - before.dolly) > 1e-6 || Math.abs(lift - before.lift) > 1e-6;
      s.changed = false;
      return { yaw: yaw + way.turn, dolly, lift, shift: calm ? 0 : way.shift, tilt: calm ? 0 : way.tilt, gale: s.gale, moved, k: calm ? 0 : s.dip };
    },
  };
}
