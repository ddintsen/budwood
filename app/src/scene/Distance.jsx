// A distant orchard behind the tree: two flat ridges and rows of small round-crowned trees, each at most
// 15 percent darker than the sky they stand against (L* 94 at the horizon: 88 and 82), no outline, no detail.
// It gives the sky a horizon and the tree a place to stand; it carries no information, so it is hidden from
// assistive technology. Everything is a pure function of the screen size: the same screen, the same hills.
import { useMemo } from 'preact/hooks';

const FAR = '#C9DDEB';
const NEAR = '#B9D0E1';
const hash = (n) => {
  let h = Math.imul(n + 0x9e3779b1, 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
};
const unit = (n) => hash(n) / 4294967296;
const wave = (x, phase, k) => Math.sin(x / k + phase) * 0.6 + Math.sin(x / (k * 0.37) + phase * 2.3) * 0.4;

export function Distance({ W, groundLine, phone }) {
  const shapes = useMemo(() => {
    const rise = Math.round(Math.min(groundLine * 0.2, phone ? 84 : 132));
    const unitW = phone ? 0.62 : 1;
    // the far ridge: one soft hill line
    const far = [];
    for (let x = -20; x <= W + 20; x += 20) far.push(`${x} ${(groundLine - rise * (0.62 + 0.3 * wave(x, 1.7, 190 * unitW))).toFixed(1)}`);
    const farPath = `M-20 ${groundLine}L${far.join('L')}L${W + 20} ${groundLine}Z`;
    // the near ridge: an uneven ground edge carrying rows of small trees
    const edge = (x) => groundLine - rise * (0.3 + 0.16 * wave(x, 4.1, 130 * unitW));
    const near = [];
    for (let x = -20; x <= W + 20; x += 16) near.push(`${x} ${edge(x).toFixed(1)}`);
    const nearPath = `M-20 ${groundLine}L${near.join('L')}L${W + 20} ${groundLine}Z`;
    const trees = [];
    const step = phone ? 22 : 34;
    for (let i = 0, x = 4; x < W + 30; i++, x += step * (0.8 + unit(i) * 0.5)) {
      const r = (phone ? 7 : 11) + unit(i + 400) * (phone ? 5 : 8);
      const base = edge(x) + 2;
      const trunk = r * 0.9;
      trees.push(
        `<path d="M${(x - 1.2).toFixed(1)} ${base.toFixed(1)}V${(base - trunk).toFixed(1)}h2.4V${base.toFixed(1)}Z"/>` +
          `<ellipse cx="${x.toFixed(1)}" cy="${(base - trunk - r * 0.7).toFixed(1)}" rx="${r.toFixed(1)}" ry="${(r * 0.92).toFixed(1)}"/>`,
      );
    }
    return { farPath, nearPath, trees: trees.join('') };
  }, [W, groundLine, phone]);

  return (
    <g class="distance" aria-hidden="true">
      <path d={shapes.farPath} fill={FAR} />
      <g fill={NEAR} dangerouslySetInnerHTML={{ __html: `<path d="${shapes.nearPath}"/>${shapes.trees}` }} />
    </g>
  );
}
