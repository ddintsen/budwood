// The lights of recorded acts: a firefly crossing from the donor's crown to the crown that took its cutting, trailing,
// and a light rising from each planted tree. With reduced motion nothing flies: the same ways are drawn as still lines
// of light with a point at each end.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshBasicMaterial, Points, QuadraticBezierCurve3, ShaderMaterial, TubeGeometry, Vector3 } from 'three';

const MOST = 40; // acts drawn at once, newest first
const TAIL = 16; // points of one firefly: its head and its trail
const GRAFT = new Color('#ffb35a').multiplyScalar(5.5);
const RISE = new Color('#ffdca0').multiplyScalar(4.2);

const VERT = /* glsl */ `
attribute float aSize;
attribute float aAlpha;
attribute vec3 aColour;
uniform float uScale;
varying float vAlpha;
varying vec3 vColour;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(aSize * uScale / max(-mv.z, 0.1), 1.0, 200.0);
  vAlpha = aAlpha;
  vColour = aColour;
}`;

const FRAG = /* glsl */ `
uniform float uOpacity;
varying float vAlpha;
varying vec3 vColour;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float a = (exp(-d * d * 18.0) + exp(-d * d * 4.0) * 0.12) * (1.0 - smoothstep(0.8, 1.0, d));
  gl_FragColor = vec4(vColour * a * vAlpha * uOpacity, 1.0);
}`;

/** Returns { group, set([{ kind, from: [x,y,z], to }]), update(seconds, opacity, pixelsAtOne), dispose }. */
export function createSwarm(calm) {
  const n = MOST * TAIL;
  const geometry = new BufferGeometry();
  const position = new BufferAttribute(new Float32Array(n * 3), 3);
  const size = new BufferAttribute(new Float32Array(n), 1);
  const alpha = new BufferAttribute(new Float32Array(n), 1);
  const colour = new BufferAttribute(new Float32Array(n * 3), 3);
  geometry.setAttribute('position', position);
  geometry.setAttribute('aSize', size);
  geometry.setAttribute('aAlpha', alpha);
  geometry.setAttribute('aColour', colour);
  const material = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uScale: { value: 1000 }, uOpacity: { value: 1 } } });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 12;
  const lines = new Group();
  const stroke = new MeshBasicMaterial({ color: new Color('#ffbe6e').multiplyScalar(1.7), transparent: true, opacity: 0.8, blending: AdditiveBlending, depthWrite: false, fog: false });
  const group = new Group();
  group.add(points, lines);
  let ways = [];

  const v = (a) => new Vector3(...a);
  function clearLines() {
    for (const m of lines.children) m.geometry.dispose();
    lines.clear();
  }

  function set(acts) {
    clearLines();
    ways = acts.slice(0, MOST).map((a, i) => {
      const from = v(a.from);
      const to = v(a.to);
      const middle = from.clone().lerp(to, 0.5);
      middle.y = Math.max(from.y, to.y) + (a.kind === 'graft' ? 2.2 + from.distanceTo(to) * 0.13 : 0);
      return { kind: a.kind, curve: new QuadraticBezierCurve3(from, middle, to), phase: (i * 0.618) % 1, period: a.kind === 'graft' ? 5.4 + (i % 3) * 0.7 : 4.6 };
    });
    if (calm) for (const w of ways) lines.add(new Mesh(new TubeGeometry(w.curve, 40, w.kind === 'graft' ? 0.045 : 0.03, 5), stroke));
    geometry.setDrawRange(0, ways.length * TAIL);
  }

  const p = new Vector3();
  function update(seconds, opacity, scale) {
    group.visible = opacity > 0.002 && ways.length > 0;
    if (!group.visible) return;
    material.uniforms.uOpacity.value = opacity;
    material.uniforms.uScale.value = scale;
    stroke.opacity = 0.8 * opacity;
    ways.forEach((w, i) => {
      const graft = w.kind === 'graft';
      const c = graft ? GRAFT : RISE;
      const head = calm ? 1 : (seconds / w.period + w.phase) % 1;
      const ends = calm ? 1 : Math.min(head / 0.08, 1) * Math.min((1 - head) / 0.08, 1);
      for (let k = 0; k < TAIL; k++) {
        const at = i * TAIL + k;
        let t = head - k * (graft ? 0.014 : 0.018);
        let a = ends * (1 - k / TAIL) ** 1.7;
        let d = (graft ? 0.95 : 0.8) * (1 - (k / TAIL) * 0.7);
        if (calm) {
          t = k === 0 ? 1 : 0; // still: a point at each end of the line
          a = k < 2 ? 0.85 : 0;
          d = k === 0 ? 0.9 : 0.55;
        } else if (k === 0) d *= 1.25;
        w.curve.getPoint(Math.min(Math.max(t, 0), 1), p);
        if (!calm) {
          p.x += Math.sin(seconds * 3.1 + i * 2 + k * 0.35) * 0.1;
          p.y += Math.cos(seconds * 2.3 + i + k * 0.3) * 0.08;
          if (t < 0) a = 0;
        }
        position.setXYZ(at, p.x, p.y, p.z);
        size.setX(at, d);
        alpha.setX(at, a);
        colour.setXYZ(at, c.r, c.g, c.b);
      }
    });
    position.needsUpdate = size.needsUpdate = alpha.needsUpdate = colour.needsUpdate = true;
  }

  return {
    group,
    set,
    update,
    dispose() {
      clearLines();
      geometry.dispose();
      material.dispose();
      stroke.dispose();
    },
  };
}
