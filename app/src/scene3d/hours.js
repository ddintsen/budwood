// The hour of a place: the same orchard under another light. Each hour is the day (look.js, LOOK_DAY) with a handful
// of numbers changed, and the engine eases from one to the next, so a page's light is reached, never switched.
// exposure, saturation, contrast, vignette, bloom: the grade of the last pass. tint: multiplies the picture (warm or
// cool). shadows, highs: what is added to the dark and to the light. air, airSun: the haze and its side toward the sun
// (as shown); rate: how fast it thickens; keep: how much of a thing's own hue survives it. sun: the colour of the light
// in blossom and bark. rim, fill: the strength of the sun and of the sky's light, as shares of the day's. mist: the
// flat colour the frame goes to when the lens is in cloud (as shown).
import { shown } from './atmosphere.js';
import { Color } from 'three';

export const HOURS = {
  day: {},
  noon: { exposure: 1.25, saturation: 1.28, contrast: 1.08, rate: 0.006 },
  morning: { exposure: 1.17, saturation: 1.06, contrast: 1.02, tint: [0.99, 1.0, 1.035], air: '#d3e4f1', airSun: '#fff1d6', rate: 0.017, keep: 0.34, rim: 0.82, mist: '#dbe8f2' },
  gold: { exposure: 1.06, saturation: 1.2, tint: [1.07, 0.985, 0.86], shadows: [-0.012, 0.0, 0.034], highs: [0.045, 0.016, -0.03], air: '#f0d2a4', airSun: '#ffd596', rate: 0.012, sun: '#ffc978', rim: 0.92, fill: 0.86, bloom: 0.36, mist: '#f0d9b6' },
  dusk: { exposure: 0.8, saturation: 1.08, tint: [0.99, 0.9, 1.02], shadows: [-0.02, -0.006, 0.06], highs: [0.06, 0.012, -0.035], air: '#8f8fc4', airSun: '#ffb080', rate: 0.013, sun: '#ff9a62', rim: 0.7, fill: 0.72, vignette: 0.3, bloom: 0.4, mist: '#a09dca' },
  // the evening of a working page: the low sun still full on the tree the words are about (owner, 10 Dec 2026: «дерево хочется ярче»)
  evening: { exposure: 1.0, saturation: 1.12, tint: [1.0, 0.93, 1.0], shadows: [-0.016, -0.004, 0.05], highs: [0.055, 0.014, -0.03], air: '#a9a0cc', airSun: '#ffbb8e', rate: 0.012, sun: '#ffab74', rim: 0.98, fill: 0.9, vignette: 0.2, bloom: 0.4, mist: '#b0abd2' },
  blue: { exposure: 0.62, saturation: 0.92, tint: [0.76, 0.9, 1.14], shadows: [-0.02, 0.0, 0.05], highs: [0.0, 0.01, 0.03], air: '#3c6aa6', airSun: '#93aee0', rate: 0.014, sun: '#c9dcff', rim: 0.42, fill: 0.7, vignette: 0.32, bloom: 0.34, mist: '#4d73ab' },
  // where every page ends: night falls over the place it was at (engine.js, nightfall), and the lit orchard comes up through it
  night: { exposure: 0.3, saturation: 0.78, tint: [0.6, 0.8, 1.22], shadows: [-0.02, 0.0, 0.06], highs: [0.0, 0.008, 0.04], air: '#122c56', airSun: '#33558c', rate: 0.017, sun: '#a9c4ff', rim: 0.26, fill: 0.46, vignette: 0.42, bloom: 0.3, mist: '#0d2748' },
  dawn: { exposure: 1.1, saturation: 0.94, contrast: 1.0, tint: [1.045, 0.975, 0.985], shadows: [0.0, 0.004, 0.03], highs: [0.035, 0.008, -0.006], air: '#f0d3d8', airSun: '#ffe0c0', rate: 0.021, keep: 0.3, sun: '#ffd6bd', rim: 0.78, mist: '#f2dfe1' },
  overcast: { exposure: 1.02, saturation: 0.84, contrast: 0.99, tint: [0.975, 1.0, 1.03], air: '#cbd8e2', airSun: '#dde5ea', rate: 0.023, keep: 0.3, sun: '#f1f3f4', rim: 0.34, fill: 1.14, mist: '#d4dee6' },
  cloud: { exposure: 1.14, saturation: 0.96, air: '#d6e4f0', airSun: '#f3efe2', rate: 0.03, keep: 0.28, rim: 0.7, mist: '#dbe7f1' },
};

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/** An hour as a row of numbers the engine can ease: see `apply` in engine.js for the order. */
export function hourOf(look, name) {
  const h = HOURS[name] ?? HOURS.day;
  const g = look.grade;
  const air = shown(h.air ?? look.air.colour);
  const airSun = shown(h.airSun ?? look.air.sun);
  const sun = new Color(h.sun ?? look.rim.colour);
  return [
    h.exposure ?? g.exposure,
    h.saturation ?? g.saturation,
    h.contrast ?? g.contrast,
    ...(h.tint ?? [1, 1, 1]),
    ...(h.shadows ?? g.shadows),
    ...(h.highs ?? g.highs),
    h.vignette ?? g.vignette,
    h.bloom ?? look.light.bloom,
    air.r, air.g, air.b,
    airSun.r, airSun.g, airSun.b,
    h.rate ?? look.air.rate,
    h.keep ?? look.air.keep,
    sun.r, sun.g, sun.b,
    ...hex(h.mist ?? '#cfe2f4'),
    h.rim ?? 1,
    h.fill ?? 1,
  ];
}
