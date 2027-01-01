// Close lines of sight in public/data/stars-bsc5.json (Yale Bright Star
// Catalog, J2000). Proximity on the sky does not imply a bound binary.
// Each row is two copied catalogue entries: RA, Dec, V and K/100.
// Keep the compact selection with the dome programme. The full catalogue
// is still fetched only when the player approaches the eyepiece.
// Select isolated fields, with enough room for two powers at a public dome.
// The tests check both entries and the absence of a third competing star.
import { RAD, dot, vector } from './almanac.js';
import { field, stands } from './seeing.js';

const fields = [
  [263.07, 55.17, 4.87, 90, 263.04, 55.18, 4.88, 85],
  [83.85, -5.42, 5.08, 330, 83.82, -5.39, 5.13, 420],
  [222.72, -16.04, 2.75, 92, 222.67, -16, 5.15, 69],
  [83.85, -4.84, 4.59, 280, 83.91, -4.86, 5.26, 75],
  [117.32, -24.86, 3.34, 54, 117.26, -24.91, 5.33, 60],
  [57.29, 24.05, 3.63, 140, 57.3, 24.14, 5.09, 140],
  [66.34, 22.29, 4.22, 82, 66.35, 22.2, 5.28, 82],
  [67.17, 15.87, 3.4, 82, 67.14, 15.96, 3.84, 50],
  [303.41, 46.74, 3.79, 47, 303.32, 46.82, 4.83, 88],
  [304.51, -12.54, 3.57, 52, 304.41, -12.51, 4.24, 57],
  [245.59, 33.8, 5.2, 32, 245.62, 33.7, 5.39, 42],
  [69.82, 15.92, 4.69, 88, 69.79, 15.8, 5.07, 90],
  [21.56, 19.17, 5.38, 72, 21.67, 19.24, 5.5, 48],
  [83.86, -5.91, 2.77, 330, 83.76, -6, 4.78, 300],
  [49.78, 50.09, 5.03, 200, 49.66, 50.22, 5.15, 240],
  [56.46, 24.37, 3.87, 140, 56.3, 24.47, 4.3, 180],
  [232.73, 40.83, 5.02, 44, 232.95, 40.9, 5.02, 88],
  [56.22, 24.11, 3.7, 180, 56.2, 24.29, 5.46, 160],
  [355.44, -17.82, 4.82, 60, 355.39, -18.03, 5.34, 42],
  [107.97, -0.49, 4.15, 95, 107.85, -0.3, 5.45, 80],
  [112.45, 27.92, 5.01, 47, 112.33, 28.12, 5.05, 90],
  [73.56, 2.44, 3.72, 240, 73.34, 2.51, 5.33, 34],
  [283.54, -22.75, 4.83, 47, 283.78, -22.67, 4.99, 46],
  [241.7, -20.67, 3.96, 280, 241.85, -20.87, 4.32, 57],
  [188.37, 69.79, 3.87, 180, 188.68, 70.02, 4.94, 46],
  [30, -21.08, 4, 35, 29.94, -20.82, 5.41, 34],
  [52.64, 48, 4.36, 46, 53.04, 48.02, 5.47, 140],
  [230.18, 71.83, 3.05, 92, 229.27, 71.82, 5.02, 44],
  [69.54, -14.3, 3.87, 47, 69.83, -14.36, 5.45, 48],
  [65.73, 17.54, 3.76, 50, 66.02, 17.44, 4.8, 82],
  [80, 33.96, 5.03, 88, 79.75, 33.75, 5.41, 100],
  [9.24, 53.9, 3.66, 260, 9.03, 54.17, 5.08, 160],
  [64.56, 50.3, 4.61, 95, 64.81, 50.05, 5.45, 82],
  [110.88, -32.2, 5.39, 240, 110.75, -31.92, 5.43, 200],
  [14.17, 59.18, 4.63, 52, 13.75, 58.97, 4.83, 47],
  [332.11, -34.04, 4.99, 34, 332.48, -34.01, 5.37, 88],
  [56.87, 24.11, 2.87, 160, 56.58, 23.95, 4.18, 180],
  [137.6, 67.13, 4.8, 66, 137.1, 66.87, 5.14, 42],
  [94.11, 12.27, 5.04, 68, 93.94, 12.55, 5.33, 120],
  [36.41, 50.28, 4.71, 44, 36.1, 50.01, 5.19, 52],
  [307.51, 48.95, 4.95, 260, 307.83, 49.22, 5.44, 32],
  [88.6, 20.28, 4.41, 60, 88.96, 20.18, 5.4, 26],
  [331.25, 62.79, 5.27, 44, 330.97, 63.12, 5.29, 28],
  [34.33, 33.85, 4.01, 98, 34.26, 34.22, 4.87, 60],
  [156.48, 33.8, 4.74, 75, 156.04, 33.72, 5.5, 48],
];

function lesson([ra, dec, mag, heat, ra2, dec2, other, heat2]) {
  const first = vector(ra, dec), second = vector(ra2, dec2);
  const sum = first.map((x, i) => x + second[i]);
  const norm = Math.hypot(...sum);
  const v = sum.map(x => x / norm);
  const gap = Math.acos(Math.min(1, dot(first, second))) / RAD * 60;
  // A colour comparison needs a warm and a cool star, and an identifiable
  // brighter member. With two similar stars the task is angular measurement.
  const ratio = 10 ** (.4 * (other - mag));
  const contrast = Math.min(heat, heat2) <= 60 && Math.max(heat, heat2) >= 85;
  const exercise = contrast && ratio > 1.45 ? 'colour' : ratio > 1.3 ? 'light' : 'scale';
  return {
    id: 'field-' + ra + '/' + dec, kind: 'field',
    name: 'J2000 ' + ra + '° ' + (dec >= 0 ? '+' : '') + dec + '°',
    first, second, v, mag, other, gap, ratio, heat, heat2, exercise
  };
}

export const lessons = fields.map(lesson);

// field() allows one third of the apparent width as a margin. Never
// crop either member or offer two indistinguishable powers at a large dome.
export function powers(target, mm) {
  const wide = Math.max(16, target.gap * 2.1);
  const close = target.gap * 1.45;
  const a = field(wide / 1.5, mm), b = field(close / 1.5, mm);
  if (b.minutes < target.gap * 1.4 || b.power < a.power * 1.3) return null;
  return [wide / 1.5, close / 1.5];
}

// Daily rotation from Korean noon. Keep a wide view immediately followed
// by its answer even if one of the other exercises is unavailable.
export function experiments(at, sky, mm, t, low) {
  const day = Math.floor((t - 3 * 36e5) / 864e5);
  const count = lessons.length;
  const start = (day % count + count) % count;
  const seen = new Set(), result = [];
  for (let i = 0; i < count && seen.size < 3; ++i) {
    const target = lessons[(i + start) % count];
    if (seen.has(target.exercise)) continue;
    const sizes = powers(target, mm);
    if (!sizes) continue;
    const where = at(target.v);
    if (where.alt < low) continue;
    const alt = Math.min(at(target.first).alt, at(target.second).alt);
    if (alt < low || stands({ kind: 'star', mag: target.other }, sky, mm, alt) <= 0) continue;
    seen.add(target.exercise);
    const common = { ...target, ...where };
    result.push({ ...common, long: sizes[0], answer: false });
    result.push({ ...common, long: sizes[1], answer: true, id: target.id + '-answer' });
  }
  return result;
}

// Both magnifications use the same measured positions and relative light.
// Compress the dynamic range slightly as for Albireo. Omit artificial dust
// so the player can compare just the two catalogue sources.
export function paintLesson(F, target, stars, colour) {
  for (const star of stars) {
    const light = 2.3 * 10 ** (-.4 * (star.mag - target.mag) * .75);
    F.star(star.e, star.n, light, colour(star.k * 100), 1.65);
  }
}
