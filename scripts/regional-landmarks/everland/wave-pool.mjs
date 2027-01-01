// Outdoor wave pool of Caribbean Bay: pale shallow beach, deep channel with the wave house, rock islands, a wreck and beach cabins.
import { CARIBBEAN_BAY, world } from './grounds.mjs';
import { PI, sin, cos, hypot, WALL, LIT, GLASS, builder, groundOf, levelled, insideOf, offEdge, bar, prism, flat, lathe, pool, gabled } from './kit.mjs';

export const id = 'caribbean-bay-wave-pool', lat = 37.2963, lon = 127.2015;
const g = groundOf(lat, lon);
// Outline: OpenStreetMap way 842283065. The first corner is the south-east end of the deep channel.
export const SHORE = [[35.5, 38.8], [15.5, -1.3], [15.3, -7.3], [15.2, -14], [22.7, -11.8], [26, -17], [26.5, -25.1], [32.7, -29.9], [42.6, -38.9], [43.2, -50.9], [36.8, -60.9], [28.5, -60], [25.8, -53], [18.6, -53.4], [16.4, -60], [17.4, -67.6], [12.6, -73.2], [-1.4, -68.8], [-7.9, -65.7], [-20.7, -71.2], [-32, -71.7], [-37.3, -66], [-48.5, -63.7], [-54, -53.6], [-54.8, -38.9], [-63, -19.8], [-59.8, -5.4], [-50.7, 1], [-41, 2], [-40.7, 6.7], [-29.9, 12.1], [-16.2, 7.8], [5.8, 52.9]];
export const BEACH = 15; // level ground around the shore
export const WATER = .25;
const SAND = '#e9dcbc';

function palm(b, x, y, z, h) {
  const lean = b.rng() * 6.3, t = [x + cos(lean) * .9, y + h, z + sin(lean) * .9], m = [x + cos(lean) * .25, y + h * .55, z + sin(lean) * .25];
  bar(b, [x, y - .4, z], m, .2, '#8b7355'); bar(b, m, t, .16, '#97805f');
  for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI + b.rng() * .3, d = [cos(a), sin(a)], p = r => [t[0] + d[0] * r, t[1] + .5 * r - .24 * r * r, t[2] + d[1] * r], w = [-d[1] * .38, d[0] * .38]; for (const [r0, r1, k0, k1] of [[0, 1.5, .2, 1], [1.5, 3, 1, .1]]) { const A = p(r0), B = p(r1), q = [[A[0] - w[0] * k0, A[1], A[2] - w[1] * k0], [A[0] + w[0] * k0, A[1], A[2] + w[1] * k0], [B[0] + w[0] * k1, B[1], B[2] + w[1] * k1], [B[0] - w[0] * k1, B[1], B[2] - w[1] * k1]], c = i % 2 ? '#5b8a45' : '#6d9a4d'; b.pushQuad(WALL, ...q, c); b.pushQuad(WALL, ...q.reverse(), c); } }
}
function island(b, x, z, rx, rz, turn, h) {
  const n = 11, R = [[1.1, -1.2], [1, .15], [.8, .6], [.45, .9], [0, 1]], j = Array.from({ length: 60 }, () => .82 + b.rng() * .36);
  const p = (k, i) => { const a = (i % n) / n * 2 * PI, f = R[k][0] * j[k * n + i % n], u = rx * f * cos(a), w = rz * f * sin(a); return [x + u * cos(turn) - w * sin(turn), R[k][1] < 0 ? R[k][1] : R[k][1] * h * (k > 2 ? 1 : j[(k * 5 + i % n) % 60]), z + u * sin(turn) + w * cos(turn)]; };
  for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < n; i++) { const c = ['#8a8172', '#9b9180', '#77705f'][(b.rng() * 3) | 0], q = [p(k, i + 1), p(k, i), p(k + 1, i), p(k + 1, i + 1)]; b.pushTri(WALL, q[0], q[1], q[2], c); b.pushTri(WALL, q[0], q[2], q[3], c); }
}
export function build() {
  const b = builder(1997);
  pool(b, SHORE, WATER, { hex: '#d6e9d2', rim: .1, rimHex: SAND, w: 3.2, depth: 5 });
  // Depth seen through the water: the shelf, the green sill and the deep channel towards the wave house.
  const film = (P, y, hex) => flat(b, P, WATER + y, hex, { bucket: GLASS });
  film([[-52, -24], [-46, -46], [-30, -58], [-8, -57], [10, -55], [22, -44], [28, -36], [20, -24], [12, -16], [12, -4], [14, -2], [-15, 5], [-30, 4], [-46, -8]], .03, '#a9e2d3');
  film([[-22.6, 3.4], [-20, -8], [-11, -17], [0, -20], [9.4, -17], [14.6, -9], [15, -1.6], [-15.4, 7.4], [-19, 7.4]], .05, '#a8da6e');
  film([[-15.8, 6.8], [-12, -1.4], [-4, -7], [6, -8.6], [15.2, -2.6], [35, 38.6], [5.9, 52.4]], .07, '#54c5d2');
  film([[1.4, 43.6], [31, 30.6], [35, 38.6], [5.9, 52.4]], .09, '#2f9fb4');
  island(b, -14.8, -49.4, 10, 5.4, .06, 2.6); island(b, -42.8, -28, 5, 8.6, .5, 2.2);
  for (const [x, z] of [[-19, -50], [-14, -48.4], [-9.6, -50.4], [-43, -31], [-42, -25]]) palm(b, x, 1.4, z, 4.8 + b.rng() * 1.6);
  // Wave house over the deep end: chamber wall with outlets, tiled wings, dark solar panels on the roof.
  const E = [[4.4, 55.4], [38.6, 39.6]], d = [(E[1][0] - E[0][0]), (E[1][1] - E[0][1])], l = hypot(...d), ux = d[0] / l, uz = d[1] / l, at = (u, w) => [E[0][0] + ux * u - uz * w, E[0][1] + uz * u + ux * w], Q = (u, y, w) => { const [x, z] = at(u, w); return [x, y, z]; }, R = (u0, u1, w0, w1) => [at(u0, w0), at(u1, w0), at(u1, w1), at(u0, w1)];
  prism(b, R(-1, l + 1, -1.4, 9), -4, 5, '#ded0b4'); prism(b, R(-1.6, l + 1.6, -2, 9.6), 5, 5.5, '#efe6d2', { bottom: true });
  for (let i = 0; i < 9; i++) { const u = 1.6 + i * (l - 3.2) / 8; b.pushQuad(GLASS, Q(u + 1.3, .3, -1.45), Q(u - 1.3, .3, -1.45), Q(u - 1.3, 2.6, -1.45), Q(u + 1.3, 2.6, -1.45), '#24505c'); bar(b, Q(u - 1.7, 0, -1.6), Q(u - 1.7, 4.8, -1.6), .22, '#c9b893'); b.pushQuad(LIT, Q(u + .5, 3.4, -1.46), Q(u - .5, 3.4, -1.46), Q(u - .5, 4.2, -1.46), Q(u + .5, 4.2, -1.46), '#f0cf8d'); }
  for (let i = 0; i < 11; i++) for (let k = 0; k < 2; k++) { const u = 1 + i * (l - 2) / 11, w = 1 + k * 3.6, q = [Q(u, 5.7, w), Q(u + 2.9, 5.7, w), Q(u + 2.9, 6.7, w + 3), Q(u, 6.7, w + 3)]; b.pushQuad(GLASS, ...[...q].reverse(), '#1f2c45'); b.pushQuad(WALL, ...q, '#8d9296'); }
  const ang = Math.atan2(uz, ux);
  for (const [u, w] of [[-4.6, 3], [l + 4.6, 3]]) { const [x, z] = at(u, w); gabled(b, x, z, 9.6, 6.4, .2, 4.6, { turn: ang + PI / 2, roofHex: '#b8604f', wallHex: '#e6d5b4', rise: 2, skirt: 6 }); }
  // Cabins with red tiles along the east side, each on its own terrace.
  for (const [x, z, w, dd, t, h] of [[51, -18, 13, 8, 1.35, 3.4], [58, 0, 11, 7, 1.5, 3.4], [50, 14, 9, 6.4, 1.2, 3], [61, 26, 22, 8, 1.4, 4]]) gabled(b, x, z, w, dd, (offEdge(SHORE, x, z) < BEACH ? 0 : g(x, z)) + .3, h, { turn: t, roofHex: ['#b8604f', '#a9574a', '#c06c58'][((x + z) | 0) % 3], wallHex: '#ead9b8', rise: 1.9, skirt: 5 });
  // Wreck in the shallows at the west shore: broken hull, three masts with spars.
  const s = [-50.6, -13], st = 1.05, S = (u, y, w) => [s[0] + u * cos(st) - w * sin(st), y, s[1] + u * sin(st) + w * cos(st)], n = 8, half = i => 2.3 * Math.sqrt(Math.max(0, 1 - ((i / n * 2 - 1) ** 2) * .92));
  for (let i = 0; i < n; i++) for (const q of [-1, 1]) for (const [y0, y1, k0, k1, c] of [[-.8, 1.2, .55, .95, '#5a4331'], [1.2, 2.7, .95, 1, '#6d5340']]) { const a = S(-8.5 + 17 * i / n, 0, 0), u0 = -8.5 + 17 * i / n, u1 = u0 + 17 / n, up = (i === 0 || i === n - 1) && y1 > 2 ? .9 : 0, f = [S(u0, y0, q * half(i) * k0), S(u1, y0, q * half(i + 1) * k0), S(u1, y1 + up, q * half(i + 1) * k1), S(u0, y1 + up, q * half(i) * k1)]; b.pushQuad(WALL, ...(q > 0 ? f : [...f].reverse()), c); b.pushQuad(WALL, ...(q > 0 ? [...f].reverse() : f), '#4b382a'); }
  const plank = Array.from({ length: n + 1 }, (_, i) => S(-8.5 + 17 * i / n, 0, half(i) * .9)), back = Array.from({ length: n + 1 }, (_, i) => S(-8.5 + 17 * i / n, 0, -half(i) * .9)).reverse(); flat(b, [...plank, ...back].map(p => [p[0], p[2]]), 1.7, '#8a6d50');
  for (const [u, h] of [[-5, 9], [0, 11.4], [5.2, 8.4]]) { bar(b, S(u, 1, 0), S(u + .6, h, .2), .17, '#4f3c2d'); for (const k of [.5, .74, .93]) { const w = 3.4 * (1.25 - k); bar(b, S(u + .6 * k, h * k, -w), S(u + .6 * k, h * k, w), .09, '#5d4735'); } for (const q of [-1, 1]) bar(b, S(u + .55, h * .93, 0), S(u - 1.6, 2.6, q * 2), .03, '#3b2f26'); }
  // Sun loungers under parasols on the north beach.
  const C = ['#f1ece0', '#e7cf94', '#d98c6b'];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 15; i++) {
    const x = -46 + i * 5.7 + r * 2.4, z = -76.6 - r * 4 + (i > 11 ? 3 : 0) + (i < 2 ? 4 : 0); if (insideOf(SHORE, x, z + 3.4)) continue; const y = .02;
    lathe(b, x, z, [[1.5, y + 2.2], [.8, y + 2.7], [.05, y + 2.95]], C[(i + r) % 3], { sides: 8 }); lathe(b, x, z, [[.05, y + 2.9], [1.5, y + 2.18]], '#cfc6b2', { sides: 8 }); bar(b, [x, y - .5, z], [x, y + 2.8, z], .045, '#d9d5ca');
    for (const k of [-.9, .9]) { bar(b, [x + k, y + .35, z - .9], [x + k, y + .35, z + .6], .3, '#f6f3ea', { r2: .05, caps: true }); bar(b, [x + k, y + .35, z - .9], [x + k, y + .85, z - 1.4], .3, '#f6f3ea', { r2: .05 }); }
  }
  for (const [x, z] of [[-34, -80], [-8, -79], [20, -80], [38, -70], [50, -56], [51, -42], [-62, -58], [-66, -34]]) palm(b, x, 0, z, 5.4 + b.rng() * 1.6);
  return b;
}
export const site = () => ({
  id, name: '캐리비안 베이 실외 파도풀', en: 'Caribbean Bay Outdoor Wave Pool', lat, lon, maxTris: 20000,
  footprint: [[52, 48], [72, 36], [68, -10], [66, -58], [44, -76], [18, -86], [-30, -85], [-60, -75], [-68, -40], [-72, -16], [-60, 10], [-34, 20], [-12, 34], [0, 68], [14, 68]],
  // Not dug out: the game seats a model on the ground at its anchor, and that lies inside this pool.
  pads: levelled(lat, lon, SHORE, 0, BEACH),
  yards: [world(CARIBBEAN_BAY)],
  coll: [{ pts: [[4, 56], [38.4, 40], [42.2, 48], [7.8, 64]], h: 5.4 }, { pts: [[-22, -53], [-8, -53], [-7, -46], [-21, -46]], h: 2 }],
  notes: 'Original procedural model by scripts/regional-landmarks/everland/wave-pool.mjs. Shore line: OpenStreetMap contributors (ODbL), way 842283065. The pale shelf, the green sill, the deep channel, two rock islands, the masts at the west shore, the solar panels on the wave house and the red tiled cabins follow the satellite picture (Esri World Imagery, viewed only). The ground under the pool and its beach is levelled, since the national terrain is too coarse for it. Estimates: water level, heights, the hull of the wreck, wave outlets, cabins, palms, parasols and lights. No logos or lettering.',
});
