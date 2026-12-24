// Seoul Forest (서울숲) as it stands: the racehorses at the main entrance, the floor fountain, the white letters, the mirror pond with its
// metasequoias, the climbing giant of the playground, the ginkgo grove, the fittings of the deer yard and the quiz posts. Drawn by kit.js, out of the main bundle.
//   What moves and what can be used is public/sights/seoulsup.js; fence and feed machine of the deer yard are big-parks.js.
//   Places: OpenStreetMap (ODbL): horses node 6807931336, fountain way 924019515, mirror pond 924019558, playground 856378843 with its steps, deer yard.
//   Facts: mediahub.seoul.go.kr: running horses with jockeys recall the Ttukseom race track (1954 to 1989; the park opened in 2005); the floor
//   fountain is behind them; metasequoias stand beside the mirror pond; the ginkgos are saplings of a nursery left as they grew; inside the giant
//   one climbs through his body. The pond is drained in winter (koreaclear.com, 2026), here the water of the map stays. White letters, hay racks, log screens: Wikimedia Commons pictures.
//   The fountain lies 25 m east of its place, because the ground of the map falls 3 m there.
//   ESTIMATES: number, pose and size of the horses, the whole build of the giant (no free picture found), sizes, tree spacing, the exact place of the
//   ginkgo grove, letters and racks, and the quiz posts (the park really has a free quiz walk on paper, 10 to 17 h; posts with O and X are play).
import { sculpt, hash, tint, mix } from './kit.js';

export const id = 'seoulsup', R = 210, FINE = 60;
const { hypot, sin, cos, PI, max, min, atan2, abs } = Math;
const BRONZE = [.40, .35, .27], STONE = [.58, .56, .53], GRANITE = [.50, .50, .50], DARK = [.33, .33, .34], WOOD = [.55, .45, .34], STEEL = [.60, .62, .63], WHITE = [.86, .86, .84], SAND = [.63, .57, .48], HAY = [.60, .56, .38], LOG = [.55, .47, .37];
/** quiz posts of the walk, in order: [x, z, yaw of the board (0 looks south)] */
export const POSTS = [[5657.5, 2512, .33], [5600, 2466, .33], [5462, 2553, .5], [5031, 2569, .45], [5510, 2668, .4]];
/** the floor fountain: middle, turn, half its side */
export const FOUNTAIN = { x: 5642, z: 2504, yaw: .33, half: 7.4 };
/** the giant: his seat on the ground and the way he looks (east, down the slope); his chest is deck metres up */
export const GIANT = { x: 5452, z: 2574, yaw: 1.57, deck: 3.3 };
/** stairs and slide on the real ground, in his own metres: z ahead, y up from his seat. H: height of the ground */
export function giantForm(H) {
  const G = GIANT, at = v => H(G.x + sin(G.yaw) * v, G.z + cos(G.yaw) * v), y = H(G.x, G.z), a = max(-1.2, min(1.2, at(-6.4) - y)), b = max(-1.6, min(1, at(8.8) - y));
  return { y, stairs: [[-6.4, a], [-1.3, G.deck]], slide: [[.9, 3.3], [2.2, 2.92 + b * .04], [4.2, 1.75 + b * .4], [6.2, .85 + b * .85], [7.8, .42 + b], [8.8, .34 + b]] };
}
const SITES = [
  { k: 'square', x: 5647, z: 2501, r: 17, yaw: .33 }, { k: 'horses', x: 5661, z: 2491, r: 9, yaw: 1.24 }, { ...FOUNTAIN, k: 'fountain', r: 12 }, { k: 'letters', x: 5692, z: 2511, r: 7, yaw: .36 },
  { k: 'pond', x: 5562.3, z: 2468.1, r: 27, yaw: -.326 }, { k: 'giant', x: GIANT.x, z: GIANT.z, r: 10, yaw: GIANT.yaw }, { k: 'ginkgo', x: 5500, z: 2675, r: 24, yaw: -.34 }, { k: 'yard', x: 5020, z: 2536, r: 40, yaw: 0 },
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
  const c = tint([.42, .32, .25], .9 + hash(seed, 1) * .25); S.at(x, y, z, seed); S.bar([0, -.3, 0], [0, .9, 0], .25, .15, 6, c); S.bar([0, .9, 0], [0, h, 0], .15, .015, 5, c);
  if (leaf) { for (let i = 0; i < 4; i++) { const a = h * (.16 + i * .2), r = (1 - i * .21) * 1.75; S.bar([0, a, 0], [0, min(h + .5, a + h * .34), 0], r, .08, 6, tint(leaf, .84 + i * .07 + hash(seed, i, 4) * .1)); } return; }
  for (let i = 0; i < 26; i++) { const t = i / 26, a = i * 2.4 + seed, y0 = h * (.12 + t * .84), l = (1.7 * (1 - t) + .3) * (.8 + hash(seed, i, 6) * .4), u = [sin(a), cos(a)], w = .016; const p = [u[0] * l, y0 + l * .8, u[1] * l], q = [-u[1] * w, 0, u[0] * w]; const A = [-q[0], y0 - w * 2, -q[2]], B = [q[0], y0 + w * 2, q[2]], k = tint(c, .8 + t * .2); S.tri(A, B, p, k); S.tri(B, A, p, k); }
}
const season = env => env.bare ? 'bare' : (m => m === 11 || m === 10 ? 'fall' : 'green')(new Date(Date.now() + 324e5).getUTCMonth() + 1);

const make = {
  * horses(s, env, out) {
    const { far, near } = out, y = high(env, s.x, s.z, 5), L = Array.from({ length: 20 }, (_, i) => { const t = i / 20 * 2 * PI, u = cos(t), v = sin(t); return [Math.sign(u) * abs(u) ** .7 * 2.9, Math.sign(v) * abs(v) ** .7 * 6.6]; });
    far.at(s.x, y, s.z, s.yaw); far.slab(L, -1.5, .34, GRANITE, { top: [.52, .50, .46] }); near.at(s.x, y, s.z, s.yaw); for (let i = 0; i < 20; i++) { const a = L[i], b = L[(i + 1) % 20]; near.bar([a[0], .33, a[1]], [b[0], .33, b[1]], .09, .09, 4, tint(GRANITE, 1.2)); }
    // posts hold up horses that are off the ground
    const T = [[-.95, 3.2, 1], [.95, 1.2, 0], [-.85, -1.2, 0], [1.0, -3.3, 1]]; for (const [u, v, g] of T) { const [x, z] = world(s, u, v); racer(far, x, y + .34, z, s.yaw + u * .05, g, .02); far.at(x, y + .3, z, s.yaw); far.bar([0, 0, g ? -.1 : .1], [0, 1.0, g ? -.1 : .1], .07, .07, 6, tint(BRONZE, .8)); yield; }
    for (const v of [-5, -2.5, 0, 2.5, 5]) { const [x, z] = world(s, 0, v); out.solid(x, z, 2.1, y + 2.4); }
    const P = world(s, 3.6, 0), n = [cos(s.yaw), -sin(s.yaw)], py = env.H(...P); near.at(P[0], py, P[1], s.yaw + PI / 2); near.box(0, -.2, 0, 1.3, 1.02, .16, DARK); out.text('뚝섬경마장 1954~1989', P[0] + n[0] * .085, P[1] + n[1] * .085, ...n, .56, py + .5, .12, [.85, .84, .80]); out.solid(...P, .4, py + .9);
  },
  * square(s, env, { far }) { // paving of the entrance square, laid on the ground in large light and dark fields
    const w = 2.2; for (let i = 0; i < 12; i++) { for (let j = 0; j < 10; j++) { const u = (i - 6) * w, v = (j - 5) * w; lay(far, env, s, [[u, v], [u + w, v], [u + w, v + w], [u, v + w]], .12, tint(mix([.60, .57, .52], [.52, .51, .49], i % 4 === 1 || j % 4 === 1 ? .9 : 0), .97 + hash(i, j, 8) * .05)); } yield; }
    skirt(far, env, s, 6 * w, 5 * w, .12);
  },
  * fountain(s, env, out) { // dark and light granite in squares, a grate over every nozzle, long stone seats round it
    const { far, near } = out, a = s.half, n = 6, c = a * 2 / n; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { const u = -a + i * c, v = -a + j * c; lay(far, env, s, [[u, v], [u + c, v], [u + c, v + c], [u, v + c]], .15, tint(mix(GRANITE, [.60, .57, .53], (i + j) & 1 ? .8 : .1), .9 + hash(i, j, 3) * .12)); } yield; }
    for (const [u, v, w, d] of [[0, -a - .3, a + .6, .3], [0, a + .3, a + .6, .3], [-a - .3, 0, .3, a], [a + .3, 0, .3, a]]) for (let k = -2; k < 2; k++) { const L = w > d ? [[u + w * k / 2, v - d], [u + w * (k + 1) / 2, v - d], [u + w * (k + 1) / 2, v + d], [u + w * k / 2, v + d]] : [[u - w, v + d * k / 2], [u + w, v + d * k / 2], [u + w, v + d * (k + 1) / 2], [u - w, v + d * (k + 1) / 2]]; lay(far, env, s, L, .165, DARK); }
    yield; for (const [u, v] of JETS) { const [x, z] = world(s, u, v), y = env.H(x, z); near.at(x, y, z); const O = r => Array.from({ length: 8 }, (_, i) => [sin(i * PI / 4) * r, cos(i * PI / 4) * r]); near.slab(O(.15), .1, .172, [.42, .43, .44], { top: [.62, .63, .64] }); near.slab(O(.045), .1, .18, [.1, .1, .1]); }
    yield; for (const [u, v, q] of [[-2, -a - 2, 0], [4, -a - 2, 0], [a + 2, 3.4, 1], [a + 2, -1.6, 1]]) { const [x, z] = world(s, u, v), y = low(env, x, z, 1); far.at(x, y, z, s.yaw + q * PI / 2); far.box(0, -.3, 0, 3.4, .68, .5, STONE); near.at(x, y, z, s.yaw + q * PI / 2); for (const d of [-.16, 0, .16]) near.box(0, .38, d, 3.3, .05, .13, WOOD); for (const d of [-1.2, -.4, .4, 1.2]) { const [e, f] = world({ x, z, yaw: s.yaw + q * PI / 2 }, d, 0); out.solid(e, f, .3, y + .44); } }
  },
  * letters(s, env, out) { // the white letters of the park's name on a wall of rough stone
    const { far, near } = out, y = low(env, s.x, s.z, 5), n = [sin(s.yaw), cos(s.yaw)]; far.at(s.x, y, s.z, s.yaw); near.at(s.x, y, s.z, s.yaw); far.box(0, -.6, -.1, 11.4, 1.55, 1.1, tint(STONE, .72), { top: tint(STONE, .85) });
    for (let i = 0; i < 44; i++) near.box(-5.3 + (i % 11) * 1.03 + (floor2(i / 11) & 1) * .34, .02 + floor2(i / 11) * .23, .45, .84 + hash(i, 5) * .14, .20, .05 + hash(i, 6) * .05, tint(STONE, .74 + hash(i, 2) * .32)); yield;
    const W = .37, D = .55, B = 1.05, st = (o, a, b, w = W) => stroke(far, [o + a[0], B + a[1]], [o + b[0], B + b[1]], w, D, WHITE);
    let o = -4.9; st(o, [.85, 2.3], [.12, .55]); st(o, [.78, 1.65], [1.45, .62]); st(o, [2.05, 2.55], [2.05, 0]); st(o, [1.3, 1.45], [2.0, 1.45]); yield;
    o = -1.4; ring(far, [o + 1.4, B + 2.12], .40, 14, .30, D, WHITE); st(o, [.1, 1.42], [2.7, 1.42], .32); st(o, [1.4, 1.4], [1.4, 1.05], .32); st(o, [.4, .95], [2.4, .95], .25); st(o, [2.28, .95], [2.28, .52], .25); st(o, [2.4, .54], [.4, .54], .25); st(o, [.52, .54], [.52, .1], .25); st(o, [.4, .12], [2.5, .12], .25); yield;
    o = 2.1; st(o, [1.42, 2.6], [.35, 1.72]); st(o, [1.36, 2.45], [2.45, 1.72]); st(o, [.1, 1.42], [2.7, 1.42], .30); st(o, [1.4, 1.4], [1.4, 1.02], .30); st(o, [.3, .92], [2.5, .92], .25); st(o, [.92, .9], [.86, .15], .25); st(o, [1.88, .9], [1.94, .15], .25); st(o, [.2, .13], [2.6, .13], .27);
    for (let i = -5; i <= 5; i++) { const [x, z] = world(s, i * 1.05, .1); out.solid(x, z, .55, y + 3.4); }
  },
  * pond(s, env, out) { // the water itself is that of the map; a kerb of dark stone on its bank, the row of metasequoias behind it, seats in front
    const { far, near } = out, L = 26.4, W = 3.95, seg = (u0, v0, u1, v1) => { const a = world(s, u0, v0), b = world(s, u1, v1), l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(l / 3.3)); for (let i = 0; i < n; i++) { const P = [i / n, (i + 1) / n].map(t => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x, env.H(x, z) + .16, z]; }), k = [-(b[1] - a[1]) / l * .2, (b[0] - a[0]) / l * .2], c = tint([.40, .41, .41], .94 + hash(i, u0, v0) * .14); far.at(0, 0, 0); quad(far, [P[0][0] - k[0], P[0][1], P[0][2] - k[1]], [P[1][0] - k[0], P[1][1], P[1][2] - k[1]], [P[1][0] + k[0], P[1][1], P[1][2] + k[1]], [P[0][0] + k[0], P[0][1], P[0][2] + k[1]], [0, 1, 0], c); for (const e of [-1, 1]) quad(far, [P[0][0] + e * k[0], P[0][1] - .5, P[0][2] + e * k[1]], [P[1][0] + e * k[0], P[1][1] - .5, P[1][2] + e * k[1]], [P[1][0] + e * k[0], P[1][1], P[1][2] + e * k[1]], [P[0][0] + e * k[0], P[0][1], P[0][2] + e * k[1]], [e * k[0], 0, e * k[1]], tint(c, .8)); } };
    seg(-L, -W, L, -W); seg(-L, W, L, W); seg(-L, -W, -L, W); seg(L, -W, L, W); yield;
    const leaf = { bare: null, fall: [.58, .33, .18], green: [.27, .42, .21] }[season(env)]; let n = 0;
    for (let i = 0; i < 9; i++) for (const v of [-10.4, -15.4]) { const [x, z] = world(s, -L + 3 + i * 5.9 + (v < -12 ? 2.6 : 0), v); if (env.free(x, z, .5)) { sequoia(far, x, env.H(x, z), z, 15.5 + hash(i, v, 2) * 3, i * 3 + n++, leaf); out.solid(x, z, .25, env.H(x, z) + 6); } yield; }
    for (const u of [-18, -6, 6, 18]) { const [x, z] = world(s, u, W + 2.2), b = low(env, x, z, .8); near.at(x, b, z, s.yaw); for (const d of [-.6, .6]) near.box(d, -.1, 0, .09, .5, .4, DARK); for (const d of [-.16, 0, .16]) near.box(0, .4, d, 1.7, .045, .14, WOOD); for (const d of [-.55, 0, .55]) out.solid(...world({ x, z, yaw: s.yaw }, d, 0), .25, b + .46); }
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
  * ginkgo(s, env, out) { // saplings of a nursery, never thinned: thin straight stems close together, a way through the middle, leaves all over the ground
    const { far } = out, when = season(env), m = new Date(Date.now() + 324e5).getUTCMonth() + 1, fallen = m > 10 || m < 3; let n = 0;
    if (fallen) for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const u = -22 + i * 6.3, v = -10 + j * 5; lay(far, env, s, [[u, v - (j ? 0 : hash(i, 2) * 2)], [u + 6.3, v - (j ? 0 : hash(i + 1, 2) * 2)], [u + 6.3, v + 5 + (j < 3 ? 0 : hash(i + 1, 3) * 2)], [u, v + 5 + (j < 3 ? 0 : hash(i, 3) * 2)]], .03, tint(m === 11 ? [.72, .57, .20] : [.55, .44, .28], .96 + hash(i, j, 6) * .08)); }
    for (let i = 0; i < 22 && n < 78; i++) { for (const v of [-9.4, -7.6, -5.8, -4, -2.4, 2.4, 4, 5.8, 7.6, 9.4]) { if (hash(i, v * 10, 9) < .5) continue; const [x, z] = world(s, -21 + i * 2 + (hash(i, v * 10, 1) - .5) * .8, v + (hash(i, v * 10, 2) - .5) * .7); if (!env.free(x, z, .3)) continue; n++; const y = env.H(x, z), h = 9 + hash(i, v * 10, 3) * 3.5, c = tint([.40, .34, .28], .8 + hash(i, v * 10, 4) * .35), k = (hash(i, v * 10, 5) - .5) * .7; far.at(x, y, z, i + v); far.bar([0, -.2, 0], [k, h, 0], .085 + hash(i, v * 10, 6) * .04, .02, 4, c); out.solid(x, z, .12, y + 5);
      for (let b = 0; b < 3; b++) { const t = .5 + b * .16, a = b * 2.1 + i, l = 1.5 - b * .35; far.bar([k * t, h * t, 0], [k * t + sin(a) * l * .5, h * t + l, cos(a) * l * .5], .022, .005, 3, c); }
      if (when !== 'bare') far.rock(k * .7, h * .62, 0, 1.05, h * .34, 1.05, tint(when === 'fall' ? [.80, .64, .16] : [.33, .47, .20], .85 + hash(i, v * 10, 7) * .3), { seed: i * 13 + v, sides: 5, rows: 1, sunk: .2, rough: .3 }); } yield; }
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
export function* build(s, env, out) { yield* make[s.k.replace(/\d+$/, '')](s, env, out); }
