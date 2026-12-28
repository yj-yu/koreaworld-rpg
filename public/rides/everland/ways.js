// The rides along a way: coasters, boats, rafts and the train. Cars run in a row, `gap` metres apart, `runs` of them spread over the round.
// The ways and their time tables are worked out beforehand by scripts/regional-landmarks/everland/pack-rides.mjs.
import { ring, rows } from './turning.js';
import { TOUR_WAYS } from './tours.js';
const { floor, min, max, hypot, PI } = Math;

const car4 = part => rows(part, [.62, -.55], [-.36, .36], .5);
export const WAYS = {
  xtrain: { at: 'everland-loop-coaster', cars: 7, gap: 2.7, seats: car4 },
  texpress: { at: 'everland', cars: 9, gap: 2.6, seats: car4 },
  racing: { at: 'everland-racing-coaster', cars: 5, gap: 2, seats: p => rows(p, [.05], [-.27, .27], .42) },
  train: { at: 'everland-festival-train', cars: 6, gap: 3.5, first: 1, seats: p => rows(p, [.8, -.5], [-.36, .36], .72) },
  boatfall: { at: 'everland-flume-ride', cars: 1, runs: 3, seats: p => rows(p, [1.45, .4, -.65, -1.7], [-.3, .3], -.22) },
  boatriver: { at: 'everland-amazon-express', cars: 1, runs: 4, drift: 3, seats: p => ring(p, 10, 1.12, .5, -1) },
  boatstorm: { at: 'caribbean-bay-mega-storm', cars: 1, runs: 2, seats: p => rows(p, [.95, 0, -.95], [-.33, .33], -.95) },
  boatraft: { at: 'caribbean-bay-tower-slides', way: 'orange', cars: 1, drift: 2, seats: p => ring(p, 4, .55, -.57, -1, PI / 4) },
  boatgo: { at: 'caribbean-bay-tower-slides', way: 'yellowEast', cars: 1, seats: p => rows(p, [.35, -.45], [0], -.8) },
  boatloop: { at: 'caribbean-bay-aqua-loop', cars: 1, runs: 1, seats: p => rows(p, [0], [0], -.32) },
  ...TOUR_WAYS,
};
export const partOf = (kind, run, c) => `${kind}-${run}-${c}`;
/** how far along the table a car is after t seconds: whole numbers are rows */
export function reach(w, t) {
  const T = w.times, N = T.length - 1; if (t <= 0) return 0; if (t >= T[N]) return N; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= t) a = m; else b = m; }
  const h = T[b] - T[a], k = (t - T[a]) / h, v0 = a ? 2 / (T[a + 1] - T[a - 1]) : 0, v1 = b < N ? 2 / (T[b + 1] - T[b - 1]) : 0, k2 = k * k, k3 = k2 * k;
  return max(a, min(b, a * (2 * k3 - 3 * k2 + 1) + b * (3 * k2 - 2 * k3) + h * (min(v0, 3 / h) * (k3 - 2 * k2 + k) + min(v1, 3 / h) * (k3 - k2))));
}
/** place and turning at row u of a way: a smooth curve through the rows, so that nobody is jolted at each of them */
export function onWay({ n, closed, rows: R }, u) {
  u = closed ? ((u % n) + n) % n : max(0, min(n - 1.0001, u));
  const i = floor(u), k = u - i, row = j => 7 * (closed ? (j + n) % n : max(0, min(n - 1, j))), [a, b, c, d] = [row(i - 1), row(i), row(i + 1), row(i + 2)];
  const p = [0, 1, 2].map(e => R[b + e] + .5 * k * (R[c + e] - R[a + e] + k * (2 * R[a + e] - 5 * R[b + e] + 4 * R[c + e] - R[d + e] + k * (3 * (R[b + e] - R[c + e]) + R[d + e] - R[a + e]))));
  const side = [3, 4, 5, 6].reduce((s, e) => s + R[b + e] * R[c + e], 0) < 0 ? -1 : 1, q = [3, 4, 5, 6].map(e => R[b + e] + (R[c + e] * side - R[b + e]) * k), l = hypot(...q);
  return { p, q: q.map(v => v / l) };
}
