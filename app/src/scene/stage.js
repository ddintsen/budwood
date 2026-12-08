// The tree as the page draws it, with its motion. The markup is the same pieces the realm's picture is made of
// (treeParts), so nothing is drawn here that the realm would not draw; this adds only how things arrive.
//
// DIRECTION, Motion: new wood grows along its own path in 600 ms; blossom opens from 40 percent, 30 ms apart,
// done within 900 ms; a graft seats in the cut (400 ms), the binding winds one turn at a time (70 ms each) and
// the tag drops and swings once (700 ms); a plant grows from the ground line in 900 ms.
// Wood is drawn through a mask: a white stroke along its centre line that is drawn on (stroke-dashoffset). That
// is what "grows along its own path" means for a tapered shape. Timings are CSS custom properties read by
// styles.css (.reveal, .pop, .fade).
import { treeParts, unionMarkup, INK, BARK, RAFFIA } from '../rules.js';

export const TIMING = { wood: 600, seat: 400, turn: 70, turnLong: 140, tag: 700, bloom: 30, popLength: 360, plant: 900 };

let serial = 0;
const keyOf = (s) => `${s.wood}.${s.id}`;
const chord = (s) => Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
const near = (list, f) => list.some((o) => o.wood === f.wood && Math.hypot(o.x - f.x, o.y - f.y) < 200);
const boxOf = (...pts) => [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];

/** A mask whose white stroke runs along a path and is drawn on from `from` (0 to 1) to its end. */
function drawOn(id, d, width, box, { delay = 0, duration = TIMING.wood, from = 0, cap = 'round' }) {
  const [x0, y0, x1, y1] = box;
  const pad = width + 100;
  return (
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="${Math.floor(x0 - pad)}" y="${Math.floor(y0 - pad)}" width="${Math.ceil(x1 - x0 + pad * 2)}" height="${Math.ceil(y1 - y0 + pad * 2)}">` +
    `<path class="reveal" d="${d}" pathLength="1" fill="none" stroke="#fff" stroke-width="${Math.ceil(width)}" stroke-linecap="${cap}" style="--off:${(1 - from).toFixed(3)};--d:${delay}ms;--dur:${duration}ms"/></mask>`
  );
}

/**
 * plan: { mode: 'plant' }              everything grows from the ground line
 *       { mode: 'graft', graft: k }    the cutting of graft k seats and is bound; its tag swings after `tagDelay`
 *       { mode: 'grow', prev }         what is new or longer than in `prev` grows on
 * Returns { html, total, tagDelay }: total is the ms until the last piece has arrived.
 */
export function animatedStage(grown, plan) {
  const p = treeParts(grown);
  const { segments, flowers, leaves, unions } = grown;
  const id = `m${(serial += 1)}`;
  const masks = [];
  let total = 0;

  const before = new Map((plan.prev?.segments ?? []).map((s) => [keyOf(s), s]));
  const maxStep = Math.max(1, ...segments.map((s) => s.step));
  const scion = plan.mode === 'graft' ? unions.find((u) => u.graft === plan.graft)?.scion : undefined;
  const wood = scion === undefined ? -1 : segments[scion].wood;
  const firstNew = plan.mode === 'grow' ? Math.min(maxStep, ...segments.filter((s) => !before.has(keyOf(s))).map((s) => s.step)) : 0;

  const wrap = [];
  segments.forEach((s, i) => {
    let from = 0;
    let delay = 0;
    let duration = TIMING.wood;
    if (plan.mode === 'plant') delay = Math.round((s.step / maxStep) * (TIMING.plant - TIMING.wood));
    else if (plan.mode === 'graft') {
      if (s.wood !== wood) return;
      duration = TIMING.seat;
      delay = Math.round(((s.step - segments[scion].step) / maxStep) * 300);
    } else {
      const was = before.get(keyOf(s));
      if (was) {
        const a = chord(was);
        const b = chord(s);
        if (Math.abs(a - b) < 2) return;
        from = Math.min(a / (b || 1), 1);
      } else delay = Math.min(300, (s.step - firstNew) * 120);
    }
    wrap[i] = true;
    total = Math.max(total, delay + duration);
    const width = Math.max(s.w0, s.w1) * 1.6 + 300;
    masks.push(drawOn(`${id}w${i}`, `M${s.x0} ${s.y0}Q${s.cx} ${s.cy} ${s.x1} ${s.y1}`, width, boxOf([s.x0, s.y0], [s.cx, s.cy], [s.x1, s.y1]), { from, delay, duration }));
  });
  const masked = (i, markup) => (wrap[i] && markup ? `<g mask="url(#${id}w${i})">${markup}</g>` : markup);

  // blossom and leaf that are new open from 40 percent of their size, 30 ms apart
  const baseDelay = plan.mode === 'graft' ? TIMING.seat + 100 : plan.mode === 'plant' ? 500 : 250;
  const pop = (markup, order, extra = 0) => {
    const delay = baseDelay + extra + Math.min(order, 20) * 30;
    total = Math.max(total, delay + TIMING.popLength);
    return `<g class="pop" style="--d:${delay}ms">${markup}</g>`;
  };
  const isNew = (f, list) => (plan.mode === 'graft' ? f.wood === wood : plan.mode === 'plant' ? true : !near(list, f));
  let order = 0;
  const blooms = p.blooms.map((m, i) => (isNew(flowers[i], plan.prev?.flowers ?? []) ? pop(m, order++) : m));
  order = 0;
  const greens = p.leaves.map((m, i) => (isNew(leaves[i], plan.prev?.leaves ?? []) ? pop(m, order++, -100) : m));

  // the union: the cut face, then one turn at a time, then the loose end; the tag follows
  let binds = '';
  let tagDelay = 0;
  if (plan.mode === 'graft') {
    unions.forEach((u, k) => {
      const b = p.unions[k];
      if (u.graft !== plan.graft) {
        binds += unionMarkup(b);
        return;
      }
      const base = TIMING.seat;
      const turns = b.turns
        .map((t, n) => {
          const [[ax, ay], [bx, by]] = t.line;
          masks.push(drawOn(`${id}t${n}`, `M${ax} ${ay}L${bx} ${by}`, t.band * 1.4 + 300, boxOf([ax, ay], [bx, by]), { delay: base + n * TIMING.turn, duration: TIMING.turnLong, cap: 'square' }));
          return `<g mask="url(#${id}t${n})">${t.svg}</g>`;
        })
        .join('');
      const end = base + b.turns.length * TIMING.turn + TIMING.turnLong;
      tagDelay = end;
      binds +=
        `<g class="fade" style="--d:${base - 150}ms"><g stroke="${INK}" stroke-width="15" stroke-linejoin="round">${b.face}</g></g>` +
        `<g class="fade" style="--d:${end - 100}ms">${b.loose}</g>` +
        `<g fill="${RAFFIA}" stroke="${INK}" stroke-width="15" stroke-linejoin="round">${turns}</g>`;
    });
    total = Math.max(total, tagDelay + TIMING.tag);
  } else binds = p.unions.map(unionMarkup).join('');

  const html =
    `${p.defs}<defs>${masks.join('')}</defs>` +
    `<g fill="${INK}">${p.wood.map((m, i) => masked(i, m)).join('')}</g>` +
    `<g fill="${BARK}">${p.bark.map((m, i) => masked(i, m)).join('')}</g>` +
    `<g>${greens.join('')}</g><g>${blooms.join('')}</g><g>${binds}</g>`;
  return { html, total, tagDelay };
}
