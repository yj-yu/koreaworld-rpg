// The open yard below the mosque hill in Itaewon: residents' parking bays, a persimmon tree with a wooden platform (평상) under it,
//   and a hopscotch court (사방치기) one can play. One more zone of itaewon-hill.js: same material, same sheet.
// Estimates (추정): everything here. Map data show only an empty lot between the houses, so what stands on it is what such yards
//   in Seoul usually have. The cars in the bays are entries of public/data/parking/p_0_1.bin (scripts/add-yard-cars.mjs).
import { uv, LOT, BULB } from './itaewon-hill-art.js';
const { sin, cos, PI, max, min } = Math;
export const BOX = [1688, 1729, 3596, 3621];
/** Bays: lower x, z of the first one, how many, which way the noses point. 2.5 x 5 m each */
export const ROWS = [[1707, 3601.8, 8, 1], [1707, 3612.8, 8, -1]];
/** Court: middle of the first square and what is stepped on in turn, one foot or two. Metres, going to +z */
export const HOP = { x: 1696.6, z: 3602.2, s: .62, beats: [[0, 1], [1, 2], [2, 1], [3, 2], [4, 2], [3, 2], [2, 1], [1, 2], [0, 1]] };
export const DECK = { x: 1692.2, z: 3606.6 }, TREE = { x: 1690.6, z: 3609.6 };
/** Street lamps: x, z, which way the arm reaches. Their light on the ground is in pools.js */
export const LAMPS = [[1704.8, 3603, -1], [1717, 3619, -1]];
const SEG = { 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg' };

/** Month in Korea, 1 to 12. The fruit hangs from October to January, leaves from April to October, cabbages stand in the tubs from November to March */
export const month = (t = Date.now()) => new Date(t + 324e5).getUTCMonth() + 1;
export const season = (m = month()) => ({ cold: m > 10 || m < 4, fruit: m > 9 || m < 2, leaves: m > 3 && m < 11 });

export function yard(K, q, when = season()) {
  const { S, solids } = q, G = (x, z) => K.ground(x, z), solid = (x, z, w, d, h) => solids.push({ pts: new Float32Array([x - w / 2, z - d / 2, x + w / 2, z - d / 2, x + w / 2, z + d / 2, x - w / 2, z + d / 2]), x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top: G(x, z) + h });
  /** a flat thing laid on the ground, cut into pieces that follow it */
  const lay = (x0, z0, x1, z1, lift, col, step = 2) => { const n = Math.ceil((x1 - x0) / step), m = Math.ceil((z1 - z0) / step), P = (i, j) => { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * j / m; return [x, G(x, z) + lift, z]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) S.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), typeof col === 'function' ? col(i, j) : col); };
  const plain = S.unseen; S.unseen = (y, z, ny) => ny < -.99; S.at(null); // no undersides
  // ---- parking: worn asphalt, white bays, wheel stops, two boards
  const [ax, az] = ROWS[0], bx = ax + 20, bz = ROWS[1][1] + 5; lay(ax - .5, az - .5, bx + .5, bz + .5, .03, (i, j) => { const k = .325 + .006 * ((i * 5 + j * 3) % 4); return [k, k, k * 1.01]; }); lay(bx + .5, az + 5, bx + 3, bz - 5, .03, [.33, .33, .334]);
  for (const [x, z, n, dir] of ROWS) { for (let i = 0; i <= n; i++) lay(x + i * 2.5 - .05, z, x + i * 2.5 + .05, z + 5, .045, '#d8d6cf', 2.5); const e = dir > 0 ? z : z + 5; lay(x, e - .05, x + n * 2.5, e + .05, .045, '#d8d6cf', 2.5); for (let i = 0; i < n; i++) { const X = x + 1.25 + i * 2.5, Zs = dir > 0 ? z + .75 : z + 4.25; S.box(X, G(X, Zs) + .03, Zs, 1.7, .11, .15, '#8d8b85'); for (const s of [-.6, 0, .6]) S.box(X + s, G(X, Zs) + .035, Zs, .22, .11, .154, '#d9b13a'); } }
  { const x = ax - 1.1, z = az + 8, y = G(x, z); for (const s of [-.5, .5]) S.bar([x, y, z + s], [x, y + 2.2, z + s], .03, '#7b8083', 6); S.box(x, y + 1.45, z, .04, .72, 1.3, '#2b5b8a'); for (const s of [-1, 1]) { S.face(x + s * .024, y + 1.49, z, 1.24, .175, s * PI / 2, uv(LOT)); for (const [a, b, w, h] of [[-.12, 1.72, .07, .4], [.02, 2.05, .24, .07], [.02, 1.87, .24, .07], [.14, 1.87, .07, .25]]) S.box(x + s * .022, y + b, z - s * a, .006, h, w, '#f2f2ee'); } solid(x, z, .1, 1.1, 2.2); }
  // ---- the edge of the slope: tubs with ornamental cabbages, in the warm months flowers
  for (let i = 0; i < 6; i++) { const z = 3598 + i * 2.1, x = 1700.2, y = G(x, z); S.tube(x, y - .1, z, .30, .36, .5, i % 2 ? '#7a3f2c' : '#5d5a55', 10); S.tube(x, y + .36, z, .33, .33, .03, '#3a2c22', 10); for (let k = 0; k < 4; k++) { const X = x + .16 * cos(k * 1.57 + i), Z = z + .16 * sin(k * 1.57 + i); S.ball(X, y + .42, Z, .15, '#5f7350', 8, .32).ball(X, y + .45, Z, .10, (when.cold ? ['#7d5a78', '#c9c6b2'] : ['#b0485c', '#c9973a'])[(i + k) % 2], 7, .45).ball(X, y + .475, Z, .055, (when.cold ? ['#94688c', '#dcd8c0'] : ['#c05a70', '#d8ac4c'])[(i + k) % 2], 6, .6); } solid(x, z, .7, .7, .5); }
  // ---- two lamps
  for (const [x, z, a] of LAMPS) { const y = G(x, z), g = new K.THREE.SphereGeometry(.15, 10, 6); S.tube(x, y - .05, z, .11, .09, .5, '#565b5e', 10).tube(x, y + .4, z, .055, .04, 4.5, '#6c7174', 8).bar([x, y + 4.85, z], [x, y + 5, z + a * .8], .03, '#6c7174', 6).box(x, y + 4.98, z + a * .95, .26, .07, .6, '#4d5254').geo(g, '#fff6df', new K.THREE.Matrix4().makeScale(.8, .35, 1.6).setPosition(x, y + 4.97, z + a * .95), uv(BULB)); g.dispose(); solid(x, z, .25, .25, 5); }
  // ---- persimmon tree, in winter bare with a few fruits left for the magpies
  { const { x, z } = TREE, y = G(x, z), twig = (p, a, up, L, r, d) => { const e = [p[0] + cos(a) * cos(up) * L, p[1] + sin(up) * L, p[2] + sin(a) * cos(up) * L]; S.bar(p, e, r, d > 1 ? '#4c4138' : '#5a4d42', d > 1 ? 6 : 4); if (!d) { fruit.push(e); return; } for (let k = 0; k < 3; k++) twig(e, a + (k - 1) * .95 + d * .4, up + (k === 1 ? .22 : -.25), L * .70, r * .56, d - 1); }, fruit = [];
    S.bar([x, y - .1, z], [x + .08, y + 1.7, z], .15, '#5a4d42', 8); for (let k = 0; k < 4; k++) twig([x + .08, y + 1.55 + k * .06, z], k * 1.57 + .5, .8, 1.35, .075, 2); fruit.forEach((e, i) => { if (when.leaves) S.ball(e[0], e[1] + .02, e[2], .42 + i % 3 * .07, ['#54703a', '#486334', '#5f7a40'][i % 3], 7, .7); if (when.fruit && i % 2) S.ball(e[0], e[1] - .09, e[2], .055, i % 4 > 2 ? '#c9541f' : '#d96a24', 6, .85); }); for (let i = 0; i < 9; i++) { const a = i * .698; S.box(x + .62 * cos(a), y - .08, z + .62 * sin(a), .4, .22, .16, '#8b8880', -a + PI / 2); } solid(x, z, .5, .5, 3); }
  // ---- the platform, a tray with tea and peeled persimmons, shoes, a brazier
  const { x: dx, z: dz } = DECK, dy = G(dx, dz); { for (let i = 0; i < 9; i++) S.box(dx - 1.2 + i * .3, dy + .36, dz, .285, .05, 1.9, i % 2 ? '#b08a5a' : '#a57f50'); S.box(dx, dy + .24, dz - .85, 2.6, .12, .08, '#8a6843'); S.box(dx, dy + .24, dz + .85, 2.6, .12, .08, '#8a6843'); for (const a of [-1.15, 0, 1.15]) for (const b of [-.8, .8]) S.box(dx + a, dy - .05, dz + b, .1, .42, .1, '#7a5b3a'); solid(dx, dz, 2.6, 1.8, .40);
    S.box(dx + .1, dy + .41, dz, 1.5, .012, 1.3, '#8a2f3a'); S.box(dx + .1, dy + .415, dz, 1.36, .012, 1.16, '#d8b0a4'); S.tube(dx + .1, dy + .43, dz, .26, .27, .02, '#7a4a2a', 14); if (when.fruit) for (let i = 0; i < 5; i++) S.ball(dx + .1 + .12 * cos(i * 1.26), dy + .475, dz + .12 * sin(i * 1.26), .042, '#d96a24', 7, .8); S.tube(dx - .3, dy + .43, dz + .2, .07, .08, .13, '#d9d4c4', 10); for (const s of [-.07, .07]) S.box(dx + .55 + s, dy + .005, dz + 1.2, .09, .06, .25, '#5a3c5a'); }
  // ---- laundry rack, clothes bin, bags for collection, a child's scooter
  { const x = 1690, z = 3600.6, y = G(x, z); for (const s of [-.8, .8]) S.bar([x + s, y, z - .3], [x + s, y + 1.15, z + .3], .015, '#b9bdbd', 5).bar([x + s, y, z + .3], [x + s, y + 1.15, z - .3], .015, '#b9bdbd', 5); for (const b of [-.3, 0, .3]) S.bar([x - .8, y + 1.12, z + b], [x + .8, y + 1.12, z + b], .008, '#b9bdbd', 4); [['#d9d4c4', -.5, -.3, .5], ['#4f7f9b', 0, 0, .4], ['#c2452f', .45, .3, .45], ['#e6e2d8', .2, -.3, .35]].forEach(([c, a, b, w]) => S.box(x + a, y + .52, z + b, w, .6, .02, c)); solid(x, z, 1.7, .7, 1.1); }
  { const x = 1689.2, z = 3617, y = G(x, z); S.box(x, y, z, .7, 1.45, .7, '#3f7a4d'); S.box(x + .36, y + 1.0, z, .02, .22, .5, '#23302a'); solid(x, z, .7, .7, 1.45); [['#e4e2dc', .75, .2, .3], ['#dfe3e6', 1.25, -.1, .26], ['#8fb3c9', .95, .65, .24]].forEach(([c, a, b, r]) => S.ball(x + a, y + r * .72, z + b, r, c, 12, .8).tube(x + a, y + r * 1.42, z + b, r * .28, r * .12, r * .4, c, 7)); }
  { const x = 1698.6, z = 3608.2, y = G(x, z); S.box(x, y + .09, z, .12, .03, .5, '#2f8a8a'); S.bar([x, y + .1, z - .25], [x, y + .75, z - .33], .014, '#c9cdd0', 5).bar([x - .16, y + .75, z - .33], [x + .16, y + .75, z - .33], .016, '#e2632e', 5); for (const s of [-.27, .27]) S.ball(x, y + .055, z + s, .055, '#23262a', 8); }
  // ---- hopscotch: 1, 2 3, 4, 5 6, the sky
  { const { x, z, s } = HOP, W = '#ece8dc', line = (x0, z0, x1, z1) => lay(min(x0, x1) - .02, min(z0, z1) - .02, max(x0, x1) + .02, max(z0, z1) + .02, .035, W, 1), cell = (a, b, n) => { const u = x + a * s, v = z + b * s, h = s / 2; line(u - h, v - h, u + h, v - h); line(u - h, v + h, u + h, v + h); line(u - h, v - h, u - h, v + h); line(u + h, v - h, u + h, v + h);
    const c = { a: [-1, 2, 1, 2], b: [1, 0, 1, 2], c: [1, -2, 1, 0], d: [-1, -2, 1, -2], e: [-1, -2, -1, 0], f: [-1, 0, -1, 2], g: [-1, 0, 1, 0] }; for (const k of SEG[n] || '') { const [p, r, e, f] = c[k], m = .055; line(u + p * m * -1, v - r * m * -1, u + e * m * -1, v - f * m * -1); } };
    cell(0, 0, 1); cell(-.5, 1, 2); cell(.5, 1, 3); cell(0, 2, 4); cell(-.5, 3, 5); cell(.5, 3, 6); for (let i = 0; i < 10; i++) { const a = i * PI / 10, b = (i + 1) * PI / 10; const P = (t, r) => { const X = x - cos(t) * r, Z = z + 3.5 * s + sin(t) * r; return [X, G(X, Z) + .035, Z]; }; S.quad(P(a, s + .02), P(b, s + .02), P(b, s - .02), P(a, s - .02), W); } }
  S.unseen = plain; S.at(null);
}
/** Where the player lands for a beat */
export const step = k => { const { x, z, s, beats } = HOP, r = beats[k][0]; return { x, z: z + r * s + (r === 4 ? .1 : 0), two: beats[k][1] === 2, yaw: k > 3 ? PI : 0 }; };
/** gap: seconds between two presses. 0 in time, -1 while still in the air, 1 too late to keep the balance */
export const inTime = gap => gap < .30 ? -1 : gap > 1.05 ? 1 : 0;
