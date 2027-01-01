// Thunder Falls, the flume ride of 2015: two lifts to one summit, a backward drop to a turntable and the 20 m drop.
// Order of the channel after OpenStreetMap ways 614543441 and 1214966467.
import { PI, sin, cos, WALL, LIT, builder, groundOf, smooth, flume, posts, bar, lathe, pool, gabled } from './kit.mjs';

export const id = 'everland-flume-ride', lat = 37.29358, lon = 127.1981;
const g = groundOf(lat, lon), up = 1.5;
const over = ([x, z, d = up]) => [x, g(x, z) + d, z];
const CONC = '#a89c88', LIP = '#8d8170', IN = '#8fa39c', STEEL = '#77706a', ROCK = ['#9b8568', '#8a765c', '#ab9576'];
export const TOP = 17.5;
// First half: station, climb along the north side, summit, backward drop, turntable.
export const first = () => smooth([[40.5, 0], [42, -14], [42.4, -23], [39, -28.4], [30, -28], [10, -24], [-8, -21.4], [-17.6, -22], [-24, -24.2], [-31, -19.6]].map(over).concat([[-40, 9.6, -20.4], [-50, 13.6, -18.4], [-59, TOP - .5, -16], [-62.6, TOP, -13.6], [-62, TOP - .3, -11.2], [-57, 15.6, -10.2], [-46, 10.2, -9.2]], [[-34, -8, 1.9], [-18, -6.6, 1.6], [-3, -4.6, 1.4], [4.4, -1.6, 1.4], [7.2, 3.4, 1.4], [8, 8, 1.4]].map(over)), 1.9);
// Second half: from the turntable around the garden, up the steeper lift between the two drops, down the long side to the plaza.
export const second = () => smooth([[9.6, 6, 1.4], [11, .4, 1.4], [16, -4, 1.4], [22.6, -6.4, 1.6], [25, -12, 1.6], [21, -17, 1.6], [14, -15.6, 1.6], [5, -14.8, 1.6], [-3, -13.6, 1.6], [-12, -14.8, 1.7], [-22, -14.4, 2]].map(over).concat([[-34, 10.6, -13.6], [-48, 15.2, -12.8], [-55, TOP + .6, -11.8], [-59, TOP + .8, -8.8], [-57, TOP + .4, -6.2], [-51, 14.8, -3.4], [-42, 10.4, .8]], [[-32, 5, 2.4], [-18, 10.4, 1.9], [0, 17.6, 1.7], [16, 24.4, 1.6], [25, 27.6, 1.5], [31, 28, 1.5], [35, 24.6, 1.5], [37.4, 16, 1.5], [39.6, 6, 1.5], [40.5, 0, 1.5]].map(over)), 1.9);

function rocks(b, x, z, r, h) {
  const y = g(x, z), n = 9, prof = [[1.06, -2.5], [1, .1], [.86, .42], [.6, .74], [.3, .95], [0, 1]], j = Array.from({ length: 60 }, () => .8 + b.rng() * .4);
  for (let k = 0; k + 1 < prof.length; k++) for (let i = 0; i < n; i++) {
    const p = (q, m) => { const a = (m % n) / n * 2 * PI + q * .3, f = prof[q][0] * j[(q * n + m % n) % 60] * r; return [x + f * cos(a), y + (prof[q][1] < 0 ? prof[q][1] : prof[q][1] * h * (q > 3 ? 1 : j[(q * 7 + m % n) % 60])), z + f * sin(a)]; };
    const c = ROCK[(b.rng() * 3) | 0], q = [p(k, i + 1), p(k, i), p(k + 1, i), p(k + 1, i + 1)];
    b.pushTri(WALL, q[0], q[1], q[2], c); b.pushTri(WALL, q[0], q[2], q[3], c);
  }
}
export function build() {
  const b = builder(2015), A = first(), B = second();
  for (const P of [A, B]) {
    flume(b, P, { r: 1.25, wall: .52, hex: CONC, inner: IN, lipHex: LIP, sides: 6, floorHex: '#6fb1ba' });
    posts(b, P, g, { gap: 5.6, r: .2, hex: STEEL, drop: 1.2, spread: 1.2 });
  }
  // Summit hut in rough timber around the crossing of the two lifts.
  const s = [-59.4, -11.6], y = TOP + 1;
  for (const [x, z] of [[-6, -6.4], [6, -6.4], [-6, 6.4], [6, 6.4], [0, -6.4], [0, 6.4]]) bar(b, [s[0] + x, g(s[0] + x, s[1] + z) - 1.5, s[1] + z], [s[0] + x, y + 3, s[1] + z], .28, '#5d4632');
  for (const q of [-1, 1]) {
    const R = [[s[0] - 7, y + 3, s[1] + 7.4 * q], [s[0] + 7, y + 3, s[1] + 7.4 * q], [s[0] + 7, y + 6, s[1]], [s[0] - 7, y + 6, s[1]]]; if (q < 0) R.reverse();
    b.pushQuad(WALL, ...R, '#6e5a48'); b.pushQuad(WALL, ...R.map(([x, h, z]) => [x, h - .2, z]).reverse(), '#4c3b2d');
    for (let i = 0; i <= 8; i++) bar(b, [s[0] - 7 + 1.75 * i, y + 3.06, s[1] + 7.4 * q], [s[0] - 7 + 1.75 * i, y + 6.06, s[1]], .09, '#57463a');
    bar(b, [s[0] - 6, y + 2.7, s[1] + 6.4 * q], [s[0] + 6, y + 2.7, s[1] + 6.4 * q], .12, '#ffdf9a', { bucket: LIT });
    b.pushTri(WALL, ...(q > 0 ? [[s[0] + 6.6, y + 3, s[1] + 7], [s[0] + 6.6, y + 3, s[1] - 7], [s[0] + 6.6, y + 5.9, s[1]]] : [[s[0] - 6.6, y + 3, s[1] - 7], [s[0] - 6.6, y + 3, s[1] + 7], [s[0] - 6.6, y + 5.9, s[1]]]), '#7d6650');
  }
  // Turntable and the splash at the foot of the long drop.
  const T = [8.6, 8.4], ty = g(...T);
  lathe(b, ...T, [[3.4, ty - 2], [3.4, ty + 1], [3, ty + 1.05], [0, ty + 1.05]], ['#8d8170', '#6f6558', '#7c7264'], { sides: 20, smooth: false });
  const pond = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 2 * PI; return [2 + 6.4 * cos(a), 18.6 + 3.6 * sin(a) + 2.6 * cos(a)]; });
  pool(b, pond, g(2, 18.6) + .75, { hex: '#6fb1ba', rim: .3, rimHex: '#9b8b74', w: .8, depth: 5 });
  for (const [x, z, r, h] of [[-46, -1, 4.6, 5.4], [-38, -5.2, 3.4, 4], [-30, -2, 3.8, 4.2], [-24, 1.6, 3, 3], [-51, -22.6, 3.4, 5], [-41, 8.4, 3.4, 4.4], [-28, -10.8, 2, 3], [-9, 1.8, 3.6, 2.4], [15, 2, 3, 1.8], [18, -11, 2.6, 2], [-66, -6, 4, 7], [-65, -18.6, 3.6, 7.6], [27, 21, 2.6, 2.2], [12.6, 14, 2.4, 2]]) rocks(b, x, z, r, h);
  // Boarding hall with a ribbed roof and the long white hall behind it.
  gabled(b, 38.6, -8, 21, 10.4, g(38.6, -8) + .3, 5, { turn: PI / 2, skirt: 7, roofHex: '#8f9698', wallHex: '#b9ac96', rise: 1.6, beam: '#5d4632', open: true });
  gabled(b, 51.4, -13, 25, 9.6, g(51.4, -13) + .3, 5.4, { turn: PI / 2 + .12, skirt: 7, roofHex: '#e6e4dc', wallHex: '#c9bda6', rise: 1.8, beam: '#8f8574' });
  return b;
}
export const site = () => ({
  id, name: '에버랜드 썬더폴스', en: 'Everland Thunder Falls', lat, lon, lines: true, maxTris: 20000,
  footprint: [[-72, -14], [-64, -27], [-42, -31], [-6, -28], [30, -34], [48, -32], [62, -26], [60, 2], [46, 6], [44, 26], [34, 34], [16, 32], [-20, 16], [-46, 6], [-68, 0]],
  coll: [[33.6, 43.6, -18, 2, 4.6], [46.8, 56, -25, -1, 4.6]].map(c => [...c.slice(0, 4), Math.max(.6, c[4])]),
  notes: 'Original procedural model by scripts/regional-landmarks/everland/flume.mjs, the boats by movers.mjs in the same folder. Channel, order of the drops and outline: OpenStreetMap contributors (ODbL), ways 614543441, 614543442, 614543438 and 1214966467, compared with a satellite picture (Esri World Imagery, viewed only). Super flume of 2015 with a turntable, a backward drop and a 20 m drop, boats for eight, as listed at https://coasterpedia.net/wiki/Thunder_Falls_(Everland). The mapped lines cross at the summit; here the channels are set apart by a few metres. Estimates: heights along the channel, section, supports, rocks, summit hut, halls and lights. No logos or lettering.',
});
