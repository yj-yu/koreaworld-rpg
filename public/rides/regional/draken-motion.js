// Drive the three eight-seat rows on the way sampled from the existing Draken GLB.
import { onWay, reach } from '../everland/ways.js';
import { way } from './draken-way.js';

const { n, times, rows, hold } = way, pause = 2.8;
const lift = { times: times.slice(0, hold + 1) }, drop = { times: times.slice(hold).map(t => t - times[hold]) };
export const duration = times.at(-1) + pause;
export const nose = t => t <= times[hold] ? reach(lift, t) : hold + reach(drop, t - times[hold] - pause);

export function car(u) {
  const { p, q } = onWay(way, u);
  // Continuous angular velocity for the outside seats. Blend adjacent orientations
  // with a cubic B-spline, taking the short turn between equivalent quaternions.
  const m = Math.floor(u), t = u - m, h = 1 - t;
  const weights = [h*h*h, 4 - 6*t*t + 3*t*t*t, 4 - 6*h*h + 3*h*h*h, t*t*t];
  const out = [0,0,0,0];
  for (let j = 0; j < 4; j++) {
    const k = (n + m + j - 1) % n * 7 + 3;
    const sign = q.reduce((a, v, i) => a + v * rows[k+i], 0) < 0 ? -1 : 1;
    for (let i = 0; i < 4; i++) out[i] += weights[j] * sign * rows[k+i];
  }
  const norm = Math.hypot(...out);
  return { p, q: out.map(v => v / norm) };
}
