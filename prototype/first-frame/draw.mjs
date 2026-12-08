// SVG for a grown tree. Integer coordinates only and one <defs> block reused with
// <use>, so the same string stays small enough for a realm to write.
import { along, isqrt, mix, SIDE } from './grow.mjs';

export const INK = '#1E1512';
export const BLOSSOM_HEX = ['#FFFFFF', '#FFC4D4', '#EE5C8E', '#B80F3A', '#FF9533', '#FFD426', '#6E3FB8', '#F2503B'];
export const LEAF_HEX = ['#3F6E24', '#6C9A2E', '#2F5A46', '#8E3B2F'];
export const HEART = ['#FFB21E', '#B80F3A', '#FFE27A', '#FFD426', '#FFF1C2', '#FF7A1A', '#FFD426', '#FFE27A'];
export const BARK = '#4A372D';
export const RAFFIA = '#E9D59C';
export const CUT = '#F4E7C4';

const div = (a, b) => Math.trunc(a / b);
const at = (x, y, len, deg) => {
  const [dx, dy] = along(len, deg);
  return `${x + dx} ${y + dy}`;
};

// five round petals as one outline
function petals(r) {
  const notch = div(r * 44, 100);
  const swell = div(r * 130, 100);
  let d = '';
  for (let i = 0; i < 5; i++) {
    const a = -90 + i * 72;
    if (!i) d += `M${at(0, 0, notch, a - 36)}`;
    d += `C${at(0, 0, swell, a - 33)} ${at(0, 0, swell, a + 33)} ${at(0, 0, notch, a + 36)}`;
  }
  return `${d}Z`;
}

function symbols(woods) {
  let defs = '';
  const done = new Set();
  const doneLeaf = new Set();
  for (const w of woods) {
    if (!done.has(w.blossom)) {
      done.add(w.blossom);
      const c = BLOSSOM_HEX[w.blossom];
      [128, 158, 196].forEach((r, s) => {
        let heart = `<circle r="${div(r * 20, 100)}" fill="${HEART[w.blossom]}"/>`;
        for (let k = 0; k < 5; k++) {
          const [x, y] = along(div(r * 40, 100), -54 + k * 72);
          heart += `<circle cx="${x}" cy="${y}" r="${div(r * 6, 100)}" fill="${INK}"/>`;
        }
        defs += `<g id="f${w.blossom}-${s}"><path d="${petals(r)}" fill="${c}" stroke="${INK}" stroke-width="17" stroke-linejoin="round"/>${heart}</g>`;
      });
      // seen from the side: three overlapping petals standing in their calyx
      SIDE.forEach((r, s) => {
        const q = (a, b) => `${div(r * a, 100)} ${div(r * b, 100)}`;
        const back = `M${q(0, 40)}C${q(-64, 18)} ${q(-62, -100)} ${q(0, -106)}C${q(62, -100)} ${q(64, 18)} ${q(0, 40)}Z`;
        const flank = (m) => `M${q(-3 * m, 46)}C${q(-84 * m, 52)} ${q(-122 * m, -26)} ${q(-88 * m, -70)}C${q(-44 * m, -76)} ${q(-2 * m, -24)} ${q(-3 * m, 46)}Z`;
        const calyx = `M${q(-38, 24)}Q${q(0, 52)} ${q(38, 24)}Q${q(30, 60)} ${q(12, 64)}L${q(10, 94)}L${q(-10, 94)}L${q(-12, 64)}Q${q(-30, 60)} ${q(-38, 24)}Z`;
        defs += `<g id="p${w.blossom}-${s}" fill="${c}" stroke="${INK}" stroke-width="15" stroke-linejoin="round"><path d="${back}"/><path d="${flank(1)}"/><path d="${flank(-1)}"/><path d="${calyx}" fill="${INK}" stroke="none"/></g>`;
      });
      defs += `<g id="u${w.blossom}"><path d="M0 -84C66 -40 64 40 0 52C-64 40 -66 -40 0 -84Z" fill="${c}" stroke="${INK}" stroke-width="17" stroke-linejoin="round"/><path d="M-46 16Q0 46 46 16Q40 58 17 64L15 96L-15 96L-17 64Q-40 58 -46 16Z" fill="${INK}"/></g>`;
    }
    if (!doneLeaf.has(w.leaf)) {
      doneLeaf.add(w.leaf);
      [230, 300].forEach((l, s) => {
        const h = div(l * 42, 100);
        defs += `<g id="l${w.leaf}-${s}"><path d="M0 0Q${div(l, 2)} ${-h} ${l} 0Q${div(l, 2)} ${h} 0 0Z" fill="${LEAF_HEX[w.leaf]}" stroke="${INK}" stroke-width="13" stroke-linejoin="round"/><path d="M0 0H${div(l * 7, 10)}" stroke="${INK}" stroke-width="9"/></g>`;
      });
    }
  }
  return `<defs>${defs}</defs>`;
}

// unit normal scaled to half a width, from direction (dx, dy)
function normal(dx, dy, half) {
  const n = isqrt(dx * dx + dy * dy) || 1;
  return [div(-dy * half, n), div(dx * half, n)];
}

function limb(s) {
  const h0 = div(s.w0, 2);
  const h1 = div(s.w1, 2);
  const hm = div(h0 + h1, 2);
  const [ax, ay] = normal(s.cx - s.x0, s.cy - s.y0, h0);
  const [mx, my] = normal(s.x1 - s.x0, s.y1 - s.y0, hm);
  const [bx, by] = normal(s.x1 - s.cx, s.y1 - s.cy, h1);
  let d = `M${s.x0 + ax} ${s.y0 + ay}Q${s.cx + mx} ${s.cy + my} ${s.x1 + bx} ${s.y1 + by}L${s.x1 - bx} ${s.y1 - by}Q${s.cx - mx} ${s.cy - my} ${s.x0 - ax} ${s.y0 - ay}Z`;
  // the root flare is its own path: sharing one with the limb cut a hole in it
  let flare = '';
  if (s.parent < 0) {
    // it joins low down, on the very edges the trunk is drawn with
    const t = 150;
    const u = 1000 - t;
    const edge = (sign) => [
      div(u * u * (s.x0 + sign * ax) + 2 * u * t * (s.cx + sign * mx) + t * t * (s.x1 + sign * bx), 1000000),
      div(u * u * (s.y0 + sign * ay) + 2 * u * t * (s.cy + sign * my) + t * t * (s.y1 + sign * by), 1000000),
    ];
    const [l, r] = [edge(1), edge(-1)].sort((p, q) => p[0] - q[0]);
    const foot = div(s.w0 * 90, 100);
    flare = `<path d="M${s.x0 - foot} 0Q${l[0] + 12} -60 ${l[0] + 6} ${l[1]}L${r[0] - 6} ${r[1]}Q${r[0] - 12} -60 ${s.x0 + foot} 0Z"/>`;
  }
  // a grafted stock ends in a slanting shoulder; every other end is rounded
  let end = `<circle cx="${s.x1}" cy="${s.y1}" r="${h1}"/>`;
  if (s.cut) {
    const [dx, dy] = along(150, s.ang);
    end = `<path d="M${s.x1 + bx} ${s.y1 + by}L${s.x1 + div(bx * 85, 100) + dx} ${s.y1 + div(by * 85, 100) + dy}L${s.x1 - bx} ${s.y1 - by}Z"/>`;
  }
  return `<path d="${d}"/>${flare}${end}`;
}

// bark of plum and cherry: uneven marks running in from the edge of old wood
function bands(s) {
  if (s.w1 < 200) return '';
  let out = '';
  const count = 2 + (mix(s.id, s.wood + 1, 29) % 3);
  for (let k = 0; k < count; k++) {
    const t = div(1000 * k, count) + 90 + (mix(s.id, s.wood + 1, 30 + k) % div(700, count));
    const u = 1000 - t;
    const px = div(u * u * s.x0 + 2 * u * t * s.cx + t * t * s.x1, 1000000);
    const py = div(u * u * s.y0 + 2 * u * t * s.cy + t * t * s.y1, 1000000);
    const w = s.w0 + div((s.w1 - s.w0) * t, 1000);
    const h = mix(s.id, s.wood + 1, 40 + k);
    const side = h & 1 ? 1 : -1;
    const reach = 25 + ((h >>> 3) % 50);
    const thick = div(w, 14) + ((h >>> 9) % 24);
    const [ex, ey] = normal(s.x1 - s.x0, s.y1 - s.y0, (div(w, 2) - 8) * side);
    const [ix, iy] = normal(s.x1 - s.x0, s.y1 - s.y0, (div(w, 2) - div(w * reach, 100)) * side);
    const mx = px + div(ex + ix, 2);
    const my = py + div(ey + iy, 2);
    out += `<path d="M${px + ex} ${py + ey}Q${mx} ${my} ${px + ix} ${py + iy}Q${mx} ${my + thick * 2} ${px + ex} ${py + ey + thick}Z"/>`;
  }
  return out;
}

// the union: a slanting cut face in the stock, then flat raffia wound round it,
// turn by uneven turn, following the wood (art director ruling 2 Dec: eight near-parallel turns, no crossing turn)
function binding(u, segments) {
  const stock = segments[u.segment];
  const scion = segments[u.scion];
  // the wood d units from the union: point, direction (length 1000) and width
  const spot = (d) => {
    const s = d < 0 ? stock : scion;
    const t = Math.min(Math.max(d < 0 ? 1000 + div(d * 1000, stock.len) : div(d * 1000, scion.len), 0), 1000);
    const r = 1000 - t;
    const x = div(r * r * s.x0 + 2 * r * t * s.cx + t * t * s.x1, 1000000);
    const y = div(r * r * s.y0 + 2 * r * t * s.cy + t * t * s.y1, 1000000);
    const dx = r * (s.cx - s.x0) + t * (s.x1 - s.cx);
    const dy = r * (s.cy - s.y0) + t * (s.y1 - s.cy);
    const n = isqrt(dx * dx + dy * dy) || 1;
    return [x, y, div(dx * 1000, n), div(dy * 1000, n), s.w0 + div((s.w1 - s.w0) * t, 1000)];
  };
  const pt = (d, across) => {
    const [x, y, tx, ty] = spot(d);
    return [x + div(-ty * across, 1000), y + div(tx * across, 1000)];
  };
  const p = (d, across) => pt(d, across).join(' ');
  const half = (d) => div(spot(d)[4], 2) + 20;
  const step = div(u.below + u.above, 8);
  const long = Math.min(520, div(stock.len, 5));
  const w = u.width;
  const low = -u.below;
  const face = `<path d="M${p(low - long, -div(w, 10))}Q${p(low - div(long, 2), div(w * 46, 100))} ${p(low + step, div(w, 6))}Q${p(low - div(long, 2), -div(w * 24, 100))} ${p(low - long, -div(w, 10))}Z" fill="${CUT}"/>`;
  const ribbon = (from, to, band, bow) => {
    const a = half(from);
    const b = half(to);
    const mid = div(from + to, 2) + bow;
    // line: the way across the wood from edge to edge, for a reveal that winds the turn on (the app's motion)
    return { svg: `<path d="M${p(from, -a)}Q${p(mid, 0)} ${p(to, b)}L${p(to + band, b)}Q${p(mid + band, 0)} ${p(from + band, -a)}Z"/>`, line: [pt(from, -a), pt(to, b)], band };
  };
  const turns = [];
  for (let k = 0; k < 8; k++) {
    const h = mix(stock.id, stock.wood + 1, 60 + k);
    const from = low + k * step;
    const tilt = (h & 1 ? 1 : -1) * div(step * (6 + ((h >>> 1) % 17)), 100);
    turns.push(ribbon(from, from + tilt, div(step * (112 + ((h >>> 7) % 24)), 100), div(step, 4)));
  }
  // the loose end leaves the wrap on the lower side of the wood, between the cut face and the
  // scion, and hangs clear of both, curling toward the scion
  const mid = low + step * 4;
  const x = spot(mid);
  const a = half(mid);
  const side = x[2] >= 0 ? 1 : -1;
  const tail = `M${x[0] + div(-x[3] * a * side, 1000)} ${x[1] + div(x[2] * a * side, 1000)}q${80 * side} 25 ${95 * side} 120t${-50 * side} 140`;
  const loose = `<path d="${tail}" fill="none" stroke="${INK}" stroke-width="50" stroke-linecap="round"/><path d="${tail}" fill="none" stroke="${RAFFIA}" stroke-width="24" stroke-linecap="round"/>`;
  return { face, loose, turns };
}

/** One union as markup: the cut face, the loose end and the raffia turns. */
export const unionMarkup = (b) =>
  `<g stroke="${INK}" stroke-width="15" stroke-linejoin="round">${b.face}</g>${b.loose}<g fill="${RAFFIA}" stroke="${INK}" stroke-width="15" stroke-linejoin="round">${b.turns.map((t) => t.svg).join('')}</g>`;

/**
 * The tree in pieces, in the order they are painted: wood (and its bark marks) per segment, leaves, blossom,
 * and each union as { face, loose, turns }. treeMarkup joins them; the app animates them one by one.
 */
export function treeParts(grown) {
  const { segments, woods, flowers, leaves, unions } = grown;
  return {
    defs: symbols(woods),
    wood: segments.map((s) => limb(s)),
    bark: segments.map((s) => bands(s)),
    leaves: leaves.map((l) => `<use href="#l${woods[l.wood].leaf}-${l.size}" transform="translate(${l.x} ${l.y}) rotate(${l.rot})"/>`),
    blooms: flowers.map((f) => {
      const c = woods[f.wood].blossom;
      const id = f.kind === 2 ? `u${c}` : `${f.kind ? 'p' : 'f'}${c}-${f.size}`;
      return `<use href="#${id}" transform="translate(${f.x} ${f.y}) rotate(${f.rot})"/>`;
    }),
    unions: unions.map((u) => binding(u, segments)),
  };
}

/** The tree alone, in tree coordinates (root at 0 0). */
export function treeMarkup(grown) {
  const p = treeParts(grown);
  return `${p.defs}<g fill="${INK}">${p.wood.join('')}</g><g fill="${BARK}">${p.bark.join('')}</g><g>${p.leaves.join('')}</g><g>${p.blooms.join('')}</g><g>${p.unions.map(unionMarkup).join('')}</g>`;
}

/** A complete picture with its own sky: what the realm would serve to gnoweb. */
export function pictureSVG(grown) {
  const b = grown.bounds;
  const pad = 400;
  const w = Math.max(b.maxX - b.minX + pad * 2, 6000);
  const top = Math.min(b.minY - pad, -6000);
  const left = div(b.minX + b.maxX, 2) - div(w, 2);
  const h = -top + 500;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${w} ${h}" width="${div(w, 10)}" height="${div(h, 10)}"><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#74AEE0"/><stop offset="0.4" stop-color="#A9D0EE"/><stop offset="1" stop-color="#DCEEF8"/></linearGradient><rect x="${left}" y="${top}" width="${w}" height="${h}" fill="url(#sky)"/>${treeMarkup(grown)}<rect x="${left}" y="0" width="${w}" height="500" fill="${INK}"/></svg>`;
}
