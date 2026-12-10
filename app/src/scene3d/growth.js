// The motion of growth as times, in milliseconds, for each segment: [start, end, from], where `from` is the share
// of the segment that already stood. The same three events as the flat drawing's motion: a planted tree rises from
// the ground, a bound cutting seats and is wound, and wood that is new or longer than a moment ago grows on.
export const TIMING = { rise: 1900, limb: 560, seat: 420, wind: 620, grow: 700, life: 4200 };

const keyOf = (s) => `${s.wood}.${s.id}`;
const chord = (s) => Math.hypot(s.x1 - s.x0, s.y1 - s.y0);

/** What a plan needs to remember of the tree before: each segment's key and length. Plain data, for the worker. */
export const memory = (grown) => grown.segments.map((s) => [keyOf(s), chord(s)]);

/**
 * plan: { mode: 'plant' } | { mode: 'life' } | { mode: 'graft', graft } | { mode: 'grow', prev: memory(earlier) } | null
 * Returns { segment(i) -> [start, end, from] | null, cord(unionIndex) -> [start, end] | null, total } or null.
 */
export function growthFor(grown, plan) {
  if (!plan) return null;
  const seg = grown.segments;
  const times = seg.map(() => null);
  const cords = new Map();
  let total = 0;
  const set = (i, start, end, from = 0) => {
    times[i] = [start, end, from];
    total = Math.max(total, end);
  };
  if (plan.mode === 'plant') {
    const max = Math.max(1, ...seg.map((s) => s.step));
    seg.forEach((s, i) => {
      const start = Math.round(((s.step - 1) / max) * (TIMING.rise - TIMING.limb));
      set(i, Math.max(0, start), Math.max(0, start) + TIMING.limb);
    });
    grown.unions.forEach((u, k) => cords.set(k, [TIMING.rise, TIMING.rise + TIMING.wind]));
    total = Math.max(total, grown.unions.length ? TIMING.rise + TIMING.wind : TIMING.rise);
  } else if (plan.mode === 'life') {
    // A whole life, to be played as slowly as a page is scrolled: every generation has its own stretch of the time, and
    // wood only ever goes on from wood that already stands, so nothing hangs in the air at any moment of it. A cutting
    // appears in the generation it was bound in, and its cord is wound as it seats.
    const max = Math.max(1, ...seg.map((s) => s.step));
    const span = TIMING.life / (max + 1);
    seg.forEach((s, i) => {
      const parent = s.parent >= 0 ? times[s.parent] : null;
      const start = Math.max(s.step * span, parent ? parent[1] : 0);
      set(i, start, start + span);
    });
    grown.unions.forEach((u, k) => {
      const t = times[u.scion];
      if (t) cords.set(k, [t[0] + span * 0.4, t[1] + span * 0.4]);
    });
    grown.unions.forEach((u, k) => (total = Math.max(total, cords.get(k)?.[1] ?? 0)));
  } else if (plan.mode === 'graft') {
    const union = grown.unions.findIndex((u) => u.graft === plan.graft);
    if (union < 0) return null;
    const scion = grown.unions[union].scion;
    const wood = seg[scion].wood;
    const first = seg[scion].step;
    seg.forEach((s, i) => {
      if (s.wood !== wood) return;
      const start = i === scion ? 0 : TIMING.seat + TIMING.wind * 0.5 + (s.step - first - 1) * 240;
      set(i, Math.max(0, start), Math.max(0, start) + (i === scion ? TIMING.seat : TIMING.limb));
    });
    cords.set(union, [TIMING.seat, TIMING.seat + TIMING.wind]);
    total = Math.max(total, TIMING.seat + TIMING.wind);
  } else {
    const before = new Map(plan.prev);
    const fresh = seg.filter((s) => !before.has(keyOf(s))).map((s) => s.step);
    const first = fresh.length ? Math.min(...fresh) : 0;
    seg.forEach((s, i) => {
      const was = before.get(keyOf(s));
      if (was === undefined) {
        const start = Math.min(420, (s.step - first) * 160);
        set(i, start, start + TIMING.grow);
      } else {
        const now = chord(s);
        if (now - was > 2) set(i, 0, TIMING.grow, Math.min(was / now, 0.995));
      }
    });
  }
  if (!total) return null;
  return { segment: (i) => times[i], cord: (k) => cords.get(k) ?? null, total };
}
