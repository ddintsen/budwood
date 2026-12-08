// The grown tree as meshes. The segments of the picture plane are joined into whole limbs (a segment and the one
// that carries on from it make one tube, so a limb has no bead joints), given depth from depth.js, a collar where
// they leave their parent, root lobes at the ground and an uneven bark surface. Unions get a flat raffia ribbon of
// nine turns with a knot and two tails, a pale cut face and a cut end with its rings inside a lip of bark. Blossom,
// buds and leaves come from flora.js. Pure arrays in, typed arrays out: no WebGL here, so tests can check them.
import { RAFFIA, CUT } from '../rules.js';
import { depths, unit, quad, zAt } from './depth.js';
import { placeFlora, normalsOf, hex, v3 } from './flora.js';

export const K = 0.001; // world units per tree unit: a tree 6000 units high stands 6 high
const TAU = Math.PI * 2;
const CORD = { shade: hex('#B5965A'), body: hex(RAFFIA), light: hex(CUT) };
const CAMBIUM = hex('#9DB36A');

/** A point of the world at tree coordinates (x, y down) and depth z. */
const world = (x, y, z) => [x * K, -y * K, z * K];

// ---- value noise on a lattice, for the unevenness of bark
const lattice = (x, y, z) => unit(x * 73 + 11, y * 179 + 7, z * 283 + 3);
function noise(x, y, z) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const fx = s(x - xi);
  const fy = s(y - yi);
  const fz = s(z - zi);
  const mix = (a, b, t) => a + (b - a) * t;
  const face = (k) => mix(mix(lattice(xi, yi, zi + k), lattice(xi + 1, yi, zi + k), fx), mix(lattice(xi, yi + 1, zi + k), lattice(xi + 1, yi + 1, zi + k), fx), fy);
  return mix(face(0), face(1), fz);
}

/** A growing list of triangles with the per-vertex data the materials read. */
class Soup {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.col = [];
    this.uv = [];
    this.cen = [];
    this.grow = [];
    this.idx = [];
  }
  get count() {
    return this.pos.length / 3;
  }
  vertex(p, n, c, uv, cen, grow) {
    this.pos.push(p[0], p[1], p[2]);
    this.nor.push(n[0], n[1], n[2]);
    this.col.push(c[0], c[1], c[2]);
    this.uv.push(uv[0], uv[1]);
    this.cen.push(cen[0], cen[1], cen[2]);
    this.grow.push(grow[0], grow[1]);
    return this.count - 1;
  }
  tri(a, b, c) {
    this.idx.push(a, b, c);
  }
  /** Quads between ring k and ring k+1 of `across` vertices each, from vertex `base`; wraps when closed. */
  rings(base, count, across, closed = false) {
    const quads = closed ? across : across - 1;
    for (let k = 0; k < count - 1; k++) {
      for (let j = 0; j < quads; j++) {
        const a = base + k * across + j;
        const b = base + k * across + ((j + 1) % across);
        this.tri(a, b, a + across);
        this.tri(b, b + across, a + across);
      }
    }
  }
  arrays(computeNormals = false) {
    const position = new Float32Array(this.pos);
    const index = this.count > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx);
    return {
      position,
      normal: computeNormals ? normalsOf(position, index) : new Float32Array(this.nor),
      color: new Float32Array(this.col),
      uv: new Float32Array(this.uv),
      centre: new Float32Array(this.cen),
      grow: new Float32Array(this.grow),
      index,
    };
  }
}

/** Old wood is stout: from a bough's width up, the trunk takes up to two fifths more than the plain drawing gives it. */
const stout = (w) => {
  const k = Math.min(Math.max((w - 180) / 260, 0), 1);
  return 1 + 0.4 * k * k * (3 - 2 * k);
};
const radiusAt = (s, t) => {
  const w = s.w0 + (s.w1 - s.w0) * t;
  return (w / 2) * K * stout(w);
};

/** Smooth bump 0..1..0 over [a, b] */
const bump = (x, a, b) => {
  const k = (x - a) / (b - a);
  return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI) ** 0.8;
};

/** The segments joined into limbs: a segment and its thickest continuation from its end make one limb. */
export function limbs(grown, minW = 0) {
  const seg = grown.segments;
  const kids = seg.map(() => []);
  seg.forEach((s, i) => s.parent >= 0 && kids[s.parent].push(i));
  const next = new Int32Array(seg.length).fill(-1);
  const taken = new Uint8Array(seg.length);
  const keep = (i) => !minW || seg[i].w0 >= minW || seg[i].parent < 0;
  seg.forEach((s, i) => {
    if (s.cut || !keep(i)) return;
    let best = -1;
    for (const k of kids[i]) {
      const c = seg[k];
      if (keep(k) && !taken[k] && c.wood === s.wood && Math.hypot(c.x0 - s.x1, c.y0 - s.y1) < 4 && (best < 0 || c.w0 > seg[best].w0)) best = k;
    }
    next[i] = best;
    if (best >= 0) taken[best] = 1;
  });
  const out = [];
  seg.forEach((s, i) => {
    if (taken[i] || !keep(i)) return;
    const chain = [i];
    for (let k = next[i]; k >= 0; k = next[k]) chain.push(k);
    out.push(chain);
  });
  return out;
}

/**
 * quality: { per (samples per world unit of length), fine (radial detail 0..1), minW, bare (far trees: no flora,
 * no unions), counts (flora per point of the data, see flora.js) }. growth (from growth.js): { segment(i) ->
 * [start, end, from] | null, cord(union) -> [start, end] | null }, times in ms; none means no motion.
 */
export function buildTree(grown, quality = {}, growth = null) {
  const per = quality.per ?? 7;
  const fine = quality.fine ?? 1;
  const d = depths(grown);
  const seg = grown.segments;
  const wood = new Soup();
  const cord = new Soup();
  const face = new Soup();
  const mids = new Float32Array(seg.length * 3);
  const box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  const grow = (i) => growth?.segment(i) ?? [0, 0, 0];
  // blossom and leaf open when their wood has arrived; on wood that only lengthens they stay as they are
  const startOf = (i) => {
    const g = growth?.segment(i);
    return g && g[1] > g[0] && !g[2] ? g[1] : -1;
  };
  const unionOf = new Map(); // segment index -> union, for the swelling
  for (const u of quality.bare ? [] : grown.unions) {
    unionOf.set(u.segment, u);
    unionOf.set(u.scion, u);
  }
  const kids = seg.map(() => []);
  seg.forEach((s, i) => s.parent >= 0 && kids[s.parent].push(i));

  const pointAt = (i, t) => {
    const [x, y] = quad(seg[i], t);
    return world(x, y, zAt(d, i, t));
  };

  // ---- limbs
  for (const chain of limbs(grown, quality.minW ?? 0)) {
    const first = seg[chain[0]];
    const pts = [];
    chain.forEach((i, c) => {
      const s = seg[i];
      const len = Math.hypot(s.x1 - s.x0, s.y1 - s.y0) * K;
      const n = Math.max(3, Math.min(18, Math.round(len * per)));
      for (let k = c ? 1 : 0; k <= n; k++) {
        const t = k / n;
        let r = radiusAt(s, t);
        const un = unionOf.get(i);
        if (un) r *= 1 + 0.16 * (un.segment === i ? bump(t, 0.72, 1.08) : bump(t, -0.08, 0.3)); // the swelling at a union
        pts.push({ i, t, p: pointAt(i, t), r, step: 1 / n });
      }
      mids.set(pointAt(i, 0.52), i * 3);
    });
    // radii flow along the limb, without a step at a segment's end
    for (let pass = 0; pass < 2; pass++) {
      const r = pts.map((q) => q.r);
      for (let k = 1; k < pts.length - 1; k++) pts[k].r = (r[k - 1] + 2 * r[k] + r[k + 1]) / 4;
    }
    const root = first.parent < 0;
    const grafted = !quality.bare && grown.unions.some((u) => u.scion === chain[0]);
    if (!root && !grafted) {
      // a collar where the limb leaves its parent, never wider than the parent there
      const p = first.parent;
      let rp = radiusAt(seg[p], 0.5);
      let bd = Infinity;
      for (let k = 0; k <= 10; k++) {
        const q = pointAt(p, k / 10);
        const dd = Math.hypot(q[0] - pts[0].p[0], q[1] - pts[0].p[1], q[2] - pts[0].p[2]);
        if (dd < bd) ((bd = dd), (rp = radiusAt(seg[p], k / 10)));
      }
      const r0 = Math.min(pts[0].r, rp * 0.9);
      const reach = r0 * 4;
      let arc = 0;
      pts.forEach((q, k) => {
        if (k) arc += Math.hypot(...v3.sub(q.p, pts[k - 1].p));
        if (arc < reach) q.r = Math.min(Math.min(q.r, r0) * (1 + 0.42 * (1 - arc / reach) ** 2), rp * 0.97);
        q.crotch = Math.max(0, 1 - arc / (reach * 1.4));
      });
    }
    if (root) {
      // the trunk goes into the ground
      const r0 = pts[0].r;
      pts.unshift(
        { ...pts[0], p: v3.add(pts[0].p, [0, -0.42, 0]), r: r0 * 1.25, below: true },
        { ...pts[0], p: v3.add(pts[0].p, [0, -0.14, 0]), r: r0 * 1.06, below: true },
      );
    }
    const tip = !seg[chain[chain.length - 1]].cut;
    if (tip) {
      const last = pts[pts.length - 1];
      const prev = pts[pts.length - 2];
      const T = v3.norm(v3.sub(last.p, prev.p));
      for (const a of [35, 65, 89]) {
        const rad = (a * Math.PI) / 180;
        pts.push({ ...last, p: v3.add(last.p, v3.mul(T, Math.sin(rad) * last.r * 1.4)), r: Math.max(last.r * Math.cos(rad), 0.0015), cap: true });
      }
    }
    const rMax = Math.max(...pts.map((q) => q.r));
    const sides = Math.max(3, Math.round((rMax > 0.12 ? 22 : rMax > 0.065 ? 15 : rMax > 0.032 ? 10 : 7) * fine));
    const uRep = Math.max(1, Math.round((TAU * (root ? pts[2]?.r ?? rMax : pts[0].r)) / 1.2));
    const base = wood.count;
    let B = null;
    let arc = 0;
    pts.forEach((q, k) => {
      const a = pts[Math.max(k - 1, 0)].p;
      const b = pts[Math.min(k + 1, pts.length - 1)].p;
      const T = v3.norm(v3.sub(b, a));
      if (!B) {
        B = v3.cross(T, [0, 0, 1]);
        if (Math.hypot(...B) < 1e-3) B = v3.cross(T, [1, 0, 0]);
      }
      B = v3.norm(v3.sub(B, v3.mul(T, v3.dot(B, T)))); // carried along the limb, so the bark never twists
      const N = v3.cross(T, B);
      if (k) arc += Math.hypot(...v3.sub(q.p, pts[k - 1].p));
      const [g0, g1, from = 0] = grow(q.i);
      const share = (q.t - from) / (1 - from);
      const start = g0 + (g1 - g0) * share;
      const g = g1 > g0 && (share > 0 || !from) ? [start, start + ((g1 - g0) * q.step) / (1 - from)] : [0, 0];
      const thick = Math.min(Math.max((q.r - 0.018) / 0.09, 0), 1);
      const flare = root ? Math.max(0, 1 - Math.max(q.p[1], 0) / 0.62) ** 2.2 : 0;
      for (let j = 0; j <= sides; j++) {
        const th = (j / sides) * TAU;
        const dir = v3.add(v3.mul(B, Math.cos(th)), v3.mul(N, Math.sin(th)));
        let r = q.r;
        const at = v3.add(q.p, v3.mul(dir, q.r));
        if (!q.cap && !quality.bare) {
          // knots and furrows, and furrows running along old wood
          r *= 1 + (noise(at[0] * 9, at[1] * 9, at[2] * 9) - 0.5) * (0.1 + 0.16 * thick);
          r *= 1 + (noise(at[0] * 3.1 + 5, at[1] * 3.1, at[2] * 3.1) - 0.5) * 0.14 * thick;
          r *= 1 + (noise(j % sides === 0 ? 0 : th * 3.4, arc * 1.7, chain[0]) - 0.5) * 0.12 * thick;
        }
        if (flare > 0) {
          // root lobes spreading into the soil
          const lobe = Math.max(0, Math.cos(5 * th + 1.1)) ** 2 + 0.5 * Math.max(0, Math.cos(3 * th + 2.7)) ** 2;
          r *= 1 + flare * (0.45 + 0.85 * lobe);
        }
        const p = v3.add(q.p, v3.mul(dir, r));
        // what the colour carries: x how old (thick) the wood is, y shade in crotches and at the ground, z tint
        let ao = 1 - 0.3 * (q.crotch ?? 0);
        if (root) ao *= 0.72 + 0.28 * Math.min(Math.max(q.p[1] / 0.7, 0), 1);
        const tint = 0.5 + (noise(at[0] * 2.2, at[1] * 2.2 + 9, at[2] * 2.2) - 0.5) * 1.2;
        wood.vertex(p, dir, [thick, ao, tint], [(j / sides) * uRep, arc / 1.2], q.p, g);
        if (!q.below) {
          for (let c = 0; c < 3; c++) {
            box.min[c] = Math.min(box.min[c], p[c]);
            box.max[c] = Math.max(box.max[c], p[c]);
          }
        }
      }
    });
    wood.rings(base, pts.length, sides + 1);
  }
  const woodArrays = wood.arrays(true);
  seamNormals(woodArrays);

  // ---- unions: cut face, cut end and cord
  const anchors = [];
  for (const [k0, u] of (quality.bare ? [] : grown.unions).entries()) {
    const stock = seg[u.segment];
    const scion = seg[u.scion];
    const si = u.segment;
    const ci = u.scion;
    // the wood dd tree units from the union: stock below (dd < 0), cutting above (dd > 0)
    const spot = (dd) => {
      const onStock = dd < 0;
      const s = onStock ? stock : scion;
      const idx = onStock ? si : ci;
      const len = Math.hypot(s.x1 - s.x0, s.y1 - s.y0) * 1.04 || 1;
      const t = Math.min(Math.max(onStock ? 1 + dd / len : dd / len, 0), 1);
      let r = radiusAt(s, t);
      r *= 1 + 0.16 * (onStock ? bump(t, 0.72, 1.08) : bump(t, -0.08, 0.3));
      const u0 = 1 - t;
      const dx = 2 * (u0 * (s.cx - s.x0) + t * (s.x1 - s.cx));
      const dy = 2 * (u0 * (s.cy - s.y0) + t * (s.y1 - s.cy));
      const T = v3.norm([dx, -dy, d.z1[idx] - d.z0[idx]]);
      let B = v3.cross(T, [0, 0, 1]);
      if (Math.hypot(...B) < 1e-3) B = v3.cross(T, [1, 0, 0]);
      B = v3.norm(B);
      return { P: pointAt(idx, t), T, B, N: v3.cross(T, B), r };
    };
    anchors.push(((p) => ({ x: p[0], y: p[1], z: p[2] }))(spot(0).P));
    // raffia: a flat ribbon .045 wide wound nine turns over .55 of wood, mostly below the union
    const low = -Math.min(330, stock.len * 0.7);
    const high = Math.min(220, scion.len * 0.75);
    const span = high - low;
    const turns = 9;
    const per2 = 26;
    const count = turns * per2;
    const half = 0.0225;
    const base = cord.count;
    const g = growth?.cord(k0) ?? grow(ci);
    const faceGrow = grow(ci);
    const seedAt = unit(si, ci, 9) * 6;
    const at = (tau) => low + span * (tau / turns) + Math.sin(tau * 2.3 + seedAt) * (span / turns) * 0.14;
    const around = (f, th) => v3.add(v3.mul(f.B, Math.cos(th)), v3.mul(f.N, Math.sin(th)));
    let arcLen = 0;
    let prev = null;
    for (let q = 0; q <= count; q++) {
      const tau = (q / count) * turns;
      const f = spot(at(tau));
      const radial = around(f, tau * TAU + 0.6);
      const c = v3.add(f.P, v3.mul(radial, f.r + 0.007 + 0.004 * Math.sin(tau * 19 + seedAt) * Math.sin(tau * 3.1)));
      if (prev) arcLen += Math.hypot(...v3.sub(c, prev));
      prev = c;
      const wide = half * Math.min(1, Math.min(q, count - q) / 9 + 0.35) * (0.86 + 0.28 * Math.sin(tau * 7.7 + seedAt) ** 2);
      const tone = 0.5 + 0.5 * Math.sin(Math.floor(tau) * 2.4 + 1);
      const gq = [g[0] + (g[1] - g[0]) * (q / count), g[0] + (g[1] - g[0]) * (q / count) + 70];
      const mixIn = (a, b, k) => [a[0] * (1 - k) + b[0] * k, a[1] * (1 - k) + b[1] * k, a[2] * (1 - k) + b[2] * k];
      const body = mixIn(CORD.body, CORD.shade, tone * 0.55);
      for (const side of [1, 0, -1]) { // across against the grain of the wood, so the ribbon's face looks outward
        const n = v3.norm(v3.add(radial, v3.mul(f.T, side * 0.55)));
        const p = v3.add(c, v3.add(v3.mul(f.T, side * wide), v3.mul(radial, side ? 0 : 0.006)));
        cord.vertex(p, n, side ? mixIn(body, CORD.shade, 0.5) : body, [arcLen / 0.11, (side + 1) / 2], c, gq);
      }
    }
    cord.rings(base, count + 1, 3);
    // the knot where the ribbon ties off, and its two tails
    const end = spot(at(turns));
    const out = around(end, turns * TAU + 0.6);
    const knot = v3.add(end.P, v3.mul(out, end.r + 0.026));
    blob(cord, knot, 0.036, CORD.body, g);
    for (let k = 0; k < 2; k++) {
      const reach = k ? 0.44 : 0.6;
      const pts = [];
      for (let q = 0; q <= 16; q++) {
        const e = q / 16;
        pts.push([
          knot[0] + out[0] * 0.08 * Math.sin(e * 1.7) + (k ? -0.07 : 0.1) * e + Math.sin(e * 6 + k * 2) * 0.016 * e,
          knot[1] - reach * (0.66 * e + 0.34 * e * e) + out[1] * 0.02 * e,
          knot[2] + out[2] * 0.07 * Math.sin(e * 1.7) + 0.03 * e + Math.cos(e * 4.5 + k) * 0.014 * e,
        ]);
      }
      ribbon(cord, pts, k ? 0.016 : 0.019, k ? CORD.shade : CORD.body, g, seedAt + k * 2);
    }
    // the cut face on the stock below the wrap, ringed by green cambium, and the cut end of the stock itself
    const faceLow = low - Math.min(520, stock.len / 5);
    const faceHigh = low + (span / turns) * 1.4;
    lens(face, spot, faceLow, faceHigh, 0.52, CAMBIUM, 1.0, faceGrow);
    lens(face, spot, faceLow + 40, faceHigh - 30, 0.38, hex(CUT), 2.0, faceGrow);
    cutEnd(face, spot(-1), faceGrow);
  }

  // ---- blossom and leaf: which wood each hangs on
  const samples = [];
  if (!quality.bare) {
    seg.forEach((s, i) => {
      for (let k = 0; k <= 8; k++) {
        const [x, y] = quad(s, k / 8);
        samples.push({ x, y, i, t: k / 8, wood: s.wood });
      }
    });
  }
  const hosts = (x, y, w) => {
    let best = null;
    let bd = Infinity;
    for (const p of samples) {
      if (p.wood !== w) continue;
      const dd = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (dd < bd) ((bd = dd), (best = p));
    }
    if (!best) return { i: 0, z: (unit(Math.round(x), Math.round(y), 5) - 0.5) * 1500 };
    return { i: best.i, z: zAt(d, best.i, best.t) };
  };
  const flora = quality.bare ? null : placeFlora(grown, { hosts, world, startOf, counts: quality.counts, K });
  return { wood: woodArrays, cord: cord.arrays(), face: face.arrays(), flora, anchors, mids, box, depth: d };
}

/** A tube's first and last vertex of each ring share a place; give them one normal so no seam shows. */
function seamNormals({ position, normal }) {
  const at = new Map();
  const key = (q) => `${position[q * 3].toFixed(5)},${position[q * 3 + 1].toFixed(5)},${position[q * 3 + 2].toFixed(5)}`;
  for (let q = 0; q < position.length / 3; q++) {
    const k = key(q);
    const o = at.get(k);
    if (o === undefined) at.set(k, q);
    else {
      for (let c = 0; c < 3; c++) {
        const m = (normal[o * 3 + c] + normal[q * 3 + c]) / 2;
        normal[o * 3 + c] = normal[q * 3 + c] = m;
      }
    }
  }
}

/** A small knot. */
function blob(soup, c, r, color, grow) {
  const rows = [-1, -0.7, -0.2, 0.35, 0.8, 1];
  const sides = 8;
  const base = soup.count;
  rows.forEach((h) => {
    const w = Math.sqrt(Math.max(0, 1 - h * h));
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * TAU;
      const n = v3.norm([Math.cos(a) * w, h, -Math.sin(a) * w]);
      const lump = 1 + 0.18 * Math.sin(a * 3 + h * 4);
      soup.vertex(v3.add(c, [n[0] * r * lump, n[1] * r * 0.78, n[2] * r * lump]), n, color, [a * 2, h], c, grow);
    }
  });
  soup.rings(base, rows.length, sides + 1);
}

/** A loose flat tail of raffia along points, twisting as it hangs and narrowing to its end. */
function ribbon(soup, pts, half, color, grow, turn) {
  const base = soup.count;
  pts.forEach((p, k) => {
    const T = v3.norm(v3.sub(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)]));
    let B = v3.cross(T, [0, 0, 1]);
    if (Math.hypot(...B) < 1e-3) B = v3.cross(T, [1, 0, 0]);
    B = v3.norm(B);
    const N = v3.cross(B, T);
    const a = Math.sin((k / pts.length) * 4 + turn) * 0.9;
    const across = v3.add(v3.mul(B, Math.cos(a)), v3.mul(N, Math.sin(a)));
    const face = v3.norm(v3.cross(across, T));
    const wide = half * (1 - (k / pts.length) * 0.7);
    for (const side of [-1, 0, 1]) soup.vertex(v3.add(p, v3.add(v3.mul(across, side * wide), v3.mul(face, side ? 0 : 0.004))), v3.norm(v3.add(face, v3.mul(across, side * 0.4))), color, [k * 0.9, (side + 1) / 2], p, grow);
  });
  soup.rings(base, pts.length, 3);
}

/** A lens of colour lying on the wood of a union, on the side that faces the viewer: from..to along the wood. */
function lens(soup, spot, from, to, share, color, lift, grow) {
  const S = 10;
  const C = 8;
  const base = soup.count;
  for (let q = 0; q <= S; q++) {
    const e = q / S;
    const f = spot(from + (to - from) * e);
    const half = Math.sin(Math.PI * e) ** 0.7 * share * 1.35;
    const sgn = f.N[2] >= 0 ? 1 : -1;
    for (let c = 0; c <= C; c++) {
      const a = ((c / C) * 2 - 1) * half;
      const dir = v3.add(v3.mul(f.B, Math.sin(a)), v3.mul(f.N, Math.cos(a) * sgn));
      soup.vertex(v3.add(f.P, v3.mul(dir, f.r * 1.04 + 0.003 * lift)), dir, color, [e, c / C], f.P, grow);
    }
  }
  for (let q = 0; q < S; q++) {
    for (let c = 0; c < C; c++) {
      const a = base + q * (C + 1) + c;
      if (spot(from).N[2] >= 0) {
        soup.tri(a, a + C + 1, a + 1);
        soup.tri(a + 1, a + C + 1, a + C + 2);
      } else {
        soup.tri(a, a + 1, a + C + 1);
        soup.tri(a + 1, a + C + 2, a + C + 1);
      }
    }
  }
}

// the cut face of the stock: the dark pith, six uneven rings of the wood's years, the green cambium, a lip of bark
const FACE = [
  [0, 0.13, '#8a5f38'],
  [0.13, 0.27, '#f4e7c4'],
  [0.27, 0.31, '#c9a66e'],
  [0.31, 0.43, '#f1e1b9'],
  [0.43, 0.47, '#c4a06a'],
  [0.47, 0.57, '#f4e7c4'],
  [0.57, 0.62, '#c9a66e'],
  [0.62, 0.7, '#efdcb2'],
  [0.7, 0.74, '#bf9a66'],
  [0.74, 0.82, '#f4e7c4'],
  [0.82, 0.86, '#c9a66e'],
  [0.86, 0.92, '#ecd7aa'],
  [0.92, 1, '#9db36a'],
];

/** The cut end of a stock: a slanting face with its rings; uv from the middle (0) to the bark (1). */
function cutEnd(soup, f, grow) {
  const sides = 28;
  const sgn = f.N[2] >= 0 ? 1 : -1;
  const n = v3.norm(v3.add(f.T, v3.mul(f.N, 0.55 * sgn)));
  const x = f.B;
  const y = v3.norm(v3.cross(n, x));
  const c = v3.add(f.P, v3.mul(f.T, f.r * 0.14));
  // the pith sits a little off centre, so no two rings are quite round about the same point
  const point = (share, j, lift = 0) => {
    const a = (j / sides) * TAU;
    const wob = share > 0 && share < 1 ? 1 + 0.085 * Math.sin(a * 3 + share * 9) + 0.05 * Math.sin(a * 5 + share * 23) : 1;
    const r = f.r * share * wob;
    const off = f.r * 0.09 * (1 - Math.min(share, 1));
    return v3.add(c, v3.add(v3.add(v3.mul(x, Math.cos(a) * r + off), v3.mul(y, Math.sin(a) * r * 1.18 - off * 0.6)), v3.mul(n, lift)));
  };
  const annulus = (from, to, color, liftFrom, liftTo) => {
    const base = soup.count;
    for (const [share, lift] of [
      [from, liftFrom],
      [to, liftTo],
    ]) {
      for (let j = 0; j <= sides; j++) soup.vertex(point(share, j, lift), n, color, [share, j / sides], c, grow);
    }
    soup.rings(base, 2, sides + 1);
  };
  for (const [from, to, tone] of FACE) annulus(from, to, hex(tone), 0.001, 0.001);
  annulus(1, 1.1, hex('#6b4a38'), 0.003, 0.006);
  annulus(1.1, 1.14, hex('#33251f'), 0.006, -0.02);
}
