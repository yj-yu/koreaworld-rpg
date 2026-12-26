// Amazon Express: round rafts on a winding river through the wood, with a belt back up to the landing.
import { PI, sin, cos, max, min, hypot, WALL, LIT, GLASS, builder, groundOf, smooth, bar, lathe, gabled } from './kit.mjs';
import { place } from './plan.mjs';

const at = place(440, 205), g = groundOf(at.lat, at.lon);
// OpenStreetMap way 614628769, metres from the anchor.
const PLAN = [[-59.3, 13.1], [-40.7, 15.8], [-35.4, 19.8], [-21.2, 23.9], [-7, 22.9], [4.5, 13.3], [6.1, 2.2], [11.8, -4.8], [16.6, -5.1], [21.5, -2.3], [23.4, 6.5], [23.7, 22.8], [29.4, 30.5], [39.4, 37], [52, 39.1], [65.8, 33.6], [71.3, 25.2], [73.4, 12.5], [73.7, .6], [66.7, -10.3], [52.9, -15.6], [38, -16.2], [27.4, -13.5], [18.8, -13.2], [9.3, -13.8], [-4.8, -21.3], [-12.1, -27.9], [-22.6, -33.1], [-31.5, -32], [-38.3, -25.7], [-43.5, -17], [-50.2, -15.1], [-54.2, -16], [-57.8, -21.4], [-63.5, -27.3], [-71.3, -27.6], [-79.1, -25.2], [-84.3, -18.6], [-85.1, -9.9], [-88.5, -5.7], [-90.4, -1.6], [-90.7, 5.2], [-87, 9.5], [-79.4, 13.6], [-70.8, 16], [-64.6, 14.9]];
export const WIDE = 2.6, BELT = 17; // half the width of the river, metres of belt at the end
/** Middle of the water, round the whole river. It starts at the landing and only falls until the belt lifts the rafts again. */
export function river() {
  const P = smooth(PLAN.map(([x, z]) => [x, 0, z]), 2, true), G = P.map(([x, , z]) => g(x, z));
  // start where the ground is highest, so that the river can fall all the way with little work under it
  const n = P.length; let start = 0; for (let i = 0; i < n; i++) if (G[i] > G[start]) start = i;
  const Q = P.map((_, i) => (start + i) % n), y = Q.map(i => G[i] + .5), belt = Math.round(BELT / 2);
  for (let i = n - belt - 1; i >= 0; i--) y[i] = max(y[i], (y[i + 1] ?? -99) + .012);
  for (let k = 0; k < 14; k++) for (let i = 1; i < n - belt; i++) y[i] = max(y[i], (y[i - 1] + 2 * y[i] + (y[i + 1] ?? y[i])) / 4); // no steps
  const low = y[n - belt - 1]; for (let i = n - belt; i < n; i++) { const t = (i - (n - belt - 1)) / (belt + 1); y[i] = low + (y[0] - low) * t * t * (3 - 2 * t); }
  return Q.map((i, k) => [P[i][0], y[k], P[i][2]]);
}
/** What people walk into: pieces of the river from bank to bank */
function banks(P, step = 4) {
  const n = P.length, edge = (i, s) => { const a = P[(i + n - 1) % n], p = P[i % n], c = P[(i + 1) % n], l = hypot(c[0] - a[0], c[2] - a[2]) || 1, w = s * (WIDE + .9); return [p[0] - (c[2] - a[2]) / l * w, p[2] + (c[0] - a[0]) / l * w]; };
  return Array.from({ length: Math.ceil(n / step) }, (_, k) => { const i = k * step, j = min(i + step, n); return { pts: [edge(i, 1), edge(j, 1), edge(j, -1), edge(i, -1)].map(q => q.map(v => +v.toFixed(2))), h: +(P[i][1] + .8).toFixed(2) }; });
}
export const rapids = {
  build() {
    const b = builder(1994), P = river(), n = P.length, side = P.map((_, i) => { const a = P[(i + n - 1) % n], c = P[(i + 1) % n], l = hypot(c[0] - a[0], c[2] - a[2]) || 1; return [-(c[2] - a[2]) / l, (c[0] - a[0]) / l]; }), belt = n - Math.round(BELT / 2);
    const at2 = (i, w, h) => { i = (i + n) % n; return [P[i][0] + side[i][0] * w, P[i][1] + h, P[i][2] + side[i][1] * w]; }, ROCK = ['#7f7565', '#93897a', '#6f6658'];
    for (let i = 0; i < n; i++) {
      const j = i + 1, up = i >= belt, W = WIDE;
      b.pushQuad(up ? WALL : GLASS, at2(i, W, up ? .1 : 0), at2(j, W, up ? .1 : 0), at2(j, -W, up ? .1 : 0), at2(i, -W, up ? .1 : 0), up ? (i % 2 ? '#4a4d50' : '#3c3f42') : i % 5 === 0 ? '#a9d6d2' : '#6fb0ac');
      for (const s of [-1, 1]) {
        const c = ROCK[(b.rng() * 3) | 0], o = 1.1, H = .85, low = k => { const p = at2(k, s * (W + o), 0); return [p[0], min(g(p[0], p[2]) - 1.4, p[1] - .3), p[2]]; };
        const q = [[at2(i, s * W, -.5), at2(j, s * W, -.5), at2(j, s * W, H), at2(i, s * W, H)], [at2(i, s * W, H), at2(j, s * W, H), at2(j, s * (W + o), H - .1), at2(i, s * (W + o), H - .1)], [at2(i, s * (W + o), H - .1), at2(j, s * (W + o), H - .1), low(j), low(i)]];
        for (const f of q) b.pushQuad(WALL, ...(s < 0 ? f : [...f].reverse()), c);
      }
    }
    // Boulders beside the water, foam where it runs quickly.
    for (let i = 0; i < n; i += 3) { const s = b.rng() < .5 ? -1 : 1, p = at2(i, s * (WIDE + 1.6 + b.rng() * 1.4), 0), r = .7 + b.rng() * 1.1, y = g(p[0], p[2]); if (P.some((q, k) => Math.abs(k - i) > 4 && Math.abs(k - i) < n - 4 && hypot(q[0] - p[0], q[2] - p[2]) < WIDE + r + .4)) continue; lathe(b, p[0], p[2], [[r * 1.1, y - 1], [r, y + r * .5], [r * .5, y + r * 1.1], [0, y + r * 1.25]], [ROCK[i % 3], ROCK[(i + 1) % 3], ROCK[i % 3]], { sides: 6, smooth: false }); }
    // Landing: a round thatched roof over the first metres of the river, a hut and torches.
    const [x, y, z] = P[2]; for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, p = [x + 7 * cos(a), z + 7 * sin(a)]; if (P.some(q => hypot(q[0] - p[0], q[2] - p[1]) < WIDE + .5)) continue; bar(b, [p[0], g(...p) - 1.5, p[1]], [p[0], y + 4.4, p[1]], .22, '#7a5a3c'); bar(b, [p[0], y + 2.4, p[1]], [p[0], y + 2.8, p[1]], .16, '#ffcf80', { bucket: LIT, caps: true }); }
    lathe(b, x, z, [[8.4, y + 4], [5, y + 6.4], [1.4, y + 8.4], [.2, y + 9.4]], (k, i) => ['#a8895a', '#98794c', '#b59768'][(i + k) % 3], { sides: 18, smooth: false }); lathe(b, x, z, [[1.4, y + 8.2], [5, y + 6.2], [8.4, y + 3.9]], '#6d5436', { sides: 18 });
    const h = at2(6, 10.5, 0); gabled(b, h[0], h[2], 9, 6, g(h[0], h[2]) + .3, 3, { roofHex: '#a8895a', wallHex: '#b98d62', rise: 2.2, skirt: 5 });
    for (let i = belt; i < n; i += 2) for (const s of [-1, 1]) bar(b, at2(i, s * (WIDE + .2), .8), at2(i, s * (WIDE + .2), 1.8), .06, '#c9b48a');
    return b;
  },
  site: () => { const P = river(), h = P[2]; return { id: 'everland-amazon-express', name: '에버랜드 아마존 익스프레스', en: 'Everland Amazon Express', ...at, lines: true, maxTris: 20000, footprint: [[-97, 3], [-86, -24], [-64, -36], [-22, -39], [2, -26], [42, -22], [68, -17], [81, 0], [78, 28], [52, 45], [24, 38], [8, 28], [-22, 30], [-60, 21], [-86, 17]], trees: P.filter((_, i) => i % 5 === 0).map(p => [p[0], p[2], 6]).concat([[h[0], h[2], 11]]),
    coll: banks(P),
    notes: 'Original procedural model by scripts/regional-landmarks/everland/river-rapids.mjs, rafts by movers.mjs in the same folder. Course of the river: OpenStreetMap (ODbL) way 614628769. River rapids of 1994: https://coasterpedia.net/wiki/Everland. Trees hide the river in the satellite picture (Esri World Imagery, viewed only). Estimates: width, where the landing and the belt are (at the highest ground), fall of the water, banks, hut and lights. No logos or lettering.' }; },
};
