// How the lens moves: it arrives (drawing in from a little farther off while the lantern catches), breathes with a
// slow turn while nobody touches it, leans a little with the pointer, and orbits the tree when dragged, with weight and
// soft limits. A touch stills the breathing for twelve seconds and the tree stays where it was left. With reduced
// motion the lens only goes where it is put.
const DEG = Math.PI / 180;
const INTRO = 3200;
const FROM = 29 / 25.64; // the arrival begins this much farther off
const PAUSE = 12000;
const ease = (k) => 1 - (1 - k) ** 3;

export function createRig({ calm }) {
  const s = { yaw: 0, vel: 0, drag: false, lastX: 0, touched: false, lastInput: 0, limit: 40 * DEG, intro: -1, px: 0, py: 0, sx: 0, sy: 0, sway: 0, born: 0, stir: 0, gale: 0, dip: 0, dipTo: 0, out: { yaw: 0, dolly: 1, lift: 0 }, changed: true };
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
    /** How far the first screen has been scrolled away (0 to 1): the lens walks in toward the tree. */
    scroll(k) {
      s.dipTo = Math.max(0, Math.min(1, k));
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
      s.dip += ((calm ? 0 : s.dipTo) - s.dip) * Math.min(1, dt * 7);
      const dolly = (1 + (FROM - 1) * (1 - intro)) * (1 - 0.17 * s.dip);
      const lift = s.sy * 0.16 * lean + 0.7 * s.dip;
      s.out = { yaw, dolly, lift };
      const moved = s.changed || Math.abs(yaw - before.yaw) > 1e-6 || Math.abs(dolly - before.dolly) > 1e-6 || Math.abs(lift - before.lift) > 1e-6;
      s.changed = false;
      return { yaw, dolly, lift, gale: s.gale, moved };
    },
  };
}
