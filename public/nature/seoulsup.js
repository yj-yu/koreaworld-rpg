// Seoul Forest (서울숲) as it stands: the racehorses at the main entrance, the floor fountain, the white letters, the mirror pond with its
// metasequoias, the climbing giant of the playground, the ginkgo grove, the fittings of the deer yard and the quiz posts. Drawn by kit.js, out of the main bundle.
//   What moves and what can be used is public/sights/seoulsup.js; fence and feed machine of the deer yard are big-parks.js.
//   Places: OpenStreetMap (ODbL): horses node 6807931336, fountain way 924019515, mirror pond 924019558, playground 856378843 with its steps, deer yard.
//   Facts: mediahub.seoul.go.kr: running horses with jockeys recall the Ttukseom race track (1954 to 1989; the park opened in 2005); the floor
//   fountain is behind them; metasequoias stand in rows along the south side of the mirror pond, a walk of bare earth between them, stepping stones at the water, setts and a low hoop fence on the north side; one broad old ginkgo stands alone on the family lawn (photographs mediahub.seoul.go.kr 2010950 and 2014027, place from Sentinel-2); the ginkgos are saplings of a nursery left as they grew; inside the giant
//   one climbs through his body. The pond is drained in winter (koreaclear.com, 2026), here the water stays. Shape of the white letters, hay racks, log screens: Wikimedia Commons pictures.
//   Fountain square 25 by 23 m, way 924019515. The gallery garden (갤러리정원, garden of 950 m2) keeps the concrete of the old water works: walls with creepers under a
//   grid of beams (mediahub.seoul.go.kr/archives/1301833). The four round tanks are the settling tanks of the Ttukdo Arisu water works, whose outlines the map has.
//   ESTIMATES: number, pose and size of the horses, the whole build of the giant (no free picture found), sizes, tree spacing, the exact place of the
//   ginkgo grove, letters and racks, height and division of the garden walls and tanks, and the quiz posts (the park really has a free quiz walk on paper, 10 to 17 h; posts with O and X are play).
import { sculpt, hash, tint, mix } from './kit.js';
import { TENT, tent } from './seoulsup-tent.js';
import { build as courts } from './han-park.js'; // its courts for tennis, basketball and small turf pitches

export const id = 'seoulsup', R = 210, FINE = 60;
const { hypot, sin, cos, PI, max, min, atan2, abs } = Math;
const BRONZE = [.31, .28, .23], STONE = [.58, .56, .53], GRANITE = [.50, .50, .50], DARK = [.33, .33, .34], WOOD = [.55, .45, .34], STEEL = [.60, .62, .63], WHITE = [.86, .86, .84], SAND = [.63, .57, .48], HAY = [.60, .56, .38], LOG = [.55, .47, .37];
/** quiz posts of the walk, in order: [x, z, yaw of the board (0 looks south)] */
export const POSTS = [[5657.5, 2512, .33], [5600, 2466, .33], [5462, 2553, .5], [5031, 2569, .45], [5510, 2668, .4]];
/** the floor fountain: middle, turn, half its side */
export const FOUNTAIN = { x: 5625.5, z: 2483.2, yaw: -.333, half: 7.4 };
/** mirror pond: middle, turn, half its sides. The water is public/sights/seoulsup.js */
export const POND = { x: 5562.3, z: 2468.1, yaw: -.326, a: 26.4, b: 3.95 };
/** the lone ginkgo of the family lawn. Place from Sentinel-2 (the one yellow spot in November, its shadow in winter), good to about 4 m; height and spread ESTIMATED */
export const LONE = [5436, 2404];
/** settling tanks of the water works: middle and radius */
export const TANKS = [[5203.8, 2586.7, 17.2], [5238.6, 2603.7, 17.2], [5187.5, 2686.1, 14.8], [5219, 2701.3, 14.8]];
/** gallery garden: middle, turn, half its length (east and west) and depth */
export const GALLERY = { x: 5483, z: 2761.5, yaw: -.443, a: 16.6, b: 11.4 };
/** the giant: his seat on the ground and the way he looks (east, down the slope); his chest is deck metres up */
export const GIANT = { x: 5452, z: 2574, yaw: 1.57, deck: 3.3 };
/** stairs and slide on the real ground, in his own metres: z ahead, y up from his seat. H: height of the ground */
export function giantForm(H) {
  const G = GIANT, at = v => H(G.x + sin(G.yaw) * v, G.z + cos(G.yaw) * v), y = H(G.x, G.z), a = max(-1.2, min(1.2, at(-6.4) - y)), b = max(-1.6, min(1, at(8.8) - y));
  return { y, stairs: [[-6.4, a], [-1.3, G.deck]], slide: [[.9, 3.3], [2.2, 2.92 + b * .04], [4.2, 1.75 + b * .4], [6.2, .85 + b * .85], [7.8, .42 + b], [8.8, .34 + b]] };
}
/** sports grounds between the family lawn and the station side, OSM outlines: [name, kind of han-park.js, middle, length, width, courts along and across, look] */
const COURTS = [['tennisA', 11, 5465.2, 2204.1, 49.2, 30.4, 3, 160], ['tennisB', 11, 5504.3, 2216.8, 32.6, 30.4, 2, 160], ['turf', 13, 5533.1, 2239.1, 53.8, 31, 1, 1, 0, 0, -.32], ['basket', 12, 5561.6, 2281.3, 33.6, 25.2, 1, 1, 1, 0, -.32]]
  .map(([k, kind, x, z, L, W, a, b, c = 1, look = 0, yaw = 1.259]) => ({ k, kind, x, z, L, W, a, b, c, look, yaw, p: 0, seed: 7, r: hypot(L, W) / 2 }));
/** the three jokgu courts north of the basketball court. Outline: OSM way of a pitch, 29.4 by 18.9 m; number and size of the courts, 3 of 6.1 by 13.4 m: seoulforest.or.kr/info/facility.
 *  Three of that width fill the outline only side by side, so they lie across it, north to south. Colours, nets and the line in the middle ESTIMATED */
export const JOKGU = { x: 5572.4, z: 2246, yaw: -.337, a: 14.6, b: 9.4, step: 9.75, long: 13.4, wide: 6.1 };
/** trees of the skate park, [u, v] on its floor: the three on the floor, then the rows close round it on the south (with a gap at the steps), east, north and west.
 *  Read from the picture from the air in the guide map of the park, whose top is south. Kind (zelkova) and height ESTIMATED; seoulsup-far.js plants them, so that they are seen from afar too */
export const SKATE = { x: 5677.2, z: 2383.9, yaw: -.324, trees: [[9, 6.6], [9, .2], [9, -7],
  ...[29.5, 22.6, 13.5, 7.8, .3, -5.1, -10, -14.8, -19.6, -23.5, -28.6].map(u => [u, 21.6]), ...[16.3, 9, 2.3, -5.7, -10.3, -16.3].map(v => [32.5, v]),
  ...[27.4, 19.5, 6.3, .3, -6.3, -11.8, -18.4, -25, -30.4].map(u => [u, -21]), ...[21, 14.3, 7.7, 1.7, -5, -9.7].map(v => [-33.6, v])] };
/** the bed of the racehorses beside the entrance walk: middle and turn; +u runs to the entrance */
export const HORSES = { x: 5659, z: 2491.7, yaw: -.326 };
/** the white letters 서울숲 stand in more than one place. First: on the ground beside the square, behind the horses and left of them for somebody who comes in (photograph of December 2024,
 *  mediahub.seoul.go.kr 2012910; place read off that picture, good to about 5 m). Then at the gates 9 and 15, which the park's own guide of 2017 names (seoulforest.or.kr/9737): on posts behind a wall of
 *  rough stone by the pavement (photograph of 2013, Wikimedia Commons, gate not told). ESTIMATED: which of the two gates had the wall, the exact spots there, all sizes */
export const SIGNS = [{ x: 5635.3, z: 2499.6, yaw: 1.245 }, { x: 5181.5, z: 2497, yaw: -.927, wall: 1 }, { x: 5792, z: 2749.5, yaw: 2.785, wall: 1 }];
const SITES = [
  { k: 'square', x: FOUNTAIN.x, z: FOUNTAIN.z, r: 17, yaw: FOUNTAIN.yaw }, { ...HORSES, k: 'horses', r: 16 }, { ...HORSES, k: 'herd', r: 16 }, { ...HORSES, k: 'paving', r: 24 }, ...COURTS, { k: 'gateball', x: 5460.9, z: 2236.6, yaw: -.32, r: 32 }, { ...SKATE, k: 'skate', r: 36 }, { k: 'stage', x: 5565.8, z: 2532.5, yaw: -.333, r: 16 }, { k: 'seats', x: 5565.8, z: 2532.5, yaw: -.333, r: 28 }, { ...TENT, k: 'tent', r: 20 }, { ...JOKGU, k: 'jokgu', r: 18 }, { k: 'shade', x: 5560, z: 2429, yaw: -.35, r: 65 }, { ...FOUNTAIN, k: 'fountain', r: 12 }, ...SIGNS.map((q, i) => ({ ...q, k: 'letters' + i, r: 9 })),
  { k: 'pond', ...POND, r: 27 }, ...[-1, 1].map((e, i) => ({ k: 'walk' + i, x: POND.x + cos(POND.yaw) * 13.4 * e + sin(POND.yaw) * 6.1, z: POND.z - sin(POND.yaw) * 13.4 * e + cos(POND.yaw) * 6.1, yaw: POND.yaw, half: 13.4, r: 18, i })), { k: 'lone', x: LONE[0], z: LONE[1], r: 8, yaw: 0 }, { k: 'giant', x: GIANT.x, z: GIANT.z, r: 10, yaw: GIANT.yaw }, { k: 'ginkgo', x: 5500, z: 2675, r: 24, yaw: -.34 }, { k: 'yard', x: 5020, z: 2536, r: 40, yaw: 0 },
  { ...GALLERY, k: 'gallery', r: 20 }, ...TANKS.map(([x, z, t], i) => ({ k: 'tank' + i, x, z, r: 18, yaw: i < 2 ? .4 : -.2, t })),
  ...POSTS.map(([x, z, yaw], i) => ({ k: 'quiz' + i, x, z, r: -110, yaw, i })),
];
export const sites = (d, x, z, R) => SITES.filter(s => (x - s.x) ** 2 + (z - s.z) ** 2 < (R + s.r) ** 2);

const quad = (S, a, b, c, d, o, col) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], k = (u[1] * v[2] - u[2] * v[1]) * o[0] + (u[2] * v[0] - u[0] * v[2]) * o[1] + (u[0] * v[1] - u[1] * v[0]) * o[2]; return k < 0 ? S.quad(a, d, c, b, col) : S.quad(a, b, c, d, col); };
/** smooth round body through [x, y, z, half width, half height]; it runs roughly along its points. n sides, closed at both ends */
export function tube(S, Q, n, col, top = col) {
  const R = Q.map((q, i) => { const a = Q[max(0, i - 1)], b = Q[min(Q.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1, e = d.map(v => v / l), h = abs(e[1]) > .92 ? [0, 0, 1] : [0, 1, 0], s = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]], m = hypot(...s), u = s.map(v => v / m), v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]]; return Array.from({ length: n }, (_, j) => { const t = j / n * 2 * PI, k = [0, 1, 2].map(i => u[i] * cos(t) * q[3] + v[i] * sin(t) * q[4]), g = hypot(...k) || 1; return [[q[0] + k[0], q[1] + k[1], q[2] + k[2]], k.map(w => w / g)]; }); });
  for (let r = 0; r + 1 < R.length; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = R[r][i], b = R[r][j], c = R[r + 1][j], d = R[r + 1][i], f = (a[1][1] + b[1][1]) > .9 ? top : col; S.quad(a[0], b[0], c[0], d[0], f, [a[1], b[1], c[1], d[1]]); }
  const A = R[0], B = R[R.length - 1]; for (let i = 1; i + 1 < n; i++) { S.tri(A[0][0], A[i + 1][0], A[i][0], col); S.tri(B[0][0], B[i][0], B[i + 1][0], col); } return S;
}
const low = (env, x, z, r) => min(env.H(x, z), env.H(x + r, z), env.H(x - r, z), env.H(x, z + r), env.H(x, z - r)), high = (env, x, z, r) => max(env.H(x, z), env.H(x + r, z), env.H(x - r, z), env.H(x, z + r), env.H(x, z - r));
const world = (s, u, v) => [s.x + cos(s.yaw) * u + sin(s.yaw) * v, s.z - sin(s.yaw) * u + cos(s.yaw) * v];
// flat piece following the ground: corners in the metres of the site
function lay(S, env, s, L, h, col) { const P = L.map(([u, v]) => { const [x, z] = world(s, u, v); return [x, env.H(x, z) + h, z]; }); S.at(0, 0, 0); quad(S, P[0], P[1], P[2], P[3], [0, 1, 0], col); }

// the edge of a laid floor, down into the ground: half sizes a (across) and b (along)
function skirt(S, env, s, a, b, h) { S.at(0, 0, 0); for (const [p, q] of [[[-a, -b], [a, -b]], [[a, -b], [a, b]], [[a, b], [-a, b]], [[-a, b], [-a, -b]]]) { const n = Math.ceil(hypot(q[0] - p[0], q[1] - p[1]) / 2.2), P = i => { const [x, z] = world(s, p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n), y = env.H(x, z); return [[x, y + h, z], [x, y - .3, z]]; }, m = world(s, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); for (let i = 0; i < n; i++) { const A = P(i), B = P(i + 1); quad(S, A[0], B[0], B[1], A[1], [m[0] - s.x, 0, m[1] - s.z], tint(DARK, 1.2)); } } }

// a racehorse at full gallop with its jockey, bronze, 1.65 m at the withers. g: moment of the stride 0 or 1
function racer(S, x, y, z, yaw, g, lift) {
  S.at(x, y + lift, z, yaw); const B = tint(BRONZE, .92 + g * .12), H = tint(BRONZE, 1.45), D = tint(BRONZE, .72);
  tube(S, [[0, 1.42, -1.02, .10, .16], [0, 1.40, -.92, .27, .33], [0, 1.34, -.55, .32, .36], [0, 1.27, -.05, .32, .35], [0, 1.27, .40, .31, .41], [0, 1.36, .72, .23, .37], [0, 1.44, .88, .11, .2]], 7, B, H);
  tube(S, [[0, 1.42, .66, .16, .32], [0, 1.68, 1.02, .115, .225], [0, 1.90, 1.36, .09, .16], [0, 1.98, 1.55, .08, .12]], 6, B, H);
  tube(S, [[0, 2.03, 1.46, .07, .11], [0, 1.99, 1.62, .10, .145], [0, 1.88, 1.84, .075, .105], [0, 1.77, 2.04, .055, .075], [0, 1.73, 2.12, .045, .05]], 6, B, H);
  for (const s of [-1, 1]) { S.bar([s * .06, 2.1, 1.47], [s * .075, 2.24, 1.42], .035, .004, 3, B); }
  // mane and tail streaming back
  for (let i = 0; i < 5; i++) { const t = i / 5, a = [0, 1.74 + t * .36, .82 + t * .58]; for (const o of [1, -1]) quad(S, a, [0, a[1] + .07, a[2] + .13], [.02 * o, a[1] + .16, a[2] - .10], [.02 * o, a[1] + .07, a[2] - .22], [o, 0, 0], D); }
  tube(S, [[0, 1.58, -1.0, .05, .06], [0, 1.66, -1.3, .08, .10], [0, 1.55, -1.68, .07, .10], [0, 1.36, -1.95, .015, .02]], 5, D);
  // legs [hip y, z] knee, fetlock, hoof: stretched out or gathered under the belly
  const LEG = g ? [[[1.2, .56], [.98, 1.02], [.92, 1.50], [.80, 1.66]], [[1.2, .52], [.90, .86], [.62, 1.20], [.48, 1.34]], [[1.25, -.8], [.88, -1.12], [.60, -1.56], [.44, -1.68]], [[1.25, -.76], [.84, -.98], [.44, -1.24], [.26, -1.30]]] : [[[1.2, .56], [.86, .72], [.62, .42], [.52, .28]], [[1.2, .52], [.82, .62], [.36, .60], [.18, .66]], [[1.25, -.8], [.86, -.62], [.62, -.22], [.46, -.12]], [[1.25, -.76], [.86, -.80], [.48, -.52], [.30, -.44]]];
  LEG.forEach((L, i) => { const s = i % 2 ? 1 : -1, x = s * .16, r = i < 2 ? [.115, .06, .04, .045] : [.165, .07, .042, .045]; for (let j = 0; j < 3; j++) S.bar([x, ...L[j]], [x, ...L[j + 1]], r[j], r[j + 1], j ? 4 : 5, B); const h = L[3], q = L[2], d = hypot(h[0] - q[0], h[1] - q[1]) || 1; S.bar([x, ...h], [x, h[0] + (h[0] - q[0]) / d * .1, h[1] + (h[1] - q[1]) / d * .1], .048, .065, 4, D, 1); });
  // jockey: up out of the saddle, back flat, hands forward on the neck
  const J = tint(BRONZE, 1.12); S.box(0, 1.60, .02, .40, .07, .62, D);
  tube(S, [[0, 2.02, -.42, .14, .13], [0, 2.12, -.18, .165, .145], [0, 2.17, .16, .19, .14], [0, 2.17, .36, .10, .10]], 6, J, H);
  S.rock(0, 2.12, .50, .115, .135, .15, H, { rough: 0, sunk: .15, sides: 6, rows: 2, smooth: true }); S.box(0, 2.20, .64, .14, .025, .10, D);
  for (const s of [-1, 1]) { S.bar([s * .19, 2.13, .26], [s * .21, 1.93, .56], .055, .045, 5, J); S.bar([s * .21, 1.93, .56], [s * .06, 1.88, .88], .045, .035, 5, J, 1); S.bar([s * .11, 2.0, -.40], [s * .30, 1.76, .10], .10, .07, 6, J); S.bar([s * .30, 1.76, .10], [s * .30, 1.38, -.20], .06, .045, 5, J); S.box(s * .30, 1.27, -.12, .09, .09, .27, D); }
}
// one stroke of a letter: an upright board from a to b (x, y), w wide, d deep
function stroke(S, a, b, w, d, col) { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2], L = [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]]; quad(S, ...L.map(p => [...p, d]), [0, 0, 1], col); quad(S, ...L.map(p => [...p, 0]), [0, 0, -1], tint(col, .9)); for (let i = 0; i < 4; i++) { const p = L[i], q = L[(i + 1) % 4], o = [(p[0] + q[0] - a[0] - b[0]), (p[1] + q[1] - a[1] - b[1]), 0]; quad(S, [...p, 0], [...q, 0], [...q, d], [...p, d], o, tint(col, .86)); } }
const ring = (S, c, r, n, w, d, col) => { for (let i = 0; i < n; i++) { const P = (j, q, z) => [c[0] + cos(j / n * 2 * PI) * q, c[1] + sin(j / n * 2 * PI) * q, z], a = r - w / 2, b = r + w / 2, m = P(i + .5, 1, 0), o = [m[0] - c[0], m[1] - c[1], 0]; for (const [z, f, k] of [[d, 1, 1], [0, -1, .9]]) quad(S, P(i, a, z), P(i, b, z), P(i + 1, b, z), P(i + 1, a, z), [0, 0, f], tint(col, k)); quad(S, P(i, b, 0), P(i, b, d), P(i + 1, b, d), P(i + 1, b, 0), o, tint(col, .86)); quad(S, P(i, a, 0), P(i, a, d), P(i + 1, a, d), P(i + 1, a, 0), o.map(v => -v), tint(col, .8)); } };

// metasequoia: straight trunk, fine twigs in a narrow cone; bare in winter, rust in late autumn, green in summer
function sequoia(S, x, y, z, h, seed, leaf) {
  const c = tint([.35, .29, .24], .9 + hash(seed, 1) * .25); S.at(x, y, z, seed); S.bar([0, -.3, 0], [0, .9, 0], .37, .24, 6, c); S.bar([0, .9, 0], [0, h, 0], .24, .02, 6, c);
  if (leaf) { // a narrow dark core, and sprays of needles that reach out of it and hang a little
    for (let i = 0; i < 2; i++) S.bar([0, h * (.2 + i * .36), 0], [0, h * (.66 + i * .34), 0], .8 - i * .25, .06, 5, tint(leaf, .8 + i * .1));
    for (let i = 0; i < 60; i++) { const t = i / 60, a = i * 2.4 + seed, y0 = h * (.15 + t * .84), l = (2.5 * (1 - t) ** .8 + .35) * (.75 + hash(seed, i, 6) * .45), w = l * .17 + .1, u = [sin(a), cos(a)], d = (hash(seed, i, 8) - .3) * .5, A = [0, y0 + .25, 0], B = [u[0] * l - u[1] * w, y0 + d, u[1] * l + u[0] * w], C = [u[0] * l + u[1] * w, y0 + d - .35, u[1] * l - u[0] * w], k = tint(leaf, .85 + hash(seed, i, 4) * .55), o = [u[0] * .5, .86, u[1] * .5], n = [o, o, o]; S.tri(A, B, C, k, n); S.tri(A, C, B, k, n); }
    return; }
  for (let i = 0; i < 28; i++) { const t = i / 28, a = i * 2.4 + seed, y0 = h * (.16 + t * .81), l = (1.9 * (1 - t) + .3) * (.8 + hash(seed, i, 6) * .4), u = [sin(a), cos(a)], w = .016; const p = [u[0] * l, y0 + l * .8, u[1] * l], q = [-u[1] * w, 0, u[0] * w]; const A = [-q[0], y0 - w * 2, -q[2]], B = [q[0], y0 + w * 2, q[2]], k = tint(c, .8 + t * .2); S.tri(A, B, p, k); S.tri(B, A, p, k); }
}
const season = env => env.bare ? 'bare' : (m => m === 11 || m === 10 ? 'fall' : 'green')(new Date(Date.now() + 324e5).getUTCMonth() + 1);

// racehorses at a gallop on their bed: [along, across, moment of the stride]
function* herd(s, env, { far, solid }, L) { for (const [u, v, g] of L) { const [x, z] = world(s, u, v), y = env.H(x, z); racer(far, x, y + .06, z, s.yaw + PI / 2 + v * .02, g, .02); far.at(x, y, z, s.yaw + PI / 2); far.bar([0, -.1, g ? -.1 : .1], [0, .8, g ? -.1 : .1], .05, .05, 5, tint(BRONZE, .8)); for (const e of [-.7, .7]) solid(...world(s, u + e, v), .6, y + 2.3); yield; } }

const make = {
  tent,
  * jokgu(s, env, { far, near, solid }) {
    const J = JOKGU, floor = (S, u0, u1, v0, v1, h, col) => lay(S, env, s, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], h, col), l = J.long / 2, w = J.wide / 2;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) floor(far, -J.a + i * J.a / 6, -J.a + (i + 1) * J.a / 6, -J.b + j * J.b / 4, -J.b + (j + 1) * J.b / 4, .1, tint([.16, .40, .33], .97 + hash(i >> 1, j >> 1, 31) * .06)); skirt(far, env, s, J.a, J.b, .1); yield;
    for (const m of [-J.step, 0, J.step]) {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) floor(far, m - w + i * w / 1.5, m - w + (i + 1) * w / 1.5, -l + j * l / 4, -l + (j + 1) * l / 4, .13, [.60, .27, .24]);
      const line = (u0, u1, v0, v1) => { const n = Math.ceil(max(u1 - u0, v1 - v0) / 1.7), a = u1 - u0 > v1 - v0; for (let i = 0; i < n; i++) floor(near, m + (a ? u0 + (u1 - u0) * i / n : u0), m + (a ? u0 + (u1 - u0) * (i + 1) / n : u1), a ? v0 : v0 + (v1 - v0) * i / n, a ? v1 : v0 + (v1 - v0) * (i + 1) / n, .15, [.88, .88, .86]); }; for (const e of [-1, 1]) { line(e * w - .03, e * w + .03, -l, l); line(-w, w, e * l - .03, e * l + .03); } line(-w, w, -.03, .03);
      const [x, z] = world(s, m, 0), y = env.H(x, z) + .1, W = w + .5; far.at(x, y, z, s.yaw); near.at(x, y, z, s.yaw); // the net, a metre high, over the middle
      for (const e of [-1, 1]) { far.bar([e * W, -.2, 0], [e * W, 1.1, 0], .04, .04, 6, STEEL, 1); solid(...world(s, m + e * W, 0), .12, y + 1.1); }
      far.box(0, .99, 0, W * 2, .06, .02, WHITE, { bottom: true }); for (let k = 0; k < 6; k++) near.box(0, .24 + k * .125, 0, W * 2, .008, .008, DARK, { bottom: true }); for (let k = 1; k < 36; k++) near.box(-W + k * W / 18, .24, 0, .008, .75, .008, DARK);
      for (let k = 0; k < 9; k++) solid(...world(s, m + (k - 4) * W / 4.5, 0), .3, y + 1); yield;
    }
  },
  * horses(s, env, out) { yield* herd(s, env, out, [[9.6, -1.1, 1], [7, 1.7, 0], [3.4, .2, 1]]); // a pack on a planted bed, two in front, the others behind them side by side (guide map of the park, parks.seoul.go.kr, 2026; mediahub.seoul.go.kr 2010950)
    const P = world(s, 11.8, -2.6), n = [cos(s.yaw), -sin(s.yaw)], py = env.H(...P); out.near.at(P[0], py, P[1], s.yaw + PI / 2); out.near.box(0, -.2, 0, 1.3, 1.02, .16, DARK); out.text('뚝섬경마장 1954~1989', P[0] + n[0] * .085, P[1] + n[1] * .085, ...n, .56, py + .5, .12, [.85, .84, .80]); out.solid(...P, .4, py + .9);
  },
  * herd(s, env, out) { yield* herd(s, env, out, [[1.6, -2.7, 0], [-.8, 2.5, 1], [-4.4, -1.3, 0], [-7.4, 1.1, 1]]); },
  * paving(s, env, { far }) { // round the bed a band of small setts, granite slabs on the south side, bare earth under the trees on the north side. Widths ESTIMATED
    const rows = (u0, u1, v0, v1, du, dv, h, col, k) => { const L = []; for (let u = u0, i = 0; u < u1 - .1; u += du, i++) for (let v = v0, j = 0; v < v1 - .1; v += dv, j++) L.push([[[u, v], [min(u1, u + du), v], [min(u1, u + du), min(v1, v + dv)], [u, min(v1, v + dv)]], h, tint(col, 1 - k / 2 + hash(i, j, v0) * k)]); return L; };
    const L = [...rows(-19, 14, 4.6, 6.2, 3.3, 1.6, .07, [.47, .45, .42], .1), ...rows(-19, 14, -6.2, -4.6, 3.3, 1.6, .07, [.47, .45, .42], .1), ...rows(-20.6, -19, -6.2, 6.2, 1.6, 3.1, .07, [.47, .45, .42], .1), ...rows(-20.6, 28, 6.2, 12.2, 2.7, 1.5, .06, [.63, .61, .58], .13), ...rows(-20.6, 28, -12, -6.2, 4.05, 2.9, .04, [.55, .45, .34], .08), ...rows(14, 28, -6.2, 6.2, 3.5, 3.1, .06, [.60, .58, .55], .12)];
    let n = 0; for (const q of L) { lay(far, env, s, ...q); if (++n % 12 === 0) yield; }
  },
  * gateball(s, env, { far, near, solid }) { // two sand courts of 20 by 25 m with inner lines, three gates and the goal pole each (rules of play; that there are two is ESTIMATED)
    for (const e of [-1, 1]) { const o = e * 14.6, S = [.70, .61, .47]; for (let i = 0; i < 5; i++) { for (let j = 0; j < 4; j++) lay(far, env, s, [[o - 13.5 + i * 5.4, -11 + j * 5.5], [o - 8.1 + i * 5.4, -11 + j * 5.5], [o - 8.1 + i * 5.4, -5.5 + j * 5.5], [o - 13.5 + i * 5.4, -5.5 + j * 5.5]], .05, tint(S, .97 + hash(i, j, e + 3) * .06)); yield; }
      const bar = (u0, v0, u1, v1, w) => { const n = Math.ceil(hypot(u1 - u0, v1 - v0) / 5), d = hypot(u1 - u0, v1 - v0), a = -(v1 - v0) / d * w, b = (u1 - u0) / d * w; for (let i = 0; i < n; i++) { const p = [u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n], q = [u0 + (u1 - u0) * (i + 1) / n, v0 + (v1 - v0) * (i + 1) / n]; lay(near, env, s, [[p[0] - a, p[1] - b], [q[0] - a, q[1] - b], [q[0] + a, q[1] + b], [p[0] + a, p[1] + b]], .075, WHITE); } };
      for (const [a, b] of [[12.5, 10], [11.5, 9]]) { bar(o - a, -b, o + a, -b, .03); bar(o + a, -b, o + a, b, .03); bar(o + a, b, o - a, b, .03); bar(o - a, b, o - a, -b, .03); } yield;
      const pole = (u, v, h, col, r) => { const [x, z] = world(s, u, v), y = env.H(x, z); near.at(x, y, z); near.bar([0, 0, 0], [0, h, 0], r, r, 5, col); return [x, y, z]; }; const g = pole(o, 0, .25, [.8, .2, .15], .025); solid(g[0], g[2], .1, g[1] + .2);
      for (const [u, v] of [[7.5, 7], [6, -7], [-9.5, 0]]) { const a = pole(o + u, v - .11, .24, STEEL, .012), b = pole(o + u, v + .11, .24, STEEL, .012); near.at(0, 0, 0); near.bar([a[0], a[1] + .235, a[2]], [b[0], b[1] + .235, b[2]], .012, .012, 4, STEEL); } yield; }
  },
  * skate(s, env, out) { // a level green floor with the two white lines of an oval track; wooden ramps on the western half; the trees are SKATE.trees
    // (photograph from the air in the guide map of the park, 2026). Places read from that picture, heights of the ramps ESTIMATED
    const { far, near, solid } = out, a = 31.1, b = 18.9, G = [.30, .47, .40], T = [.52, .36, .27], E = [.72, .71, .69];
    for (let i = 0; i < 14; i++) { for (let j = 0; j < 8; j++) lay(far, env, s, [[-a + i * a / 7, -b + j * b / 4], [-a + (i + 1) * a / 7, -b + j * b / 4], [-a + (i + 1) * a / 7, -b + (j + 1) * b / 4], [-a + i * a / 7, -b + (j + 1) * b / 4]], .1, tint(G, .97 + hash(i, j, 6) * .06)); yield; } skirt(far, env, s, a, b, .1);
    for (const [k, r] of [[13.5, 15], [13.5, 12.2]]) { const n = 32, q = (i, w) => { const t = i / n * 2 * PI, c = cos(t), e = c > 0 ? 1 : -1; return [2 + e * k + c * (r + w), sin(t) * (r + w) * .98 - .8]; }; for (let i = 0; i < n; i++) lay(near, env, s, [q(i, -.05), q(i + 1, -.05), q(i + 1, .05), q(i, .05)], .125, WHITE); yield; }
    // ramps: [middle, half size, height, side of the high edge]; the box in the middle slopes to both sides
    for (const [u, v, w, d, h, e] of [[2.7, 0, 1.9, 6.4, 1.3, 1], [-20.4, 0, 2.6, 6.2, 1.3, -1], [-15.9, 4.7, 1.9, 1.5, 1.3, -1], [-8.8, -.7, 1.9, 1.7, .6, 0]]) {
      const [x, z] = world(s, u, v), y = env.H(x, z) + .1, K = e ? [[-w * e, 0], [0, h * .42], [w * .5 * e, h], [w * e, h], [w * e, 0]] : [[-w, 0], [-w * .4, h], [w * .4, h], [w, 0]]; far.at(x, y, z, s.yaw);
      for (let i = 0; i + 1 < K.length; i++) { const A = K[i], B = K[i + 1], wall = A[0] === B[0]; quad(far, [...A, -d], [...B, -d], [...B, d], [...A, d], wall ? [e, 0, 0] : [0, 1, 0], wall ? tint(E, .8) : i === 2 && e ? E : tint(T, .94 + i * .05)); }
      for (const k of [-1, 1]) for (let i = 1; i + 1 < K.length; i++) { const p = [...K[0], k * d], q = [...K[i], k * d], t = [...K[i + 1], k * d]; far.tri(p, q, t, tint(E, .75)).tri(p, t, q, tint(E, .75)); }
      for (let p = -d + .8; p < d; p += 1.6) solid(...world({ x, z, yaw: s.yaw }, e * w * .5, p), 1, y + h); yield;
    }
    const at = (u, v) => { const [x, z] = world(s, u, v), y = env.H(x, z) + .1; near.at(x, y, z, s.yaw); }; at(-9, -5.2); near.bar([-1.4, .4, 0], [1.4, .4, 0], .03, .03, 6, STEEL); for (const u of [-1.2, 1.2]) near.bar([u, 0, 0], [u, .4, 0], .03, .03, 5, STEEL); at(-9, -7.9); near.box(0, 0, 0, 2.5, .4, 1, T); 
    for (const p of SKATE.trees) { const [x, z] = world(s, ...p); solid(x, z, .25, env.H(x, z) + 5); }
  },
  * stage(s, env, out) { // open air stage 야외무대 with the pavilion 숨쉬는 그물 (architect 조남호, 2023): boxes woven of light timber round the old stage, deep beams
    // over them; a paved court before it and low concrete seats, some with a wooden top, on the grass (photographs mediahub.seoul.go.kr 2007590, 2007901 and the guide map).
    // The path round stage and court is the map's. It looks west (+u is its back). Heights, the width of 19 m (the old stage in the middle, 11 by 5 m, is the map's; the rest from the pictures) and every seat ESTIMATED
    const { far, near, solid } = out, T = [.74, .65, .51], D = [.60, .52, .40], y = max(...[[0, 0], [7.4, 0], [0, 9], [0, -9], [7.4, 9], [7.4, -9]].map(p => env.H(...world(s, ...p)))) + .1, top = 3.5;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) lay(far, env, s, [[-8.6 + i * 1.5, -7.6 + j * 1.9], [-7.1 + i * 1.5, -7.6 + j * 1.9], [-7.1 + i * 1.5, -5.7 + j * 1.9], [-8.6 + i * 1.5, -5.7 + j * 1.9]], .1, tint([.64, .63, .61], .95 + hash(i, j, 12) * .08)); yield;
    far.at(s.x, y, s.z, s.yaw); far.box(3.9, -1.2, 0, 7.2, 1.5, 19.2, T, { top: tint(T, 1.03) }); far.box(4, top, 0, 6.8, .16, 14.2, D, { bottom: true });
    far.box(6.2, .3, 0, .2, 2.1, 9.6, T); for (const e of [-1, 1]) { far.box(2, .3, e * 6.4, 2.8, 3.2, 1.2, T); for (const u of [.9, 1.8, 2.7]) near.box(u, .3, e * 5.79, .03, 3.2, .03, D); } for (let k = 1; k < 5; k++) near.box(6.09, .3 + k * .42, 0, .02, .025, 9.6, D); yield;
    // lattice from a to b, h0 to h1: uprights deep like the boxes, thin shelves between them
    const net = (a, b, h0, h1) => { const l = hypot(b[0] - a[0], b[1] - a[1]), du = (b[0] - a[0]) / l, dv = (b[1] - a[1]) / l, n = Math.round(l / .36), m = Math.round((h1 - h0) / .36), across = abs(dv) > .5; for (let i = 0; i <= n; i++) far.box(a[0] + du * l * i / n, h0, a[1] + dv * l * i / n, across ? .22 : .06, h1 - h0, across ? .06 : .22, T); for (let i = 0; i <= m; i++) far.box((a[0] + b[0]) / 2, h0 + (h1 - h0) * i / m - .03, (a[1] + b[1]) / 2, across ? .2 : l, .06, across ? l : .2, D, { bottom: true }); };
    for (const e of [-1, 1]) { net([.8, e * 7.1], [.8, e * 9.4], .3, top); yield; net([1.1, e * 9.4], [7.2, e * 9.4], .3, top); yield; } net([6.2, -4.7], [6.2, 4.7], 2.75, top); yield;
    for (let i = 0; i < 24; i++) { far.box(3.7, top + .16, -10.2 + i * 20.4 / 23, 8.4, .42, .13, i & 1 ? T : tint(T, .96), { bottom: true }); if (i % 10 === 9) yield; }
    const block = (u, v, r = .5) => solid(...world(s, u, v), r, y + 3); for (let v = -4.6; v <= 4.7; v += .9) block(6.2, v); for (const e of [-1, 1]) { for (let u = .9; u < 7.4; u += .7) block(u, e * 9.2, .35); for (const v of [7.2, 7.8, 8.4, 9]) block(.8, e * v, .35); for (const u of [1.5, 2.7]) block(u, e * 6.4, .7); }
  },
  * seats(s, env, { far, solid }) { // rows on the slope before the court, broken and shifted against each other
    for (let r = 0; r < 6; r++) { for (let i = 0; i < 11; i++) { if (hash(r, i, 21) < .2) continue; const v = (i - 5) * 2.55 + (r & 1 ? 1.1 : 0) + hash(r, i, 22) * .5, u = -11.6 - r * 2.5 - hash(r, i, 23) * .7, [x, z] = world(s, u, v); if (abs(v + 10.3 - (u + 9) * .97) < 3.6 || abs(v - 10.3 + (u + 9) * .64) < 3.2 || !env.free(x, z, .9)) continue; // the two paths of the map
      const y = env.H(x, z), w = hash(r, i, 24) < .35; far.at(x, y, z, s.yaw); far.box(0, -.3, 0, .55, .72, 2.1, [.66, .65, .62]); if (w) far.box(0, .42, 0, .57, .05, 2.12, [.40, .30, .24]); for (const k of [-.6, .6]) solid(...world(s, u, v + k), .35, y + .45); } yield; }
  },
  * shade(s, env, out) { // the walk from the entrance to the family lawn: trodden earth on both sides of the path (photographs mediahub.seoul.go.kr 2016123), under old zelkovas
    // that stand among the streamer's trees. Widths and single places ESTIMATED
    for (const e of [-1, 1]) { const w = i => e * (7.4 + hash(i, e + 2) * 3); for (let i = 0; i < 18; i++) { const u = -68 + i * 7.5; for (const [a, b, c, d] of [[1.2, 4.4, 1.2, 4.4], [4.4, 0, 4.4, 0]]) lay(out.far, env, s, [[u, e * a], [u + 7.5, e * c], [u + 7.5, d ? e * d : w(i + 1)], [u, b ? e * b : w(i)]], .045, tint([.55, .44, .33], .94 + hash(i, a, e + 5) * .1)); if (i % 4 === 3) yield; } }
    for (let i = 0; i < 12; i++) { const u = -62 + i * 11 + hash(i, 3) * 4, v = (i & 1 ? 5.4 : -5.4) + (hash(i, 4) - .5) * 1.4, [x, z] = world(s, u, v); if (env.free(x, z, .7)) { const y = env.H(x, z); out.crown('zelk', x, y - .1, z, 9.5 + hash(i, 5) * 2.5, 1.1, i * 1.7); out.solid(x, z, .3, y + 6); } yield; }
  },
  * square(s, env, { far }) { // paving of the entrance square, laid on the ground in large light and dark fields
    const w = 25.3 / 12, d = 2.3; for (let i = 0; i < 12; i++) { for (let j = 0; j < 10; j++) { const u = (i - 6) * w, v = (j - 5) * d; lay(far, env, s, [[u, v], [u + w, v], [u + w, v + d], [u, v + d]], .12, tint(mix([.60, .57, .52], [.52, .51, .49], i % 4 === 1 || j % 4 === 1 ? .9 : 0), .97 + hash(i, j, 8) * .05)); } yield; }
    skirt(far, env, s, 6 * w, 5 * d, .12);
    for (const u of [3.3, -9.1]) for (const [v0, n] of [[11.5, 4], [-18.7, 3]]) for (let j = 0; j < n; j++) { const v = v0 + j * 2.4; lay(far, env, s, [[u, v], [u + 2.6, v], [u + 2.6, v + 2.4], [u, v + 2.4]], .12, tint([.60, .57, .52], .97 + hash(j, 9) * .05)); } // to the paths north and south of it
  },
  * fountain(s, env, out) { // dark and light granite in squares, a grate over every nozzle, long stone seats round it
    const { far, near } = out, a = s.half, n = 6, c = a * 2 / n; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { const u = -a + i * c, v = -a + j * c; lay(far, env, s, [[u, v], [u + c, v], [u + c, v + c], [u, v + c]], .15, tint(mix(GRANITE, [.60, .57, .53], (i + j) & 1 ? .8 : .1), .9 + hash(i, j, 3) * .12)); } yield; }
    for (const [u, v, w, d] of [[0, -a - .3, a + .6, .3], [0, a + .3, a + .6, .3], [-a - .3, 0, .3, a], [a + .3, 0, .3, a]]) for (let k = -2; k < 2; k++) { const L = w > d ? [[u + w * k / 2, v - d], [u + w * (k + 1) / 2, v - d], [u + w * (k + 1) / 2, v + d], [u + w * k / 2, v + d]] : [[u - w, v + d * k / 2], [u + w, v + d * k / 2], [u + w, v + d * (k + 1) / 2], [u - w, v + d * (k + 1) / 2]]; lay(far, env, s, L, .165, DARK); }
    yield; for (const [u, v] of JETS) { const [x, z] = world(s, u, v), y = env.H(x, z); near.at(x, y, z); const O = r => Array.from({ length: 8 }, (_, i) => [sin(i * PI / 4) * r, cos(i * PI / 4) * r]); near.slab(O(.15), .1, .172, [.42, .43, .44], { top: [.62, .63, .64] }); near.slab(O(.045), .1, .18, [.1, .1, .1]); }
    yield; for (const [u, v, q] of [[-2, -a - 2, 0], [4, -a - 2, 0], [a + 2, 3.4, 1], [a + 2, -1.6, 1]]) { const [x, z] = world(s, u, v), y = low(env, x, z, 1); far.at(x, y, z, s.yaw + q * PI / 2); far.box(0, -.3, 0, 3.4, .68, .5, STONE); near.at(x, y, z, s.yaw + q * PI / 2); for (const d of [-.16, 0, .16]) near.box(0, .38, d, 3.3, .05, .13, WOOD); for (const d of [-1.2, -.4, .4, 1.2]) { const [e, f] = world({ x, z, yaw: s.yaw + q * PI / 2 }, d, 0); out.solid(e, f, .3, y + .44); } }
  },
  * letters(s, env, out) { // the white letters of the park's name, thick strokes: on the ground of the square, or on posts behind a low wall of rough stone
    const { far, near } = out, y = s.wall ? max(...[-7, -3.5, 0, 3.5, 7].map(u => env.H(...world(s, u, 1.1)))) - .12 : low(env, s.x, s.z, 5), D = .6, B = s.wall ? 1.35 : .1; for (const S of [far, near]) S.at(s.x, y, s.z, s.yaw); let o = -4.35; const st = (a, b, w = .44) => stroke(far, [o + a[0], B + a[1]], [o + b[0], B + b[1]], w, D, WHITE);
    st([.98, 2.85], [.3, .95], .52); st([.88, 2.3], [1.5, .95], .5); st([2.1, 3], [2.1, 0], .54); st([1.3, 1.72], [1.9, 1.72], .42); yield;
    o = -1.45; ring(far, [o + 1.4, B + 2.5], .42, 16, .38, D, WHITE); st([.05, 1.72], [2.75, 1.72], .42); st([1.4, 1.55], [1.4, 1.25], .42); st([.3, 1.14], [2.55, 1.14], .34); st([2.36, 1.1], [2.36, .72], .36); st([.3, .68], [2.54, .68], .32); st([.48, .7], [.48, .2], .36); st([.3, .18], [2.6, .18], .34); yield;
    o = 1.65; st([1.52, 2.86], [.2, 2.05], .46); st([1.28, 2.86], [2.6, 2.05], .46); st([.05, 1.72], [2.75, 1.72], .42); st([1.4, 1.55], [1.4, 1.2], .5); st([.2, 1.08], [2.6, 1.08], .36); st([.88, .95], [.88, .25], .42); st([1.92, .95], [1.92, .25], .42); st([.1, .2], [2.7, .2], .38);
    if (s.wall) { far.box(0, -1.6, .75, 15, 2.35, .5, tint(STONE, .62), { top: tint(STONE, .8) }); for (let r = -7; r < 4; r++) for (let i = 0; i < 26; i++) if (r >= 0 || env.H(...world(s, -7.1 + i * .59, 1.1)) - y < .2 + r * .18) near.box(-7.4 + i * .59 + (r & 1) * .25, .02 + r * .18 + hash(i, r) * .03, 1, .42 + hash(i, r + 5) * .16, .13 + hash(i, r + 7) * .05, .05 + hash(i, r + 9) * .06, tint(STONE, .6 + hash(i, r + 2) * .45));
      for (const x of [-3.6, -2.25, -.8, .7, 2.5, 3.6]) far.box(x, -.6, 0, .1, B + .7, .1, DARK); for (let i = 0; i < 20; i++) { const h = .95 + hash(i, 4) * .22; far.box(-7.1 + i * .75, -1.2, -.95 - hash(i, 3) * .12, .8, h + 1.2, 1.1, tint([.27, .33, .19], .7 + hash(i, 6) * .35), { taper: .86, top: tint([.30, .37, .21], .85 + hash(i, 8) * .4) }); } for (let i = -7; i <= 7; i++) { const [x, z] = world(s, i * 1.02, .7); out.solid(x, z, .5, y + .75); }
    } else far.box(0, -.7, 0, 9.2, .74, .9, tint(STONE, .8));
    for (let i = -4; i <= 4; i++) { const [x, z] = world(s, i * 1.05, .1); out.solid(x, z, .55, y + B + 3); }
  },
  * pond(s, env, out) { // a kerb of dark stone round the water, the row of metasequoias behind it, seats in front
    const { far, near } = out, L = POND.a, W = POND.b, seg = (u0, v0, u1, v1) => { const a = world(s, u0, v0), b = world(s, u1, v1), l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(l / 3.3)); for (let i = 0; i < n; i++) { const P = [i / n, (i + 1) / n].map(t => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x, env.H(x, z) + .16, z]; }), k = [-(b[1] - a[1]) / l * .2, (b[0] - a[0]) / l * .2], c = tint([.40, .41, .41], .94 + hash(i, u0, v0) * .14); far.at(0, 0, 0); quad(far, [P[0][0] - k[0], P[0][1], P[0][2] - k[1]], [P[1][0] - k[0], P[1][1], P[1][2] - k[1]], [P[1][0] + k[0], P[1][1], P[1][2] + k[1]], [P[0][0] + k[0], P[0][1], P[0][2] + k[1]], [0, 1, 0], c); for (const e of [-1, 1]) quad(far, [P[0][0] + e * k[0], P[0][1] - .5, P[0][2] + e * k[1]], [P[1][0] + e * k[0], P[1][1] - .5, P[1][2] + e * k[1]], [P[1][0] + e * k[0], P[1][1], P[1][2] + e * k[1]], [P[0][0] + e * k[0], P[0][1], P[0][2] + e * k[1]], [e * k[0], 0, e * k[1]], tint(c, .8)); } };
    seg(-L, -W, L, -W); seg(-L, W, L, W); seg(-L, -W, -L, W); seg(L, -W, L, W); yield;
    // stepping stones along the south edge; setts behind a low hoop fence along the north edge. Widths and spacing ESTIMATED from photographs
    const strip = (v0, v1, u0, u1, step, h, col, gap = 0) => { for (let u = u0, i = 0; u < u1 - .1; u += step, i++) lay(far, env, s, [[u + gap, v0], [min(u1, u + step), v0], [min(u1, u + step), v1], [u + gap, v1]], h, tint(col, .9 + hash(i, v0, 5) * .16)); };
    strip(W + .3, W + 1.15, -L, L, 1.32, .13, [.60, .57, .51], .1); yield; strip(-W - 4.3, -W - .6, -L - 1, L + 1, 2.2, .17, [.50, .49, .47]); yield;
    const v = -W - .4; for (let i = 0; i < 34; i++) { const u = -L + i * L * 2 / 34, w = L * 2 / 34, P = [0, .28, .72, 1].map(t => { const [x, z] = world(s, u + w * t, v); return [x, env.H(x, z), z]; }), c = [.66, .70, .73]; near.at(0, 0, 0); near.bar([P[0][0], P[0][1] - .1, P[0][2]], [P[0][0], P[0][1] + .46, P[0][2]], .026, .022, 4, c); for (const [p, q, y0, y1] of [[0, 1, .1, .4], [1, 2, .4, .4], [2, 3, .4, .1], [0, 3, .2, .2]]) near.bar([P[p][0], P[p][1] + y0, P[p][2]], [P[q][0], P[q][1] + y1, P[q][2]], .013, .013, 3, c); }
  },
  // a sitting giant of steel hoops: up the stairs behind his back into his chest, down the slide along his leg
  * giant(s, env, out) {
    const { far, near } = out, G = { ...GIANT, ...giantForm(env.H) }, y = G.y, C = [.30, .47, .55], C2 = [.72, .45, .20], NET = [.62, .56, .42]; for (const S of [far, near]) S.at(s.x, y, s.z, s.yaw);
    const hoop = (S, c, rx, rz, tilt, r, n, col, gap = () => false) => { const p = i => { const t = i / n * 2 * PI, u = cos(t) * rx, v = sin(t) * rz; return [c[0] + u, c[1] + v * sin(tilt), c[2] + v * cos(tilt)]; }; for (let i = 0; i < n; i++) if (!gap((i + .5) / n)) S.bar(p(i), p(i + 1), r, r, 4, col); };
    const TOR = [[1.0, 0, 1.75, 1.35], [1.9, -.12, 1.55, 1.2], [2.8, -.2, 1.6, 1.2], [3.7, -.26, 1.85, 1.25], [4.6, -.3, 2.05, 1.2], [5.35, -.3, 1.75, 1.0], [5.8, -.28, .75, .6]];
    TOR.forEach(([h, z, rx, rz], i) => hoop(far, [0, h, z], rx, rz, 0, .055, 12, i & 1 ? C : tint(C, 1.2), t => (i > 1 && i < 5 && t > .70 && t < .80) || (i === 3 && t > .18 && t < .32))); yield;
    for (let k = 0; k < 8; k++) { const t = (k + .5) / 8 * 2 * PI; if (abs(cos(t)) < .32) continue; for (let i = 0; i + 1 < TOR.length; i++) { const p = q => [cos(t) * q[2], q[0], q[1] + sin(t) * q[3]]; if (abs(cos(t)) < .32 && i > 1 && i < 4) continue; far.bar(p(TOR[i]), p(TOR[i + 1]), .045, .045, 3, C); } } yield;
    // head: hoops, eyes, a wide smile
    for (const [h, r] of [[6.1, .75], [6.6, 1.05], [7.15, 1.1], [7.7, .85], [8.0, .4]]) hoop(far, [0, h, -.1], r, r * 1.02, 0, .05, 10, C); for (let k = 0; k < 3; k++) { const t = k * PI / 3 + .5; let q = null; for (let j = 0; j <= 7; j++) { const a = -.9 * PI / 2 + j / 7 * 1.9 * PI / 2, p = [cos(t) * cos(a) * 1.1, 7.0 + sin(a) * 1.1, -.1 + sin(t) * cos(a) * 1.12]; const m = [-p[0], p[1], -.2 - p[2]]; if (q) { far.bar(q[0], p, .04, .04, 3, C); far.bar(q[1], m, .04, .04, 3, C); } q = [p, m]; } } yield;
    for (const e of [-1, 1]) { far.bar([e * .42, 7.25, .93], [e * .42, 7.25, 1.06], .2, .2, 10, WHITE, 1); far.bar([e * .40, 7.23, 1.06], [e * .40, 7.23, 1.09], .09, .09, 8, [.07, .07, .08], 1); } let q = null; for (let i = 0; i <= 8; i++) { const t = -1 + i / 4, p = [t * .55, 6.62 + t * t * .2, 1.0 - abs(t) * .18]; if (q) far.bar(q, p, .06, .06, 5, C2); q = p; }
    // arms: from the shoulders down to open hands on the ground
    for (const e of [-1, 1]) { const A = [[e * 1.8, 4.9, -.3], [e * 3.2, 3.3, .2], [e * 3.9, 1.5, 1.2], [e * 4.1, .35, 2.4]], r = [.55, .46, .38, .30]; for (let k = 0; k < 5; k++) { const t = k / 5 * 2 * PI; for (let i = 0; i < 3; i++) far.bar([A[i][0] + cos(t) * r[i], A[i][1] + sin(t) * r[i] * .5, A[i][2] + sin(t) * r[i]], [A[i + 1][0] + cos(t) * r[i + 1], A[i + 1][1] + sin(t) * r[i + 1] * .5, A[i + 1][2] + sin(t) * r[i + 1]], .04, .04, 3, C); } for (let i = 1; i < 3; i++) hoop(far, A[i], r[i], r[i] * 1.1, .5, .045, 8, tint(C, 1.2)); for (let f = 0; f < 4; f++) far.bar([e * 4.1 + (f - 1.5) * .17, .3, 2.45], [e * 4.1 + (f - 1.5) * .24, .08, 3.05], .06, .045, 4, C); } yield;
    // legs: the left one is a cage, the right one carries the slide
    for (const e of [-1, 1]) { const x = e * 1.05; for (let i = 0; i < 5; i++) { const z = 1.6 + i * 1.4, r = .75 - i * .05; if (e < 0) hoop(far, [x, .72, z], r, .68 - i * .04, PI / 2, .045, 8, C2); } for (let f = 0; f < 5; f++) far.bar([x + (f - 2) * .19, .15, 7.7 + (e > 0 ? 1.6 : 0)], [x + (f - 2) * .22, 1.25 - abs(f - 2) * .12, 7.8 + (e > 0 ? 1.6 : 0)], .09, .07, 5, C); if (e < 0) for (const t of [0, 1.05, 2.1, 3.14]) far.bar([x + cos(t) * .75, .72 + sin(t) * .68, 1.2], [x + cos(t) * .5, .72 + sin(t) * .48, 7.4], .04, .04, 4, C2); }
    // steel slide: a trough from the chest opening
    const P = G.slide, X = SLIDE_X; for (let i = 0; i + 1 < P.length; i++) { const [z0, h0] = P[i], [z1, h1] = P[i + 1], x0 = X(z0), x1 = X(z1), c = tint(STEEL, 1.12), w = .34; quad(far, [x0 - w, h0, z0], [x0 + w, h0, z0], [x1 + w, h1, z1], [x1 - w, h1, z1], [0, 1, 0], c); quad(far, [x0 - w, h0 - .04, z0], [x0 + w, h0 - .04, z0], [x1 + w, h1 - .04, z1], [x1 - w, h1 - .04, z1], [0, -1, 0], tint(STEEL, .7)); for (const e of [-1, 1]) { for (const o of [-1, 1]) quad(far, [x0 + e * w, h0, z0], [x1 + e * w, h1, z1], [x1 + e * (w + .07), h1 + .32, z1], [x0 + e * (w + .07), h0 + .32, z0], [o, 0, 0], o === e ? C2 : c); near.bar([x0 + e * (w + .07), h0 + .32, z0], [x1 + e * (w + .07), h1 + .32, z1], .03, .03, 5, C2); } if (i && i < 4) for (const e of [-1, 1]) far.bar([x0 + e * .3, h0 - .02, z0], [x0 + e * .34, h0 - 3.2, z0], .045, .045, 5, DARK); } yield;
    // deck in the chest and the stairs behind
    far.slab(Array.from({ length: 10 }, (_, i) => [cos(i / 5 * PI) * 1.5, -.2 + sin(i / 5 * PI) * 1.1]), G.deck - .12, G.deck, tint(WOOD, .8), { top: WOOD }); const [[z0, h0], [z1, h1]] = G.stairs, m = 15; for (let i = 0; i < m; i++) { const t = (i + 1) / m; near.box(0, h0 + (h1 - h0) * t - .05, z0 + (z1 - z0) * (i + .5) / m, .95, .05, .32, WOOD, { bottom: true }); }
    for (const e of [-1, 1]) { quad(far, [e * .5, h0 - .3, z0], [e * .5, h1 - .3, z1], [e * .5, h1 + .04, z1], [e * .5, h0 + .04, z0], [e, 0, 0], C); quad(far, [e * .5, h0 - .3, z0], [e * .5, h1 - .3, z1], [e * .5, h1 + .04, z1], [e * .5, h0 + .04, z0], [-e, 0, 0], tint(C, .8)); far.bar([e * .5, h0 + .9, z0], [e * .5, h1 + .9, z1], .025, .025, 5, STEEL); for (const t of [0, .33, .67, 1]) near.bar([e * .5, h0 + (h1 - h0) * t, z0 + (z1 - z0) * t], [e * .5, h0 + (h1 - h0) * t + .9, z0 + (z1 - z0) * t], .02, .02, 4, STEEL); far.bar([e * .5, -.8, z1 + .1], [e * .5, h1, z1 + .1], .05, .05, 5, DARK); }
    // rope net over his belly, rubber floor round him
    for (let i = 0; i < 7; i++) { const t = .06 + i / 6 * .38, a = t * 2 * PI, f = q => [cos(a) * (q[2] - .02), q[0], q[1] + sin(a) * (q[3] - .02)]; near.bar(f(TOR[0]), f(TOR[1]), .015, .015, 3, NET); near.bar(f(TOR[1]), f(TOR[2]), .015, .015, 3, NET); } for (const [h, z, rx, rz] of [[1.3, -.03, 1.68, 1.28], [1.6, -.08, 1.6, 1.23], [2.2, -.15, 1.55, 1.18], [2.5, -.18, 1.55, 1.18]]) hoop(near, [0, h, z], rx, rz, 0, .015, 12, NET, t => t > .46);
    yield; const W = [[-5.4, -7.4], [5.4, -7.4], [5.4, 10.4], [-5.4, 10.4]], nx = 4, nz = 6; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const u0 = -5.4 + i * 2.7, v0 = -7.4 + j * 17.8 / nz, u1 = u0 + 2.7, v1 = v0 + 17.8 / nz; lay(far, env, s, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], .04, tint((i + j) % 3 ? [.50, .30, .22] : [.56, .42, .28], .92 + hash(i, j) * .12)); }
    for (const [u, v, r] of [[-1.6, 0, .3], [1.6, 0, .3], [0, -1, .3], [-1.5, 1, .3], [1.6, 1, .3], [-4.1, 2.5, .4], [4.1, 2.5, .4], [-1.05, 2, .6], [-1.05, 3.6, .6], [-1.05, 5.2, .55], [-1.05, 6.8, .55], [1.0, 2.8, .4], [1.0, 4, .4], [1.0, 5.2, .4], [1.0, 6.4, .4], [1.0, 7.6, .4], [0, -5.4, .4], [0, -4.4, .4], [0, -3.4, .4], [0, -2.4, .4]]) out.solid(...world(s, u, v), r, y + 1.2);
  },
  * walk(s, env, out) { // the metasequoia walk south of the mirror pond: rows of tall trunks close together, bare earth and seats between them
    const { far, near } = out, leaf = { bare: null, fall: [.58, .33, .18], green: [.27, .42, .21] }[season(env)], half = s.half; let n = 0;
    for (let i = 0; i < 6; i++) { const u = -half + i * half / 3; lay(far, env, s, [[u, 3.4 + hash(s.i, i, 1) * .3], [u + half / 3, 3.4 + hash(s.i, i + 1, 1) * .3], [u + half / 3, 6.7 + hash(s.i, i + 1, 2) * .3], [u, 6.7 + hash(s.i, i, 2) * .3]], .05, tint([.55, .44, .33], .95 + hash(i, s.i, 7) * .08)); } yield;
    for (let i = 0; i < 7; i++) for (const [v, d] of [[0, 0], [2.7, 1.9], [8.2, .7]]) { const u = -half + 1 + i * 3.8 + d, [x, z] = world(s, u + (hash(i, v, s.i) - .5) * .5, v + (hash(i, v, s.i + 9) - .5) * .4), y = env.H(x, z); if (!env.free(x, z, .4)) continue; sequoia(far, x, y, z, 18 + hash(i, v, 2) * 4, i * 3 + v + s.i * 31 + n++, leaf); out.solid(x, z, .36, y + 7); if (i % 2) yield; }
    for (const u of [-9, 0, 9]) { const [x, z] = world(s, u, 3.1), b = low(env, x, z, .8); near.at(x, b, z, s.yaw); for (const d of [-.6, .6]) near.box(d, -.1, 0, .09, .5, .4, DARK); for (const d of [-.16, 0, .16]) near.box(0, .4, d, 1.7, .045, .14, WOOD); for (const d of [-.55, 0, .55]) out.solid(...world({ x, z, yaw: s.yaw }, d, 0), .25, b + .46); }
  },
  * lone(s, env, out) { // the old ginkgo alone on the family lawn, as wide as its crown is high. One of the streamer's trees: seasons, wind and far form, and no draw of its own
    const y = low(env, s.x, s.z, .5); out.crown('gink', s.x, y - .1, s.z, 14, 1.75, .6); out.solid(s.x, s.z, .45, y + 8);
  },
  * ginkgo(s, env, out) { // saplings of a nursery, never thinned: thin straight stems close together, a way through the middle, leaves all over the ground
    const { far } = out, when = season(env), bare = when === 'bare', m = new Date(Date.now() + 324e5).getUTCMonth() + 1, fallen = m > 10 || m < 3; let n = 0;
    if (fallen) for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const u = -22 + i * 6.3, v = -10 + j * 5; lay(far, env, s, [[u, v - (j ? 0 : hash(i, 2) * 2)], [u + 6.3, v - (j ? 0 : hash(i + 1, 2) * 2)], [u + 6.3, v + 5 + (j < 3 ? 0 : hash(i + 1, 3) * 2)], [u, v + 5 + (j < 3 ? 0 : hash(i, 3) * 2)]], .03, tint(m === 11 ? [.72, .57, .20] : [.55, .44, .28], .96 + hash(i, j, 6) * .08)); }
    for (let i = 0; i < 22 && n < 78; i++) { for (const v of [-9.4, -7.6, -5.8, -4, -2.4, 2.4, 4, 5.8, 7.6, 9.4]) { if (hash(i, v * 10, 9) < .5) continue; const [x, z] = world(s, -21 + i * 2 + (hash(i, v * 10, 1) - .5) * .8, v + (hash(i, v * 10, 2) - .5) * .7); if (!env.free(x, z, .3)) continue; n++; const y = env.H(x, z), h = 9 + hash(i, v * 10, 3) * 3.5, c = tint([.40, .34, .28], .8 + hash(i, v * 10, 4) * .35), k = (hash(i, v * 10, 5) - .5) * .7; far.at(x, y, z, i + v); far.bar([0, -.2, 0], [k, h, 0], .085 + hash(i, v * 10, 6) * .04, .02, 4, c); out.solid(x, z, .12, y + 5);
      for (let b = 0; b < 3; b++) { const t = .5 + b * .16, a = b * 2.1 + i, l = 1.5 - b * .35; far.bar([k * t, h * t, 0], [k * t + sin(a) * l * .5, h * t + l, cos(a) * l * .5], .022, .005, 3, c); }
      if (bare) for (let b = 0; b < 9; b++) { const t = .36 + b * .068, a = b * 2.4 + i * 1.3, l = (1.35 - t * .85) * (.7 + hash(i, b, v * 10) * .6), P = [k * t + sin(a) * l * .62, h * t + l * .9, cos(a) * l * .62], q = tint(c, .85 + t * .25), n = [-cos(a) * .022, sin(a) * .022]; far.tri([k * t - n[0], h * t - .03, -n[1]], [k * t + n[0], h * t + .03, n[1]], P, q); far.tri([k * t + n[0], h * t + .03, n[1]], [k * t - n[0], h * t - .03, -n[1]], P, q); } // short upright twigs
      if (when !== 'bare') far.rock(k * .7, h * .62, 0, 1.05, h * .34, 1.05, tint(when === 'fall' ? [.80, .64, .16] : [.33, .47, .20], .85 + hash(i, v * 10, 7) * .3), { seed: i * 13 + v, sides: 5, rows: 1, sunk: .2, rough: .3 }); } yield; }
  },
  * gallery(s, env, out) { // walls of the old water works round a garden: beams overhead, creepers down the concrete, clipped pines and a paved way through
    const { far, near } = out, { a, b } = GALLERY, T = 2.7, y = low(env, s.x, s.z, 9), C = [.50, .48, .44], bare = season(env) === 'bare', VINE = bare ? [.38, .30, .23] : season(env) === 'fall' ? [.60, .27, .16] : [.25, .38, .18]; far.at(s.x, y, s.z, s.yaw); near.at(s.x, y, s.z, s.yaw);
    const wall = (u, v, w, d) => { far.box(u, -.8, v, w, T + .8, d, tint(C, .92 + hash(u, v) * .12)); const L = max(w, d); for (let t = -L / 2 + .6; t < L / 2; t += 1.2) out.solid(...world(s, u + (w > d ? t : 0), v + (w > d ? 0 : t)), .3, y + T); };
    for (const e of [-1, 1]) { wall(-a / 2 - 1.2, e * b, a - 2.4, .4); wall(a / 2 + 1.2, e * b, a - 2.4, .4); wall(e * a, -b / 2 - 1, .4, b - 2); wall(e * a, b / 2 + 1, .4, b - 2); } yield; // a gap in the middle of every side
    for (const u of [-11, -5.5, 5.5, 11]) { far.box(u, T - .55, 0, .42, .5, b * 2, C, { bottom: true }); for (const v of [-5.6, 5.6]) { far.box(u, -.4, v, .42, T - .1, .42, tint(C, .95)); out.solid(...world(s, u, v), .28, y + T); } } for (const v of [-5.6, 5.6]) far.box(0, T - .5, v, a * 2, .45, .38, tint(C, 1.04), { bottom: true }); yield;
    for (const [u0, v0, u1, v1] of [[-a, -1.3, a, 1.3], [-1.3, -b, 1.3, -1.3], [-1.3, 1.3, 1.3, b]]) { const n = max(1, Math.round((u1 - u0) / 4)), m = max(1, Math.round((v1 - v0) / 4)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = u0 + (u1 - u0) * i / n, q = u0 + (u1 - u0) * (i + 1) / n, f = v0 + (v1 - v0) * j / m, g = v0 + (v1 - v0) * (j + 1) / m; lay(far, env, s, [[p, f], [q, f], [q, g], [p, g]], .06, tint([.58, .56, .52], .95 + hash(i, j, 4) * .08)); } } yield;
    // creepers hang over the edge of the long walls in ragged strips, thick at the top
    far.at(s.x, y, s.z, s.yaw); for (let i = 0; i < 120; i++) { const e = i & 1 ? 1 : -1, u = (hash(i, 1) * 2 - 1) * (a - .6), w = .16 + hash(i, 2) * .3, l = .5 + hash(i, 3) ** 2 * 1.9; if (abs(u) < 2.9) continue; const v = e * (b - .22 - hash(i, 5) * .05), k = (hash(i, 8) - .5) * .3; quad(far, [u - w, T + .02, v], [u + w, T + .02, v], [u + k + w * .35, T - l, v], [u + k - w * .35, T - l * .9, v], [0, 0, -e], tint(VINE, .75 + hash(i, 4) * .5)); }
    for (let i = 0; i < 8; i++) { const u = (i & 1 ? 1 : -1) * (3.6 + (i >> 1) * 3.4), v = (i % 4 < 2 ? 1 : -1) * (3 + hash(i, 6) * 5), h = env.H(...world(s, u, v)) - y; far.bar([u, h - .1, v], [u + .25, h + 1.1, v + .1], .07, .04, 5, [.36, .28, .22]); for (const [p, q, r, o] of [[.25, 1.25, .62, 0], [-.35, .95, .42, .3], [.6, .85, .4, -.25]]) far.rock(u + p, h + q, v + o, r, r * .5, r, tint([.22, .33, .19], .85 + hash(i, q * 10) * .3), { seed: i * 3 + q, sides: 7, rows: 3, rough: .25, sunk: .5 }); out.solid(...world(s, u, v), .4, y + 1.6); }
  },
  * tank(s, env, out) { // an open concrete basin, water a hand below the rim, a scraper bridge from the middle to the wall
    const { far } = out, y = env.H(s.x, s.z), r = s.t, n = 28, C = [.55, .54, .51], P = (i, q, h) => [sin(i / n * 2 * PI) * q, h, cos(i / n * 2 * PI) * q]; far.at(s.x, y, s.z, s.yaw);
    for (let i = 0; i < n; i++) { const j = i + 1, m = P(i + .5, 1, 0); quad(far, P(i, r, -.8), P(j, r, -.8), P(j, r, 1), P(i, r, 1), m, C); quad(far, P(i, r, 1), P(j, r, 1), P(j, r - .4, 1), P(i, r - .4, 1), [0, 1, 0], tint(C, 1.12)); quad(far, P(i, r - .4, .6), P(j, r - .4, .6), P(j, r - .4, 1), P(i, r - .4, 1), [-m[0], 0, -m[2]], tint(C, .8)); const w = tint([.13, .20, .21], .94 + (i & 1) * .05); quad(far, P(i, r - .4, .6), P(j, r - .4, .6), P(j, 1, .6), P(i, 1, .6), [0, 1, 0], w); const [x, z] = world(s, m[0] * (r - .2), m[2] * (r - .2)); for (const o of [-.6, .6]) { const e = world(s, sin((i + .5 + o * .55) / n * 2 * PI) * (r - .4), cos((i + .5 + o * .55) / n * 2 * PI) * (r - .4)); out.solid(...e, 1, y + 1); } }
    yield; far.bar([0, -.4, 0], [0, 1.5, 0], 1.05, 1.05, 10, C, 1); far.box(0, 1.1, r / 2, 1.1, .16, r, STEEL, { bottom: true }); for (const e of [-.52, .52]) { far.bar([e, 2.1, 0], [e, 2.1, r], .025, .025, 4, STEEL); for (let i = 0; i <= 5; i++) far.bar([e, 1.2, r * i / 5], [e, 2.1, r * i / 5], .02, .02, 4, STEEL); }
  },
  * yard(s, env, out) { // inside the deer fence: crossed timber racks with hay, screens of upright logs, an open shed, trodden sand
    const { far, near } = out, C = 5; far.at(0, 0, 0); for (let x = 4965; x < 5072; x += C) { for (let z = 2500; z < 2590; z += C) { const L = clip([[x, z], [x + C, z], [x + C, z + C], [x, z + C]]).map(([a, b]) => [a, env.H(a, b) + SAND_Y, b]), c = tint(SAND, .99 + hash(x, z) * .015); for (let i = 1; i + 1 < L.length; i++) { const [a, b, d] = [L[0], L[i], L[i + 1]]; ((b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]) > 0) ? far.tri(a, b, d, c) : far.tri(a, d, b, c); } } yield; }
    yield; RACKS.forEach(([x, z, yaw], i) => { const y = env.H(x, z); far.at(x, y, z, yaw); for (const e of [-.62, .62]) { far.bar([e, -.05, -.42], [e, .92, .34], .05, .05, 5, LOG, 1); far.bar([e, -.05, .42], [e, .92, -.34], .05, .05, 5, LOG, 1); } for (const e of [-1, 1]) for (const o of [-1, 1]) quad(far, [-.85, .46, e * .05], [.85, .46, e * .05], [.85, .84, e * .32], [-.85, .84, e * .32], [0, e * o * .2, o * -1], tint(LOG, .9)); far.rock(0, .62, 0, .78, .22, .24, HAY, { seed: i + 2, rough: .4, sunk: .25, sides: 8 }); for (let b = 0; b < 26; b++) near.at(x, y, z, yaw).blade((hash(b, i) - .5) * 1.5, .68, (hash(b, i, 2) - .5) * .4, .2, .02, hash(b, i, 3) * 6, (hash(b, i, 4) - .5) * .4, tint(HAY, .8 + hash(b, 7) * .5)); for (let b = 0; b < 10; b++) near.rock((hash(b, i, 5) - .5) * 2.6, .01, (hash(b, i, 6) - .5) * 1.8, .24, .035, .2, tint(HAY, .75 + hash(b, 8) * .3), { seed: b, sides: 5, rows: 1, rough: .5, sunk: .3 }); out.solid(x, z, .7, y + .9); });
    yield; for (const [x0, z0, yaw] of [[4998, 2524, .5], [5046, 2532, -1]]) for (let i = 0; i < 11; i++) { const x = x0 + cos(yaw) * i * .24, z = z0 - sin(yaw) * i * .24 + (i & 1) * .08, y = env.H(x, z), h = 1.7 + hash(i, x0) * .55; far.at(x, y, z); far.bar([0, -.3, 0], [0, h, 0], .115, .11, 6, tint(LOG, .85 + hash(i, z0) * .3), 1); out.solid(x, z, .14, y + h); }
    yield; const [x, z] = [5028, 2517], y = low(env, x, z, 2.5); far.at(x, y, z, .15); for (const u of [-2.6, 2.6]) for (const v of [-1.6, 1.6]) { far.bar([u, -.4, v], [u, v < 0 ? 2.2 : 2.7, v], .09, .08, 6, LOG); out.solid(...world({ x, z, yaw: .15 }, u, v), .15, y + 2.2); } for (const o of [1, -1]) quad(far, [-3.1, 2.12, -2.1], [3.1, 2.12, -2.1], [3.1, 2.82, 2.1], [-3.1, 2.82, 2.1], [0, o, 0], o > 0 ? [.36, .37, .36] : WOOD); for (const o of [1, -1]) quad(far, [-2.6, .1, -1.62], [2.6, .1, -1.62], [2.6, 2.1, -1.62], [-2.6, 2.1, -1.62], [0, 0, o], tint(WOOD, .9)); far.rock(0, .02, -.6, 1.7, .22, .7, HAY, { seed: 9, sunk: .3, sides: 8 });
    const [bx, bz, bw] = BOARD, by = env.H(bx, bz), n = [sin(bw), cos(bw)]; far.at(bx, by, bz, bw); for (const e of [-.62, .62]) far.box(e, -.3, 0, .09, 1.95, .09, LOG); far.box(0, .85, 0, 1.34, .72, .07, [.90, .88, .80], { bottom: true }); near.at(bx, by, bz, bw).box(0, 1.33, .036, 1.34, .24, .012, [.33, .41, .27]); out.text('꽃사슴 방사장', bx + n[0] * .06, bz + n[1] * .06, ...n, .5, by + 1.385, .13, [.95, .95, .9]); out.text('먹이를 주지 마세요', bx + n[0] * .05, bz + n[1] * .05, ...n, .52, by + 1.12, .11); out.text('천천히 다가와 주세요', bx + n[0] * .05, bz + n[1] * .05, ...n, .55, by + .94, .09); out.solid(bx, bz, .5, by + 1.6);
  },
  * quiz(s, env, out) { // a board between two round plates on the ground: blue ring for yes, red cross for no
    const { near } = out, y = env.H(s.x, s.z), n = [sin(s.yaw), cos(s.yaw)], G = [.24, .40, .30]; near.at(s.x, y, s.z, s.yaw); near.box(0, -.3, 0, .11, 1.25, .11, LOG); near.box(0, .95, .02, .86, .56, .06, [.93, .91, .84], { bottom: true }); near.box(0, 1.32, .052, .86, .2, .012, G); out.text('나도 서울숲 탐험가', s.x + n[0] * .066, s.z + n[1] * .066, ...n, .39, y + 1.37, .1, [.96, .96, .92]); out.text(`${s.i + 1}번 문제`, s.x + n[0] * .056, s.z + n[1] * .056, ...n, .3, y + 1.06, .16); out.solid(s.x, s.z, .16, y + 1.4); yield;
    for (const e of [-1, 1]) { const [x, z] = world(s, e * 1.3, 1.1), h = env.H(x, z) + .03, c = e < 0 ? [.18, .38, .70] : [.76, .20, .17]; near.at(x, h, z, s.yaw); near.slab(Array.from({ length: 14 }, (_, i) => [sin(i / 7 * PI) * .46, cos(i / 7 * PI) * .46]), -.1, .02, [.92, .92, .88]);
      if (e < 0) for (let i = 0; i < 12; i++) { const a = i / 6 * PI, b = (i + 1) / 6 * PI; quad(near, [sin(a) * .2, .026, cos(a) * .2], [sin(b) * .2, .026, cos(b) * .2], [sin(b) * .32, .026, cos(b) * .32], [sin(a) * .32, .026, cos(a) * .32], [0, 1, 0], c); } else for (const o of [-1, 1]) quad(near, [-.27, .026 + o * .002, -.2 * o], [-.19, .026 + o * .002, -.27 * o], [.27, .026 + o * .002, .2 * o], [.19, .026 + o * .002, .27 * o], [0, 1, 0], c); }
  },
};
const floor2 = Math.floor;
/** where the slide runs across his body: straight out of the chest, then along the right leg */
export const SLIDE_X = z => 1.0 * min(1, max(0, (z - .9) / 2.6));
/** nozzles of the floor fountain, metres from its middle along its sides */
export const JETS = Array.from({ length: 25 }, (_, i) => [(i % 5 - 2) * 2.6, (floor2(i / 5) - 2) * 2.6]);
/** the fence of the deer yard (the same outline as RUN in big-parks.js), hay racks [x, z, yaw], the board beside the fence */
export const SAND_Y = .12; // over the paths of the map (.1), one of which is the footbridge laid flat on the ground
export const YARD = [[4968, 2516], [4988, 2508.5], [5007, 2505], [5030, 2507.8], [5047, 2513.5], [5058, 2521.5], [5070, 2534], [5066, 2560], [5044, 2571], [5012, 2586], [5002.5, 2577], [4995, 2568], [4982, 2543.5]];
export const RACKS = [[5024, 2546, .4], [5007, 2539, -.5], [5048, 2538, 1]], BOARD = [4987.4, 2556.3, -1.08];
// a piece of ground cut off at the fence (Sutherland and Hodgman; the yard is taken as convex)
const HULL = [[4968, 2516], [5007, 2505], [5030, 2507.8], [5047, 2513.5], [5058, 2521.5], [5070, 2534], [5066, 2560], [5044, 2571], [5012, 2586], [4995, 2568]];
function clip(P) { for (let i = 0; i < HULL.length && P.length; i++) { const a = HULL[i], b = HULL[(i + 1) % HULL.length], f = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), O = []; P.forEach((p, j) => { const q = P[(j + 1) % P.length], u = f(p), v = f(q); if (u >= 0) O.push(p); if (u * v < 0) { const t = u / (u - v); O.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); P = O; } return P; }
// the basketball court is red inside a green border (guide map 2026); the shared courts have no such pair, so the two colours of look 0 are exchanged on the way
const RED = [.62, .26, .25], GREEN = [.16, .40, .33], dye = c => Array.isArray(c) && c.length === 3 ? abs(c[1] / c[0] - .43 / .16) < .01 ? tint(RED, c[0] / .16) : abs(c[2] / c[0] - 3.1) < .01 ? tint(GREEN, c[0] / .2) : c : c;
const dyed = S => { const P = new Proxy(S, { get: (o, k) => typeof o[k] !== 'function' ? o[k] : (...a) => { const v = o[k](...a.map(dye)); return v === o ? P : v; } }); return P; };
export function* build(s, env, out) { if (s.kind) return yield* courts(s, env, s.k === 'basket' ? { ...out, far: dyed(out.far) } : out); yield* make[s.k.replace(/\d+$/, '')](s, env, out); }
