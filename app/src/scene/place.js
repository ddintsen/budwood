// Where the composed first screen stands at this size. The live scene and the still shown before it read the same
// numbers, so the one takes the other's place without a step.
import { STAGE } from '../scene3d/look.js';

export const FOOT = 142; // px of a phone screen kept under the cord for the two buttons and the preview line

/**
 * The stills' own frames, in pixels of the design frame each belongs to (scripts/poster.mjs renders them): wider and
 * taller than the design, so that screens of other shapes still find picture where they look. (px, py) is where the
 * lens looks level: the same point as STAGE's. A phone and an upright tablet share a design but not a quality (the
 * scene draws a phone with less grass and no near lens), so each has its own still.
 */
export const STILL = {
  wide: { W: 2400, H: 1200, px: 1200, py: 906 },
  tall: { W: 1100, H: 1412, px: 550, py: 900 },
  phone: { W: 690, H: 1312, px: 348, py: 800 },
};

/** A narrow window standing upright: the phone's design (a narrow one on its side takes the wide one). */
const upright = ({ W, H }) => W < 700 && H >= W;

export const stillKind = (env) => (upright(env) ? 'phone' : env.H > env.W ? 'tall' : 'wide');

/**
 * The composed first screen: the design frame (wide, or tall for a phone and anything upright) scaled to fit and held
 * to the bottom, with the trunk, the tag and the cord where the frame puts them.
 */
export function stageFor(env) {
  const { W, H } = env;
  const narrow = upright(env) || H > W;
  const d = narrow ? STAGE.phone : STAGE.wide;
  // the still's render asks for the design at its own size, in the middle of a larger frame
  const still = window.__stillRender ? STILL[stillKind(env)] : null;
  let s = still ? 1 : Math.min(W / d.W, H / d.H);
  if (!still && narrow) {
    const wordsEnd = env.stackTop - (env.phone ? 24 : 40);
    // the crown stays under the words and, on a phone, the cord clears the two buttons at the foot
    const room = H - wordsEnd + 8;
    s = Math.max(0.45, Math.min(s, room / (d.H - d.crownTop), env.phone ? (room - FOOT) / (d.cord.y - d.crownTop) : s));
  } else if (!still) {
    // on a short wide screen the tree gives way to the headline above it; the crown may reach a little into its feet
    // a headline set in the left column stands beside the tree, and the tree keeps its full height
    const head = document.querySelector('.screen.home h1')?.getBoundingClientRect();
    const words = Math.max(0, ...[...document.querySelectorAll('.screen.home h1 i')].map((e) => e.getBoundingClientRect().right));
    if (head && words > W * 0.4) s = Math.max(0.45, Math.min(s, (H - head.bottom - window.scrollY + 24) / (d.H - d.crownTop)));
  }
  const px = still ? still.px : (W * d.px) / d.W;
  const py = still ? still.py : env.phone ? Math.min(H - (d.H - d.py) * s, H - FOOT - (d.cord.y - d.py) * s) : H - (d.H - d.py) * s;
  const at = (p) => ({ x: px + (p.x - d.px) * s, y: py + (p.y - d.py) * s });
  return { narrow, s, px, py, f: d.f * s, distance: d.distance, eye: d.eye, tag: at(narrow && !env.phone ? { x: d.tag.x + 40, y: d.tag.y - 62 } : d.tag), cord: { ...at(d.cord), w: d.cord.w * s }, limit: d.limit };
}

// the union the tag's string is tied to, from (px, py) in design pixels: where the live scene projects it at rest
// (measured the same at every size of a kind)
const KNOT = { wide: [65.7, -36.8], narrow: [47.2, -26.4] };

/**
 * Where the first screen's i-th tag hangs, and its string, from the union to the tag's hole. The still hangs it by
 * these; the live scene starts from them and then lets both follow the tree.
 */
export function stageTag(set, i, height = 60) {
  const left = set.tag.x;
  const top = set.tag.y + i * 92 * set.s;
  const [dx, dy] = set.narrow ? KNOT.narrow : KNOT.wide;
  const x = set.px + dx * set.s;
  const y = set.py + dy * set.s;
  const hx = left + (set.narrow ? 12 : 16);
  const hy = top + height / 2;
  const n = (v) => v.toFixed(1);
  return { left, top, d: `M${n(x)} ${n(y)}Q${n((x + hx) / 2)} ${n(Math.max(y, hy) + 24)} ${n(hx)} ${n(hy)}`, kx: x, ky: y };
}
