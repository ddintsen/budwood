// Depth for a tree that is drawn flat: every limb leans toward or away from the viewer by a deterministic amount,
// so the same tree that the realm draws in one plane stands in space here and shows new wood when it turns.
// Depth is only a look. It never changes which limbs exist, where they start or end in the picture plane, or colours;
// seen from the front at rest the tree is the tree the realm draws.
const imul = Math.imul;

/** A small integer hash to 0..1 from three integers. Same input, same value, in every browser. */
export function unit(a, b = 0, c = 0) {
  let h = imul(a + 0x9e3779b1, 0x85ebca6b) ^ imul(b + 0x7f4a7c15, 0xc2b2ae35) ^ imul(c + 0x165667b1, 0x27d4eb2f);
  h = imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

export const quad = (s, t) => {
  const u = 1 - t;
  return [u * u * s.x0 + 2 * u * t * s.cx + t * t * s.x1, u * u * s.y0 + 2 * u * t * s.cy + t * t * s.y1];
};

/** z at the start and end of every segment, in tree units (the tree's own scale: a trunk is about 2000 long). */
export function depths(grown) {
  const seg = grown.segments;
  const z0 = new Float64Array(seg.length);
  const z1 = new Float64Array(seg.length);
  const b = grown.bounds;
  const limit = Math.max(600, (b.maxX - b.minX) * 0.34);
  for (let i = 0; i < seg.length; i++) {
    const s = seg[i];
    if (s.parent < 0) continue; // the trunk stands in the picture plane
    const p = seg[s.parent];
    // where on the parent this limb starts
    let best = 1;
    let bd = Infinity;
    for (let k = 0; k <= 20; k++) {
      const [x, y] = quad(p, k / 20);
      const d = (x - s.x0) ** 2 + (y - s.y0) ** 2;
      if (d < bd) ((bd = d), (best = k / 20));
    }
    const zj = z0[s.parent] + (z1[s.parent] - z0[s.parent]) * best;
    const len = Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
    const swing = (unit(s.id, s.wood, 7) * 2 - 1) * 0.62 * len;
    z0[i] = zj;
    z1[i] = Math.max(-limit, Math.min(limit, zj * 0.86 + swing));
  }
  return { z0, z1 };
}

/** z of the point of a segment at t (0..1). */
export const zAt = (d, i, t) => d.z0[i] + (d.z1[i] - d.z0[i]) * t;
