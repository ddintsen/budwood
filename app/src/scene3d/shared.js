// What every material of the scene shares: the clock of growth and wind, and where the sun is. One object, so one
// change reaches every material.
import { Color, Vector3 } from 'three';

export const uniforms = {
  uGrowTime: { value: 1e9 }, // ms since the motion began; large = everything grown
  uWindTime: { value: 0 }, // seconds
  uWind: { value: 1 }, // strength of the air: gusts raise it, 0 stills it (reduced motion)
  uSunView: { value: new Vector3(0, 0.4, -1).normalize() }, // direction to the low sun, view space
  uSunColor: { value: new Color('#ffae8c') },
};

// tips of the crown move .035 world units at .32 Hz; the air holds still below knee height
const OMEGA = Math.PI * 2 * 0.32;
const reachAt = (y) => Math.min(Math.max(y - 0.7, 0) / 9.3, 1.2);

/** Every eleven seconds a gust: the air at 2.2 times its strength for a couple of seconds. */
export function gust(seconds) {
  const k = (seconds % 11) / 2.6;
  return 1 + (k < 1 ? Math.sin(k * Math.PI) ** 2 * 1.2 : 0);
}

/** The same sway as in the shaders, for points the page hangs things on (tags, rings). */
export function sway(p, time, strength) {
  const h = reachAt(p[1]);
  const a = strength * h * h * 0.027;
  return [p[0] + Math.sin(time * OMEGA + p[0] * 0.55 + p[2] * 0.4) * a + Math.sin(time * OMEGA * 2.3 + p[1] * 1.1) * a * 0.3, p[1], p[2] + Math.cos(time * OMEGA * 0.8 + p[0] * 0.5) * a * 0.55];
}

export const windGlsl = /* glsl */ `
uniform float uWindTime;
uniform float uWind;
uniform float uGrowTime;
vec3 swayAt(vec3 p) {
  float h = min(max(p.y - 0.7, 0.0) / 9.3, 1.2);
  float a = uWind * h * h * 0.027;
  const float w = ${(Math.PI * 2 * 0.32).toFixed(5)};
  return vec3(sin(uWindTime * w + p.x * 0.55 + p.z * 0.4) * a + sin(uWindTime * w * 2.3 + p.y * 1.1) * a * 0.3, 0.0, cos(uWindTime * w * 0.8 + p.x * 0.5) * a * 0.55);
}
float easeOut(float k) { return 1.0 - pow(1.0 - clamp(k, 0.0, 1.0), 3.0); }
`;
