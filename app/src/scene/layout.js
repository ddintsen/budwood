// Where the tree stands and where its tags hang. The tree is as large as it can be while no wood or
// blossom touches words, buttons or the right edge; on a phone or an upright screen the whole tree
// stands under the words. Elements that must stay clear carry data-keep ("box" for a block that is
// kept clear as a whole, otherwise each line of text); data-keep="ground" marks the actions that
// move into the ground band on a phone.
import { bez, gap, along } from '../rules.js';

/** Points that stand for the drawn tree: [x, y, radius] in screen px. */
function drawn(grown, x, ground, s) {
  const out = [];
  for (const g of grown.segments) {
    for (let t = 0; t <= 1000; t += 125) {
      const u = 1000 - t;
      const px = (u * u * g.x0 + 2 * u * t * g.cx + t * t * g.x1) / 1e6;
      const py = (u * u * g.y0 + 2 * u * t * g.cy + t * t * g.y1) / 1e6;
      out.push([x + px * s, ground + py * s, ((g.w0 + g.w1) / 4) * s]);
    }
  }
  for (const f of grown.flowers) out.push([x + f.x * s, ground + f.y * s, 150 * s]);
  return out;
}

const hits = (points, r, pad = 0) =>
  points.filter(([px, py, pr]) => px + pr > r.left - pad && px - pr < r.right + pad && py + pr > r.top - pad && py - pr < r.bottom + pad).length;

const SKY_GAP = 56; // px of sky between the last line of words and the crown on a phone
const MAX_SINK = 110; // the words never come down further than this

/** Boxes of everything that must stay clear: each line of words, and each box. */
export function keepRects(root = document) {
  const range = document.createRange();
  const out = [];
  for (const e of root.querySelectorAll('[data-keep]')) {
    const mode = e.dataset.keep;
    if (mode === 'text') {
      range.selectNodeContents(e);
      out.push(...range.getClientRects());
    } else out.push(e.getBoundingClientRect());
  }
  const x = globalThis.scrollX || 0;
  const y = globalThis.scrollY || 0; // page coordinates: the scene is at the top of the page and scrolls with it
  return out.filter((r) => r.width > 0 && r.height > 0).map((r) => ({ left: r.left + x, right: r.right + x, top: r.top + y, bottom: r.bottom + y, width: r.width, height: r.height }));
}

/**
 * grown: the grown tree. env: { W, H, ground (px of the ground band), phone, keep (rects), stackTop }.
 * Returns { scale, x } for the stage transform translate(x, ground-line) scale(scale).
 */
export function fitTree(grown, env) {
  const { W, H, phone, keep, stackTop } = env;
  const groundLine = H - env.ground;
  const b = grown.bounds;
  const tw = b.maxX - b.minX;
  const th = -b.minY;
  const stacked = phone || H > W;
  if (stacked) {
    const side = phone ? 16 : 32;
    // a wide crown is limited by the width and leaves sky between the words and the tree: on a phone the words
    // come down to within SKY_GAP of the crown (at most MAX_SINK), so the sky above the tree is not left empty
    const base = stackTop - (env.sink || 0);
    const across = (W - side * 2) / tw;
    let s = Math.min((groundLine - base) / th, across);
    const sink = phone ? Math.max(0, Math.min(Math.round(groundLine - th * s - base - (env.skyGap ?? SKY_GAP)), env.maxSink ?? MAX_SINK)) : 0;
    s = Math.min((groundLine - base - sink) / th, across);
    return { scale: s, x: W / 2 - ((b.minX + b.maxX) / 2) * s, groundLine, sink };
  }
  let s = (groundLine - 36) / th;
  let x = 0;
  const clash = () => {
    const points = drawn(grown, x, groundLine, s);
    return keep.some((r) => hits(points, r, 20));
  };
  for (let i = 0; i < 60; i++, s *= 0.985) {
    let found = false;
    for (let right = W - 36; right >= W - 150 && !found; right -= 12) {
      x = right - b.maxX * s;
      found = !clash();
    }
    if (found) break;
  }
  return { scale: s, x, groundLine };
}

/** Hangs a tag near each union, over no tree and no words; returns what to draw for each. */
export function placeTags(grown, tags, fit, env, sizes) {
  const { W, phone } = env;
  const keep = [...env.keep, ...(env.clear ?? [])];
  const { x, scale: s, groundLine } = fit;
  const placed = [];
  const base = drawn(grown, x, groundLine, s);
  const margin = phone ? 16 : 64;
  tags.forEach((tag, k) => {
    const u = grown.unions[tag.union];
    if (!u) return;
    const ux = x + u.x * s;
    const uy = groundLine + u.y * s;
    const { w: tw, h: th } = sizes[k];
    const hole = phone ? [13, th / 2] : [18, 23];
    const points = [...base];
    const stock = grown.segments[u.segment];
    for (let j = 0; j <= 8; j++) {
      const t = 1 - (u.below / stock.len) * (j / 8);
      const [px, py] = bez(stock, Math.round(t * 1000));
      for (let i = 0; i < 5; i++) points.push([x + px * s, groundLine + py * s, 300 * s]);
    }
    const away = points.filter(([px, py]) => Math.hypot(px - ux, py - uy) > 460 * s);
    const crossings = (hx, hy) => {
      let n = 0;
      for (let t = 0.2; t < 0.95; t += 0.08) {
        const qx = ux + (hx - ux) * t;
        const qy = uy + (hy - uy) * t;
        if (away.some(([px, py, pr]) => Math.hypot(px - qx, py - qy) < pr)) n++;
      }
      return n;
    };
    // The tag hangs close to its union, clear of wood and of words. The search runs in passes, from the
    // wanted case (string at most 80 px, tag 20 px clear of any wood) to looser ones, and takes the first
    // pass that finds a place: a crown too dense for the first still gets a tag, a little further off.
    const passes = phone ? [[14, 80], [8, 130], [2, 220]] : [[20, 80], [12, 130], [2, 240]];
    const search = (pad, longest) => {
      let found = null;
      for (let dx = -320; dx <= 240; dx += 6) {
        for (let dy = -40; dy <= 220; dy += 6) {
          const left = Math.round(ux + dx);
          const top = Math.round(uy + dy);
          const r = { left, top, right: left + tw, bottom: top + th };
          if (r.left < margin || r.right > W - margin || r.bottom > groundLine - 14) continue;
          if (keep.some((t) => r.left < t.right + 16 && r.right > t.left - 16 && r.top < t.bottom + 12 && r.bottom > t.top - 12)) continue;
          if (placed.some((p) => r.left < p.right + 10 && r.right > p.left - 10 && r.top < p.bottom + 10 && r.bottom > p.top - 10)) continue;
          const hx = left + tw / 2 < ux ? tw - hole[0] : hole[0];
          const reach = Math.hypot(left + hx - ux, top + hole[1] - uy);
          if (reach < (phone ? 34 : 56) || reach > longest) continue;
          const touching = hits(points, r, pad);
          if (touching > 0 && pad > 2) continue;
          const score = touching * 40 + crossings(left + hx, top + hole[1]) * 90 + reach + (dy < 20 ? 30 : 0);
          if (!found || score < found.score) found = { left, top, score };
        }
      }
      return found;
    };
    let best = null;
    for (const [pad, longest] of passes) {
      best = search(pad, longest);
      if (best) break;
    }
    if (!best) best = { left: margin, top: groundLine - th - 14 - k * (th + 8) };
    const holeRight = best.left + tw / 2 < ux;
    const hx = best.left + (holeRight ? tw - hole[0] : hole[0]);
    const hy = best.top + hole[1];
    const far = Math.hypot(hx - ux, hy - uy) || 1;
    const edge = Math.min(u.width * 0.5 * s, far * 0.5);
    const sx = ux + ((hx - ux) / far) * edge;
    const sy = uy + ((hy - uy) / far) * edge;
    placed.push({ left: best.left, top: best.top, right: best.left + tw, bottom: best.top + th });
    tag.place = { left: best.left, top: best.top, holeRight, d: `M${sx} ${sy}Q${sx + (hx - sx) * 0.2} ${hy + 14} ${hx} ${hy}`, kx: hx, ky: hy };
  });
  return tags;
}

export { along, gap };
