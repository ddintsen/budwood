// The first frame: grows the sample tree and sets it into the page.
import { grow, BLOSSOMS, HABITS } from './grow.mjs';
import { treeMarkup } from './draw.mjs';
import { SAMPLE } from './sample.mjs';

const query = new URLSearchParams(location.search);
const int = (name, fallback) => (/^\d{1,9}$/.test(query.get(name) || '') ? Number(query.get(name)) : fallback);

const tree = {
  ...SAMPLE,
  seed: int('seed', SAMPLE.seed),
  age: int('age', SAMPLE.age),
  habit: int('habit', SAMPLE.habit) % HABITS.length,
  blossom: int('blossom', SAMPLE.blossom) % BLOSSOMS.length,
  grafts: query.get('graft') === 'none' ? [] : SAMPLE.grafts,
};
const grown = grow(tree);

const svg = document.getElementById('tree');
const stage = document.getElementById('stage');
const string = document.getElementById('string');
const knot = document.getElementById('knot');
const tag = document.getElementById('tag');
stage.innerHTML = treeMarkup(grown);

const cap = (word) => word[0].toUpperCase() + word.slice(1);
const graft = grown.unions.length ? tree.grafts[grown.unions[0].graft] : null;
if (graft) {
  document.getElementById('tag-name').textContent = `${cap(BLOSSOMS[graft.blossom])} graft`;
  document.getElementById('tag-origin').innerHTML =
    `<span class="wide">From sample tree ${graft.seed}, bound in generation ${graft.bound}</span><span class="narrow">Sample tree ${graft.seed}</span>`;
}
// points that stand for the drawn tree, used to keep paper off the wood and bloom
function drawn(x, ground, s) {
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

// the boxes of every line of words, and of every button
function textRects() {
  const range = document.createRange();
  return [...document.querySelectorAll('main h1, main p, main .button')].flatMap((e) => {
    if (e.matches('.button')) return [e.getBoundingClientRect()];
    range.selectNodeContents(e);
    return [...range.getClientRects()];
  });
}

function layout() {
  const W = document.documentElement.clientWidth;
  const H = Math.max(window.innerHeight, parseInt(getComputedStyle(document.body).minHeight, 10) || 0);
  const phone = W < 700;
  const stacked = phone || H > W;
  const ground = H - parseInt(getComputedStyle(document.documentElement).getPropertyValue('--ground'), 10);
  const intro = document.getElementById('intro');
  const b = grown.bounds;
  const tw = b.maxX - b.minX;
  const th = -b.minY;
  let s;
  let x;
  if (stacked) {
    // the whole tree stands under the words, clear of both sides
    const last = intro.querySelector(phone ? 'p' : '.actions');
    const top = last.getBoundingClientRect().bottom + (phone ? 24 : 40);
    const side = phone ? 16 : 32;
    s = Math.min((ground - top) / th, (W - side * 2) / tw);
    x = W / 2 - ((b.minX + b.maxX) / 2) * s;
  } else {
    // as large as it can be while no wood or blossom touches words or buttons or
    // the right edge; taller than the screen on purpose, so the top is cropped
    const keepOut = [...textRects(), document.querySelector('header .button').getBoundingClientRect()];
    const clash = () => {
      const points = drawn(x, ground, s);
      return keepOut.some((r) => hits(points, r, 20));
    };
    s = (ground / th) * 1.14;
    for (let i = 0; i < 60; i++, s *= 0.985) {
      let found = false;
      for (let right = W - 36; right >= W - 150 && !found; right -= 12) {
        x = right - b.maxX * s;
        found = !clash();
      }
      if (found) break;
    }
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  stage.setAttribute('transform', `translate(${x.toFixed(1)} ${ground}) scale(${s.toFixed(5)})`);
  placeTag(W, ground, x, s, phone);
}

// hang the tag near its union, where it covers no tree and no words
function placeTag(W, ground, x, s, phone) {
  if (!graft) return;
  const u = grown.unions[0];
  const ux = x + u.x * s;
  const uy = ground + u.y * s;
  tag.hidden = false;
  const tw = tag.offsetWidth;
  const th = tag.offsetHeight;
  const hole = phone ? [13, th / 2] : [18, 23];
  const margin = phone ? 16 : 64;
  const points = drawn(x, ground, s);
  // the whole binding weighs most
  const stock = grown.segments[u.segment];
  for (let k = 0; k <= 8; k++) {
    const t = 1 - (u.below / stock.len) * (k / 8);
    const px = (1 - t) ** 2 * stock.x0 + 2 * (1 - t) * t * stock.cx + t * t * stock.x1;
    const py = (1 - t) ** 2 * stock.y0 + 2 * (1 - t) * t * stock.cy + t * t * stock.y1;
    for (let i = 0; i < 5; i++) points.push([x + px * s, ground + py * s, 300 * s]);
  }
  const text = textRects();
  // how much wood the string would have to run across on its way to the knot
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
  let best = null;
  for (let dx = -320; dx <= 240; dx += 6) {
    for (let dy = -40; dy <= 220; dy += 6) {
      const left = Math.round(ux + dx);
      const top = Math.round(uy + dy);
      const r = { left, top, right: left + tw, bottom: top + th };
      if (r.left < margin || r.right > W - margin || r.bottom > ground - 14) continue;
      if (text.some((t) => r.left < t.right + 16 && r.right > t.left - 16 && r.top < t.bottom + 12 && r.bottom > t.top - 12)) continue;
      // the hole is on whichever end of the tag is nearer the union
      const hx = left + tw / 2 < ux ? tw - hole[0] : hole[0];
      const reach = Math.hypot(left + hx - ux, top + hole[1] - uy);
      if (reach < (phone ? 34 : 70)) continue;
      const score = hits(points, r, 2) * 40 + crossings(left + hx, top + hole[1]) * 90 + reach + (dy < 20 ? 30 : 0);
      if (!best || score < best.score) best = { left, top, score };
    }
  }
  if (!best) best = { left: margin, top: ground - th - 14 };
  tag.style.left = `${best.left}px`;
  tag.style.top = `${best.top}px`;
  const holeRight = best.left + tw / 2 < ux;
  tag.classList.toggle('hole-right', holeRight);
  const hx = best.left + (holeRight ? tw - hole[0] : hole[0]);
  const hy = best.top + hole[1];
  // from the edge of the binding to the knot in the hole, hanging slack
  const far = Math.hypot(hx - ux, hy - uy) || 1;
  const edge = Math.min(u.width * 0.5 * s, far * 0.5);
  const sx = ux + ((hx - ux) / far) * edge;
  const sy = uy + ((hy - uy) / far) * edge;
  string.setAttribute('d', `M${sx} ${sy}Q${sx + (hx - sx) * 0.2} ${hy + 14} ${hx} ${hy}`);
  knot.setAttribute('cx', hx);
  knot.setAttribute('cy', hy);
}

layout();
document.fonts.ready.then(layout);
addEventListener('resize', layout);
document.documentElement.dataset.ready = 'true';
