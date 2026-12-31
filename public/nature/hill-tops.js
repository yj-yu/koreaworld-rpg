// What stands on the summits of Seoul's hills: granite sheets and blocks that grow out of the slope, name stones, flags, cairns, beacon mounds,
//   survey points, cable rails, a helipad, a fire watch post, a pavilion.
// Facts: peaks and heights from OpenStreetMap by way of Overture (ODbL, public/data/nature/hill-tops.json, scripts/nature/hill-tops.mjs). Seoul city
//   magazine (mediahub.seoul.go.kr): a flag pole on the very top of Baegundae; the Gwanaksan stone on the wide flat rock reads 629 m; two rebuilt
//   beacon mounds and a view pavilion on Bongsan; the stele of King Jinheung on Bibong, 168 x 76 cm on a two step rock base, a copy since 2006.
//   Visit Korea: the east beacon of Muaksan (Ansan) rebuilt in 1994. The flag follows the proportions of the national flag law.
// Estimated: every rock (shape, size, place), stone shapes and the wording on them where no source is named above, the size of the beacon mounds,
//   cairns, helipad and pavilion, the place of every part round the mapped peak, which tops have a survey point, rails or a watch post.
//   The game's 10 m heights are smoother and lower than the real tops: the rocks carry the summit shape modestly, not at true size.
import { hash, tint, mix } from './kit.js';
export const id = 'hill-tops', R = 260, FINE = 55;
const { sin, cos, PI, hypot, max, min, abs, floor, atan2 } = Math, T2 = PI * 2;
const GRANITE = [[.69, .655, .59], [.585, .57, .535]], DARK = [.36, .35, .33], LICH = [.55, .575, .47], LICH2 = [.42, .45, .37], STEEL = [.6, .62, .63], CONC = [.62, .61, .58], SAND = [.6, .53, .41], INK = [.1, .1, .1], WOOD = [.33, .23, .16], STONE = [.6, .585, .55];
let [GRAN, GREY] = GRANITE; // light and dark tone of the bare rock of the top that is being built (one at a time)
// parts of each top. tor: height of the rock pile (m), sheet: size of the bare rock patch (m), stone: lines cut in the name stone, shape: n natural, c cut,
//   post: lines of a park sign, flag, tri: survey point, rail: posts of the cable rail, cairn, beacon: mounds, heli, booth, pav, stele, hat: one big block on small ones
const S = {
  baegundae: { tor: 3.6, sheet: 9, flag: 1.8, rail: 10, tri: 1, stone: ['백운대', '836m'] },
  bibong: { tor: 3.8, sheet: 6, stele: 1, rail: 4, post: ['비봉', '560m'] }, hyangnobong: { tor: 3.2, sheet: 7, post: ['향로봉', '527m'], rail: 5 },
  samobawi: { hat: 4.4, sheet: 7, post: ['사모바위', '556m'] }, jokduribong: { tor: 2.8, sheet: 9, post: ['족두리봉', '367m'], rail: 6 },
  seunggabong: { tor: 1.7, sheet: 7, post: ['승가봉', '573m'], rail: 5 }, munsubong: { tor: 3, sheet: 7, post: ['문수봉', '728m'], rail: 8 }, uisangbong: { tor: 1.6, sheet: 6, post: ['의상봉', '502m'], rail: 7 },
  yongchulbong: { tor: 1.8, sheet: 5, post: ['용출봉', '569m'], rail: 6 }, wonhyobong: { tor: 1.5, sheet: 9, post: ['원효봉', '510m'], rail: 5 }, sinseondae: { tor: 3.4, sheet: 6, rail: 8, post: ['신선대', '726m'] },
  inwangsan: { hat: 2.4, sheet: 8, stone: ['인왕산', '338.2m'], shape: 'c', tri: 1 }, bugaksan: { tor: 2.6, sheet: 5, stone: ['백악산', '해발 342m'], shape: 'c' },
  ansan: { sheet: 5, beacon: 1, tri: 1 }, bongsan: { beacon: 2, pav: 1, tri: 1 }, gaehwasan: { beacon: 2, bh: .55, heli: 1 }, bonghwasan: { beacon: 1 },
  suraksan: { tor: 4.2, sheet: 6, flag: 1.5, rail: 5, stone: ['수락산 주봉', '637m'] }, buramsan: { tor: 4.4, sheet: 8, flag: 1.5, rail: 9, stone: ['불암산', '508m'] },
  yongmasan: { tor: 0, sheet: 4, stone: ['용마산', '348m'], tri: 1, cairn: 1.1 }, achasan: { sheet: 5, tor: .9, post: ['아차산', '296m'], cairn: 1.3 }, manguri: { tri: 1, post: ['망우산', '282m'] },
  umyeonsan: { cairn: 2.9, post: ['우면산 소망탑', '293m'] }, maebong: { tor: 1.1, sheet: 3.5, stone: ['청계산 매봉', '582.5m'], tri: 1 }, daemosan: { stone: ['대모산', '293m'], shape: 'c', tri: 1, cairn: 1 }, guryongsan: { stone: ['구룡산', '306m'], shape: 'c', tri: 1, booth: 1 },
  gwanaksan: { tor: 2.6, sheet: 10, stone: ['관악산', '629m'], shape: 'b', rail: 6 }, samseongsan: { tor: 1.8, sheet: 6, stone: ['삼성산', '481m'], tri: 1 }, cheongnyongsan: { heli: 1, post: ['청룡산', '160m'] },
  palbongflag: { tor: 3, sheet: 6, flag: 1.35, rail: 5 }, hakbawi: { tor: 3.6, sheet: 6, flag: 1.35, rail: 4 }, jaunam: { tor: 4, sheet: 7, flag: 1.35, rail: 7 }, seonyucheon: { tor: 2, sheet: 6, flag: 1.35 }, dolsan: { tor: 3, sheet: 8, flag: 1.35, rail: 6 },
  hoamsan: { tor: 2.6, sheet: 9, flag: 1.35, cairn: 1.4 }, gitdae: { tor: 2.4, sheet: 6, flag: 1.35 }, gitdaebong: { tor: 2.2, sheet: 5, flag: 1.35 }, yukbong: { tor: 4, sheet: 6, flag: 1.35, rail: 8 },
  palbong: { tor: 3.4, sheet: 6, rail: 6 }, mojabong: { hat: 1.8, sheet: 4 }, seodalsan: { tri: 1, post: ['서달산', '173m'] }, guksabong: { tri: 1, post: ['국사봉', '181m'], cairn: .9 },
};
export async function load(env) { return (await env.json('nature/hill-tops.json')).rows.map(([k, , x, z], i) => ({ k, x, z, r: 14, i })); }
export const sites = (d, x, z, r) => d.filter(s => abs(s.x - x) < r + 14 && abs(s.z - z) < r + 14);

export const nrm = v => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const crs = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
// skin over rows of points (row by row, each row closed when ring): smooth shading from the shape itself; order so that outside is seen
export function skin(o, P, ring, col) {
  const n = P.length, m = P[0].length, N = P.map(r => r.map(() => [0, 0, 0])), E = ring ? m : m - 1, F = [];
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < E; j++) { const k = (j + 1) % m; for (const t of [[i, j, i + 1, j, i + 1, k], [i, j, i + 1, k, i, k]]) { const c = crs(P[t[0]][t[1]], P[t[2]][t[3]], P[t[4]][t[5]]); if (hypot(...c) < 1e-7) continue; F.push([t, i, j]); for (let q = 0; q < 6; q += 2) for (let e = 0; e < 3; e++) N[t[q]][t[q + 1]][e] += c[e]; } }
  if (ring) for (const e of [0, n - 1]) if (hypot(P[e][0][0] - P[e][1][0], P[e][0][2] - P[e][1][2]) < 1e-6) { const s = [0, 1, 2].map(q => N[e].reduce((a, v) => a + v[q], 0)); N[e] = N[e].map(() => s); }
  for (const [t, i, j] of F) o.tri(P[t[0]][t[1]], P[t[2]][t[3]], P[t[4]][t[5]], col(i, j), [nrm(N[t[0]][t[1]]), nrm(N[t[2]][t[3]]), nrm(N[t[4]][t[5]])]);
}
// a weathered granite block: the round hull of a few cutting planes. Returns its surface: on(yaw, pitch) -> [point, normal] in its own frame
export function block(o, x, y, z, rx, ry, rz, yaw, seed, base, { rows = 6, sides = 11, p = 15, lean = .2 } = {}) {
  const h = k => hash(seed, k, 71), L = [];
  [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach((v, i) => L.push([nrm(v.map((q, e) => q + (q ? 0 : (h(i * 5 + e) - .5) * 2 * lean))), .86 + .14 * h(i + 40)]));
  for (let i = 0; i < 5; i++) L.push([nrm([h(i + 50) - .5, (h(i + 60) - .3) * .9, h(i + 70) - .5]), .9 + .2 * h(i + 80)]);
  const on = (a, b) => { const d = [cos(b) * sin(a), sin(b), cos(b) * cos(a)]; let s = 0; const g = [0, 0, 0]; for (const [n, l] of L) { const q = (n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) / l; if (q <= 0) continue; const w = q ** (p - 1); s += w * q; for (let e = 0; e < 3; e++) g[e] += w * n[e] / l; } const r = s ** (-1 / p); return [[d[0] * r * rx, d[1] * r * ry, d[2] * r * rz], nrm([g[0] / rx, g[1] / ry, g[2] / rz])]; };
  o.at(x, y, z, yaw);
  const V = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: sides }, (_, j) => on(-(j + (i & 1) * .5) / sides * T2, PI / 2 - i / rows * PI * .86)));
  for (let i = 0; i < rows; i++) for (let j = 0; j < sides; j++) {
    const k = (j + 1) % sides, od = i & 1, T = (a, b, c) => { const f = crs(a[0], b[0], c[0]); if (hypot(...f) < 1e-6) return; const m = [0, 1, 2].reduce((q, e) => q + (a[0][e] + b[0][e] + c[0][e]) * f[e], 0) < 0, up = (a[1][1] + b[1][1] + c[1][1]) / 3, q = tint(mix(base, up > .55 ? GRAN : GREY, .35), .93 + .1 * hash(seed, i * 31 + j, 9) - (i > rows - 3 ? .1 : 0)); m ? o.tri(a[0], c[0], b[0], q, [a[1], c[1], b[1]]) : o.tri(a[0], b[0], c[0], q, [a[1], b[1], c[1]]); };
    const A = V[i][j], B = V[i][k], C = V[i + 1][j], D = V[i + 1][k];
    od ? (T(A, B, D), T(A, D, C)) : (T(A, C, B), T(B, C, D));
  }
  // the drawn faces again, for stains that must lie on them: hit(yaw, pitch) -> point on the mesh
  const F = [], X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (let i = 0; i < rows; i++) for (let j = 0; j < sides; j++) { const k = (j + 1) % sides, A = V[i][j][0], B = V[i][k][0], C = V[i + 1][j][0], D = V[i + 1][k][0]; for (const [a, b, c] of i & 1 ? [[A, B, D], [A, D, C]] : [[A, C, B], [B, C, D]]) { const n = crs(a, b, c), l = dt(n, a); if (abs(l) > 1e-7) { const g = dt(X(a, b), c) < 0 ? -1 : 1; F.push([n.map(v => v / l), X(a, b).map(v => v * g), X(b, c).map(v => v * g), X(c, a).map(v => v * g)]); } } }
  const hit = (a, b) => { const d = [cos(b) * sin(a), sin(b), cos(b) * cos(a)], [q, n] = on(a, b); for (const f of F) if (dt(f[1], d) > -1e-6 && dt(f[2], d) > -1e-6 && dt(f[3], d) > -1e-6) { const m = dt(f[0], d); if (m > 0) return [d.map(v => v / m), n]; } return [q, n]; };
  return { on, hit, x, y, z, yaw, rx, ry, rz, top: y + on(0, PI / 2)[0][1] };
}
// thin stain, lichen patch or crack lying on a block: strip of (yaw, pitch, half width) steps
function strip(o, B, S, col, off = .016) {
  o.at(B.x, B.y, B.z, B.yaw);
  const P = S.map(([a, b, w]) => { const c = max(.25, cos(b)) * (B.rx + B.rz) / 2; return [-w, w].map(e => { const [q, n] = B.hit(a + e / c, b); return [[q[0] + n[0] * off, q[1] + n[1] * off, q[2] + n[2] * off], n]; }); });
  for (let i = 0; i + 1 < P.length; i++) { const [a, b] = P[i], [d, c] = P[i + 1], T = (u, v, w) => { const f = crs(u[0], v[0], w[0]); if (hypot(...f) < 1e-7) return; f[0] * u[1][0] + f[1] * u[1][1] + f[2] * u[1][2] < 0 ? o.tri(u[0], w[0], v[0], col, [u[1], w[1], v[1]]) : o.tri(u[0], v[0], w[0], col, [u[1], v[1], w[1]]); }; T(a, b, c); T(a, c, d); }
}
function weather(o, B, seed) {
  const h = k => hash(seed, k, 83), s = (B.rx + B.rz) / 2; o.at(B.x, B.y, B.z, B.yaw);
  for (let i = 0; B.ry > .5 && i < 2 + s * 2.2; i++) { const a = h(i) * T2, b = 1.05 - h(i + 9) * .45, l = .5 + h(i + 19) * .8, w = .02 + .05 * h(i + 29) * s; strip(o, B, [0, 1, 2, 3, 4, 5].map(k => [a + (h(i * 6 + k + 300) - .5) * .07, b - l * k / 5, w * [.5, 1, .8, .9, .5, .05][k] * (.6 + .7 * h(i * 6 + k + 400))]), mix(mix(B.col || GREY, GREY, .4), DARK, .3 + .3 * h(i + 39))); }
  for (let i = 0; i < 2 + s * 2.6; i++) { // lichen: ragged spots
    const a = h(i + 50) * T2, b = h(i + 60) * 1.3 - .1, r = .04 + .11 * h(i + 70) ** 2 * (1 + s * .5), c = mix(h(i + 80) > .4 ? LICH : LICH2, GREY, .35), P = k => { const t = k % 7 / 7 * T2, e = r * (.55 + .7 * hash(i, k % 7, seed)), [q, n] = B.hit(a - sin(t) * e / (s * max(.3, cos(b))), b + cos(t) * e / s); return [q.map((v, z) => v + n[z] * .014), n]; }, [q0, n0] = B.hit(a, b), Q = [q0.map((v, z) => v + n0[z] * .02), n0];
    for (let k = 0; k < 7; k++) { const u = P(k), v = P(k + 1), f = crs(Q[0], u[0], v[0]), ok = f[0] * n0[0] + f[1] * n0[1] + f[2] * n0[2] > 0, [d, e] = ok ? [u, v] : [v, u]; o.tri(Q[0], d[0], e[0], c, [Q[1], d[1], e[1]]); }
  }
  if (B.ry < .6) return;
  const a = h(99) * T2; strip(o, B, [0, 1, 2, 3, 4, 5].map(i => [a + (h(i + 110) - .5) * .12, 1.2 - i * .36, i % 5 ? .012 : .004]), [.27, .26, .24], .017);
}
// taegukgi on a cloth that hangs from (0, top) along +x: w long, 2/3 w high
export function flag(far, near, x, y, z, yaw, w, seed) {
  const hh = w * 2 / 3, ph = hash(seed, 3) * 6, q = (u, v, e = 0) => { const s = u / w, a = .09 * w * s ** .7, k = s * 7.2 + v / hh * 1.1 + ph; return [u * .9, v - hh / 2 - .16 * w * s * s, a * sin(k) + e]; }, W = [.93, .93, .91], RED = [.76, .12, .18], BLU = [.07, .22, .5], BLK = [.07, .07, .08];
  const at = (o, e) => (a, b, c, col) => { const f = [a, b, c].map(p => q(p[0] + w / 2, p[1], e)); const n = nrm(crs(...f)), m = n.map(v => -v); o.tri(f[0], f[1], f[2], col, [n, n, n]); o.tri(f[0], f[2], f[1], col, [m, m, m]); };
  for (const o of [far, near]) o.at(x, y, z, yaw);
  const T = at(far, 0), r = hh / 4, tl = atan2(-2, 3), n = 14, rot = ([a, b]) => [a * cos(tl) - b * sin(tl), a * sin(tl) + b * cos(tl)];
  const A = i => rot([-r * cos(PI * i / n), r * sin(PI * i / n)]), M = i => { const t = i / n; return rot(t < .5 ? [-r / 2 - r / 2 * cos(T2 * t), -r / 2 * sin(T2 * t)] : [r / 2 - r / 2 * cos(T2 * (t - .5)), r / 2 * sin(T2 * (t - .5))]); }, neg = p => [-p[0], -p[1]];
  for (let i = 0; i < n; i++) for (const [f, c] of [[p => p, RED], [neg, BLU]]) { const a = f(A(i)), b = f(A(i + 1)), d = f(M(i)), e = f(M(i + 1)); T(a, d, e, c); T(a, e, b, c); }
  const N = 32, dir = i => { const a = tl + PI - i / N * T2; return [cos(a), sin(a)]; }, edge = i => { const [c, s] = dir(i), k = min(w / 2 / (abs(c) + 1e-9), hh / 2 / (abs(s) + 1e-9)); return [c * k, s * k]; };
  const cor = [[-w / 2, hh / 2], [w / 2, hh / 2], [w / 2, -hh / 2], [-w / 2, -hh / 2]];
  for (let i = 0; i < N; i++) {
    const a = dir(i).map(v => v * r), b = dir(i + 1).map(v => v * r), c = edge(i), d = edge(i + 1), K = 3; let p = a, s = b;
    for (let k = 1; k <= K; k++) { const u = a.map((v, e) => v + (c[e] - v) * k / K), v = b.map((t, e) => t + (d[e] - t) * k / K); T(p, u, v, W); T(p, v, s, W); p = u; s = v; }
    if (abs(c[0] - d[0]) > 1e-6 && abs(c[1] - d[1]) > 1e-6) { const g = cor.find(g => g[0] * (c[0] + d[0]) > 0 && g[1] * (c[1] + d[1]) > 0); T(c, g, d, W); }
  }
  // trigrams: half the disc wide, a third of it deep, a quarter of it away from the disc
  const D = 2 * r, sets = [[-1, 1, [1, 1, 1]], [1, 1, [0, 1, 0]], [-1, -1, [1, 0, 1]], [1, -1, [0, 0, 0]]], dl = hypot(3, 2);
  for (const e of [.007, -.007]) { const B = at(near, e); for (const [sx, sy, L] of sets) { const ux = sx * 3 / dl, uy = sy * 2 / dl; L.forEach((full, i) => { const c = r + D / 4 + D / 24 + i * D / 8, bar = (a, b) => { const c0 = c - D / 24, c1 = c + D / 24, P = (g, t) => [ux * g - uy * t, uy * g + ux * t]; B(P(c0, a), P(c1, a), P(c1, b), BLK); B(P(c0, a), P(c1, b), P(c0, b), BLK); }; if (full) { bar(-D / 4, 0); bar(0, D / 4); } else { bar(-D / 4, -D / 48); bar(D / 48, D / 4); } }); } }
}
// upright stone from an outline [[x, y], ...] (counter clockwise from the front), flat front at +d/2, broken edges
export function plate(o, L, d, col, b = .04) {
  const m = L.reduce((a, p) => [a[0] + p[0] / L.length, a[1] + p[1] / L.length], [0, 0]), inn = L.map(p => [p[0] + (m[0] - p[0]) * b * 2 / hypot(p[0] - m[0], p[1] - m[1]), p[1] < .02 ? p[1] : p[1] + (m[1] - p[1]) * b * 2 / hypot(p[0] - m[0], p[1] - m[1])]), n = L.length;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = L[i], c = L[j], e = inn[i], g = inn[j], k = tint(col, .86 + .14 * hash(i, n, 7)); o.quad([a[0], a[1], d / 2 - b], [c[0], c[1], d / 2 - b], [g[0], g[1], d / 2], [e[0], e[1], d / 2], tint(col, 1.04)); o.quad([a[0], a[1], -d / 2], [c[0], c[1], -d / 2], [c[0], c[1], d / 2 - b], [a[0], a[1], d / 2 - b], k); if (i && i < n - 1) { o.tri([...inn[0], d / 2], [...inn[i], d / 2], [...inn[i + 1], d / 2], col); o.tri([...L[0], -d / 2], [...L[i + 1], -d / 2], [...L[i], -d / 2], k); } }
}

/** The way the ground falls most gently from a top: people come up there, stones and signs look that way */
export function gentle(H, x, z) { let fy = 0, best = 1e9; for (let i = 0; i < 12; i++) { const a = i / 12 * T2, v = abs(H(x, z) - H(x + sin(a) * 14, z + cos(a) * 14)); if (v < best) { best = v; fy = a; } } return fy; }
/** s.c: the parts of a top outside Seoul (public/mountains), s.c.rock: its two rock tones */
export function* build(s, env, out) {
  const c = s.c || S[s.k];
  [GRAN, GREY] = c.rock || GRANITE;
  const near = out.near, far = out.far, H = env.H, h = k => hash(s.i * 131 + 7, k, 3);
  const fy = gentle(H, s.x, s.z); yield;
  // middle of the rocks: beside the paths, on free ground
  let X = s.x, Z = s.z; const big = c.tor || c.hat, need = big > 2 ? 3 : big ? 2.2 : c.beacon ? 2.6 : c.cairn > 2 ? 2 : 1.2;
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = i * .45; if (env.free(s.x + sin(a) * r, s.z + cos(a) * r, need)) { X = s.x + sin(a) * r; Z = s.z + cos(a) * r; break; } if (i % 3 === 2) yield; }
  const at = (u, v) => [X + cos(fy) * u + sin(fy) * v, Z - sin(fy) * u + cos(fy) * v], g = (u, v) => H(...at(u, v)), low = (u, v, r) => min(g(u - r, v), g(u + r, v), g(u, v - r), g(u, v + r)); // u to the right, v to the front
  const spot = function* (list, r) { for (const [u, v] of list) { if (env.free(...at(u, v), r)) return [u, v]; yield; } return null; };
  far.skin('stone'); near.skin('stone');
  // bare rock: sheets that dip into the soil, here and there with a broken edge, one lying on the next
  const sheets = [], sheet = c.sheet || 0, lift = (x, z) => sheets.reduce((m, f) => max(m, f(x, z)), 0);
  if (sheet) for (let q = 0; q < 3; q++) {
    const a0 = h(q + 10) * T2, cu = q ? sin(a0) * sheet * .5 : 0, cv = q ? cos(a0) * sheet * .5 : 0, [cx, cz] = at(cu, cv), r0 = sheet * [.8, .62, .45][q], top = [.3, .24, .36][q], n = 24, cut = a => .2 * sin(a * 1.5 + h(q + 20) * 6) ** 2 * (sin(a + h(q + 21) * 6) > -.2 ? 1 : .2) + .05 * sin(a * 5 + q) - .09, rad = a => r0 * (1 + .16 * sin(a * 2 + h(q) * 6) + .1 * sin(a * 3 + h(q + 5) * 6) + .07 * sin(a * 7 + h(q + 6) * 6));
    const lf = (t, a) => cut(a) * t ** 3 + (top + .07 * sin(a * 3 + t * 5 + q)) * (1 - t * t), ys = (x, z, t, a) => H(x, z) + lf(t, a), P = [0, .3, .62, .86, 1].map(t => Array.from({ length: n }, (_, j) => { const a = j / n * T2, r = rad(a) * t * (1 - .16 * t * t * hash(j, q, s.i + 9)), x = cx + sin(a) * r, z = cz + cos(a) * r; return [x - X, ys(x, z, t, a), z - Z]; }));
    far.at(X, 0, Z); skin(far, P, true, (i, j) => tint(mix(GRAN, GREY, hash(i * 7 + (j >> 1), q, s.i) * .6 + .3), .93 + .05 * hash(i, j, q)));
    skin(far, [P[4], P[4].map(p => [p[0] * 1.004, H(X + p[0], Z + p[2]) - .5, p[2] * 1.004])], true, (i, j) => tint(GREY, .62 + .16 * hash(j, q, 4)));
    sheets.push((x, z) => { const d = hypot(x - cx, z - cz), a = atan2(x - cx, z - cz) + (x < cx ? T2 : 0), t = d / rad(a); return t < .95 ? max(0, lf(t, a)) : 0; });
    // dark joints and lichen on the sheet
    near.at(X, 0, Z).mark(0);
    for (let k = 0; k < 7; k++) { const a = h(q * 20 + k + 200) * T2, d = h(q * 20 + k + 220) * .7, x = cx + sin(a) * rad(a) * d, z = cz + cos(a) * rad(a) * d, r = .12 + .3 * h(q * 20 + k + 240), m = 7, pt = i => { const b = i / m * T2, e = r * (.6 + .6 * hash(k * 9 + i % m, q, 5)), u = x + sin(b) * e, v = z + cos(b) * e * .7; return [u - X, H(u, v) + lift(u, v) + .016, v - Z]; }, o = [x - X, H(x, z) + lift(x, z) + .02, z - Z], cc = k % 3 ? mix(LICH, GREY, .3 + .3 * h(k)) : mix(GREY, DARK, .4); if (d + r / r0 > .85) continue; for (let i = 0; i < m; i++) near.tri(o, pt(i), pt(i + 1), cc, [[0, 1, 0], [0, 1, 0], [0, 1, 0]]); }
    yield;
  }
  if (sheet) for (let k = 0; k < 6; k++) { // joints: long thin cracks across the bare rock, in two main directions
    let a = h(560) * 3 + (k & 1) * 1.35 + (h(k + 561) - .5) * .4, x = X + (h(k + 570) - .5) * sheet, z = Z + (h(k + 580) - .5) * sheet, q = null; near.at(X, 0, Z);
    for (let i = 0; i < 9; i++) { const l = lift(x, z), w = .008 + .014 * hash(k, i, s.i), P = l > .06 && [[-1, w], [1, w]].map(([e, r]) => [x + cos(a) * e * r - X, H(x, z) + l + .014, z - sin(a) * e * r - Z]); if (P && q) near.quad(q[0], q[1], P[1], P[0], [.4, .38, .345], [0, 0, 0, 0].map(() => [0, 1, 0])).quad(P[0], P[1], q[1], q[0], [.4, .38, .345], [0, 0, 0, 0].map(() => [0, 1, 0])); q = P; a += (hash(i, k, 5) - .5) * .5; x += sin(a) * sheet * .09; z += cos(a) * sheet * .09; }
  }
  const gy = (u, v) => { const [x, z] = at(u, v); return H(x, z) + lift(x, z); };
  // rock pile
  let top = null; const put = function* (u, v, rx, ry, rz, yaw, seed, base, opt = {}) {
    const [x, z] = at(u, v), r = min(rx, rz) * .7; if (!opt.on && env.road(x, z, max(rx, rz) * .8)) return null; yield;
    const lo = low(u, v, max(rx, rz) * .85) - .15, y = opt.y ?? lo + ry * .62, B = block(far, x, y, z, rx, ry, rz, yaw + fy, seed, base, opt); B.col = base; B.u = u; B.v = v; weather(near, B, seed); if (!opt.y && ry > .45) out.solid(x, z, r, B.top); yield; return B;
  };
  if (c.tor) {
    const t = c.tor, sd = s.i * 17 + 5;
    if (t > 1.4) { // stepped pile: broad foot blocks, the top block leaning on them
      const w = .75 + t * .28; top = yield* put(0, -1.2, w, t * .62, w * .85, h(31) - .5, sd, GRAN, { rows: 7, sides: 13 });
      const m = min(6, 3 + floor(t)); for (let i = 0; i < m; i++) { const a = (i / m) * T2 + .5 + h(i + 32) * .7, d = w * (1.05 + .35 * h(i + 42)), k = .45 + .4 * h(i + 52), front = cos(a) > .5; yield* put(sin(a) * d, -1.2 + cos(a) * d * .95, w * k * 1.1, t * k * (front ? .22 : .46), w * k * .9, h(i + 62) * 3, sd + i + 1, i % 2 ? GREY : GRAN); }
    } else for (let i = 0; i < 4; i++) yield* put((i - 1.5) * 1.3, -1.6 - h(i + 32), .8 + .3 * h(i + 33), t * (.4 + .3 * h(i + 34)), .7, h(i + 35) * 3, sd + i, i % 2 ? GREY : GRAN);
  }
  if (c.hat) { // one great block resting on low ones
    const t = c.hat, sd = s.i * 17 + 5, f = min(low(0, -1.5, 1), g(0, -1.5)); for (const [i, u, v] of [[0, -.3, -.12], [1, .32, .02], [2, .02, .25]]) yield* put(u * t, -1.5 + v * t, t * .3, t * .24, t * .26, h(i + 30) * 3, sd + i, GREY);
    const [x, z] = at(0, -1.5), y = f + t * .66; top = block(far, x, y, z, t * .56, t * .37, t * .47, fy + h(38) * .5 - .2, sd + 9, GRAN, { rows: 7, sides: 13, p: 18, lean: .1 }); top.col = GRAN; weather(near, top, sd + 9); out.solid(x, z, t * .4, top.top); yield;
  }
  // half buried blocks along the edge of the bare rock
  if (sheet) for (let i = 0; i < 5; i++) { const a = h(i + 500) * T2, d = sheet * (.72 + .3 * h(i + 510)), k = .35 + .55 * h(i + 520), u = sin(a) * d, v = cos(a) * d; if (v > 1.2 && abs(u) < 3.4) continue; yield* put(u, v, k * 1.25, k * .62, k, h(i + 530) * 6, s.i * 50 + i + 11, i % 2 ? GREY : GRAN, { sides: 9, rows: 4 }); }
  // loose stones and dry grass at the foot
  if (!c.heli) for (let i = 0; i < (sheet ? 16 : 7); i++) { const a = h(i + 300) * T2, d = (sheet || 3) * (.55 + .6 * h(i + 320)), u = sin(a) * d, v = cos(a) * d, r = .1 + .32 * h(i + 340) ** 2, [x, z] = at(u, v); if (hypot(u, v + 1.2) < 2.2) continue; near.at(x, gy(u, v), z, h(i) * 6).rock(0, 0, 0, r * 1.3, r * .8, r, tint(i % 3 ? GREY : GRAN, .85 + .2 * h(i + 350)), { seed: s.i * 40 + i, rough: .35, sunk: .35, sides: 6, rows: 2 }); }
  far.skin(); near.skin();
  if (!c.heli) for (let i = 0; i < 22; i++) { const a = h(i + 400) * T2, d = (sheet || 2.5) * (.9 + .35 * h(i + 430)), u = sin(a) * d, v = cos(a) * d, [x, z] = at(u, v); near.at(x, H(x, z) + lift(x, z) - .02, z); for (let k = 0; k < 4; k++) near.blade((hash(i, k, 1) - .5) * .16, 0, (hash(i, k, 2) - .5) * .16, .16 + .3 * hash(i, k, 3), .022, hash(i, k, 4) * 6, .1 + .1 * hash(i, k, 5), env.bare ? tint([.52, .45, .31], .8 + .4 * hash(i, k, 6)) : tint([.36, .43, .2], .8 + .4 * hash(i, k, 6))); }
  yield;
  // name stone
  if (c.stone) {
    const p = (yield* spot([[1.9, 1.6], [-1.9, 1.6], [0, 2.4], [2.6, .6], [-2.6, .6], [3.4, 2]], .5)) || [1.9, 1.6], [x, z] = at(...p), y = gy(...p), a = fy + (h(70) - .5) * .3, nx = sin(a), nz = cos(a), [t1, t2] = c.stone, sh = c.shape || 'n';
    far.skin('stone').at(x, y, z, a); let d = .3, ty = .3, hw = .4, th = .22;
    if (sh === 'c') { const lo = low(...p, .5) - y; far.box(0, lo - .1, 0, 1.0, .28 - lo, .6, STONE, { taper: .96, top: tint(STONE, 1.06) }); far.at(x, y + .16, z, a); plate(far, [[-.33, 0], [.33, 0], [.335, 1.2], [.27, 1.33], [.1, 1.4], [-.1, 1.4], [-.27, 1.33], [-.335, 1.2]], d = .24, [.63, .62, .6], .02); const cs = [...t1]; ty = .97; const ch = min(.27, .8 / cs.length); cs.forEach((q, i) => out.text(q, x + nx * (d / 2 + .012), z + nz * (d / 2 + .012), nx, nz, ch * .46, y + .16 + ty - i * ch * 1.08, ch * .92, INK)); out.text(t2, x + nx * (d / 2 + .012), z + nz * (d / 2 + .012), nx, nz, .24, y + .27, .12, INK); }
    else { const w = sh === 'b' ? .78 : .5 + .05 * t1.length, hi = sh === 'b' ? 1.35 : .92; const L = [[-w, -.35], [w * .96, -.35], [w * 1.02, hi * .35], [w * .86, hi * .72], [w * .45, hi * .97], [-w * .1, hi], [-w * .62, hi * .84], [-w * .97, hi * .45]].map(([q, r], i) => [q + (h(i + 80) - .5) * .09, r + (i > 1 ? (h(i + 90) - .5) * .08 : 0)]); plate(far, L, d = sh === 'b' ? .55 : .38, [.61, .595, .56], .07); hw = w * .66; th = min(hi * .34, hw * 2 / t1.length * 1.02); out.text(t1, x + nx * (d / 2 + .012), z + nz * (d / 2 + .012), nx, nz, hw, y + hi * .4, th, INK); out.text(t2, x + nx * (d / 2 + .012), z + nz * (d / 2 + .012), nx, nz, min(hw * .7, t2.length * th * .3), y + hi * .16, th * .56, INK); for (let i = 0; i < 5; i++) near.at(x, y, z, a).rock((i - 2) * w * .5, 0, .1 + .2 * h(i + 95), .16, .1, .14, tint(GREY, .8 + .2 * h(i)), { seed: i + s.i, sides: 6, rows: 2, sunk: .4 }); }
    far.skin();
    out.solid(x, z, .4, y + 1.2); yield;
  }
  // park sign: dark board on two posts
  if (c.post) {
    const p = (yield* spot(c.heli ? [[6.6, 1], [-6.6, 1], [1, 7], [1, -7]] : [[2, 1.8], [-2, 1.8], [0, 2.8], [3, 1], [-3, 1], [3.4, 3], [-3.4, 3]], .4)) || [2, 1.8], [x, z] = at(...p), y = min(gy(p[0] - .4, p[1]), gy(p[0] + .4, p[1])), a = fy + (h(71) - .5) * .4, nx = sin(a), nz = cos(a), [t1, t2] = c.post, w = max(.42, t1.length * .095 + .1);
    far.at(x, y, z, a); for (const e of [-1, 1]) far.box(e * (w + .05), -.3, 0, .1, 1.75, .1, WOOD, { top: tint(WOOD, .8) }); far.box(0, .82, 0, w * 2, .5, .05, tint(WOOD, .82), { bottom: true });
    out.text(t1, x + nx * .036, z + nz * .036, nx, nz, w * .8, y + 1.06, .2, [.93, .92, .86]); out.text(t2, x + nx * .036, z + nz * .036, nx, nz, .17, y + .88, .12, [.93, .92, .86]); out.solid(x, z, .25, y + 1.4); yield;
  }
  if (c.flag) {
    const B = top, x = B ? B.x : X, z = B ? B.z : Z, y = B ? B.top - .06 : gy(0, 0), a = 2.2 + h(77) * .8, P = 4.2 + c.flag * .6;
    far.at(x, y, z).bar([0, 0, 0], [0, P, 0], .034, .026, 7, [.74, .76, .77]); far.rock(0, P, 0, .055, .055, .055, [.75, .6, .25], { rough: 0, sunk: .1, sides: 7, rows: 3, smooth: true }); near.at(x, y, z).box(0, -.05, 0, .3, .08, .3, [.5, .5, .49]).bar([0, 0, 0], [0, .35, 0], .055, .055, 8, [.55, .56, .56]);
    if (B) for (let i = 0; i < 3; i++) { const b = i / 3 * T2 + .6, q = B.on(b - B.yaw, .95)[0], e = [cos(B.yaw) * q[0] + sin(B.yaw) * q[2], q[1] + B.y - y, -sin(B.yaw) * q[0] + cos(B.yaw) * q[2]]; near.bar([0, 1.7, 0], e, .007, .007, 3, [.4, .4, .4]); }
    flag(far, near, x + cos(a) * .035, y + P - .12, z - sin(a) * .035, a, c.flag, s.i); yield;
  }
  if (c.stele && top) { // copy of the stele of King Jinheung: two steps, the slab, its cap lost
    const { x, z } = top, y = top.top - .12; far.at(x, y, z, fy + .1).box(0, 0, 0, 1.35, .2, .8, STONE).box(0, .2, 0, 1.08, .16, .56, tint(STONE, 1.04)); far.at(x, y + .36, z, fy + .1); plate(far, [[-.35, 0], [.35, 0], [.35, 1.5], [.29, 1.52], [.29, 1.56], [-.29, 1.56], [-.29, 1.52], [-.35, 1.5]], .16, [.57, .56, .53], .008); for (let i = 0; i < 10; i++) for (let k = 0; k < 9; k++) if (hash(i, k, 6) > .16) near.at(x, y + .36, z, fy + .1).quad([-.3 + i * .062, .3 + k * .125, .083], [-.27 + i * .062, .3 + k * .125, .083], [-.27 + i * .062, .37 + k * .125, .083], [-.3 + i * .062, .37 + k * .125, .083], [.44, .43, .41]); yield;
  }
  // survey point: a small granite post in a concrete frame and its notice
  if (c.tri) {
    const p = (yield* spot([[-2.4, 2.4], [2.4, 3], [-3.6, .6], [3.8, 1], [-1, 4], [1, 4.6]], .4)); if (p) { const [x, z] = at(...p), y = gy(...p), a = fy + .2; near.at(x, y, z, a).box(0, -.2, 0, .62, .25, .62, CONC, { top: tint(CONC, 1.05) }).box(0, .05, 0, .15, .1, .15, [.7, .69, .66]).mark(1).box(0, .151, 0, .1, .002, .012, INK).box(0, .151, 0, .012, .002, .1, INK).mark(); near.at(x, y, z, a).bar([.42, -.2, -.2], [.42, .75, -.2], .02, .02, 6, STEEL).box(.42, .55, -.175, .34, .24, .015, [.87, .88, .86], { bottom: true }); const nx = sin(a), nz = cos(a), sx = x + cos(a) * .42 + nx * -.158, sz = z - sin(a) * .42 + nz * -.158; out.text('삼각점', sx, sz, nx, nz, .13, y + .64, .1, [.1, .2, .5]); } yield;
  }
  // cable rail over the rock on the way up: steel posts drilled into the rock, two wire ropes that sag
  if (c.rail) {
    const P = [], sd = h(75) > .5 ? 1 : -1; for (let i = 0; i < c.rail; i++) { const v = 2.6 + i * 2.1, u = sd * (3 + sin(i * .5 + h(76) * 6) * .5), [x, z] = at(u, v); if (i % 2) yield; if (env.cover(x, z) === 3) break; P.push([x, H(x, z) + lift(x, z), z]); }
    P.forEach(([x, y, z], i) => { far.at(x, y, z).bar([0, -.3, 0], [(hash(i, s.i) - .5) * .06, 1.02, 0], .024, .024, 6, STEEL, 1); near.at(x, y, z).bar([0, 0, 0], [0, .03, 0], .06, .06, 7, [.42, .4, .37], 1); if (i % 2) out.solid(x, z, .06, y + 1); });
    for (let i = 0; i + 1 < P.length; i++) for (const [e, w] of [[.96, .012], [.52, .009]]) { const A = P[i], B = P[i + 1], q = t => [A[0] + (B[0] - A[0]) * t - A[0], A[1] + (B[1] - A[1]) * t + e - .2 * t * (1 - t) - A[1], A[2] + (B[2] - A[2]) * t - A[2]]; near.at(...A); for (let k = 0; k < 3; k++) near.bar(q(k / 3), q((k + 1) / 3), w, w, 4, [.47, .48, .49]); }
    yield;
  }
  // cairn: rounded cone of field stones
  if (c.cairn) {
    const H0 = c.cairn, p = H0 > 2 ? [0, 0] : yield* spot([[-3.2, .8], [3.6, -.4], [-3.4, -2], [4.2, 2], [-4.6, 2.4]], H0 * .5); if (p) {
      const [x, z] = at(...p), y = low(...p, H0 * .4) - .1, r0 = H0 * .46, rr = t => r0 * (1 - t * .78) * (1 - .1 * sin(t * 7)), m = floor(H0 * 4.6) + 2; far.at(x, y, z); skin(far, [0, .35, .7, 1].map(t => Array.from({ length: 9 }, (_, j) => [sin(j / 9 * T2) * rr(t) * .84, t * H0, cos(j / 9 * T2) * rr(t) * .84])).reverse(), true, () => [.33, .32, .3]);
      for (let i = 0; i <= m; i++) { const t = i / m, r = rr(t) * .86, sz = H0 / m * .72, n = max(3, floor(T2 * r / (sz * 1.7))); for (let j = 0; j < n; j++) { const a = (j + (i & 1) * .5 + hash(i, j, 8) * .4) / n * T2, k = .8 + .45 * hash(i, j, s.i), cc = tint(mix(GRAN, GREY, hash(j, i, 2)), .72 + .34 * hash(i, j, 4)); (H0 > 2 ? far : near).at(x + sin(a) * r, y + t * H0 * .97 + (hash(i, j, 6) - .5) * sz * .3, z + cos(a) * r, a + (hash(i, j, 5) - .5) * .7).box(0, -sz * .5, 0, sz * 1.75 * k, sz * (.95 + .4 * hash(j, i, 7)), sz * (1.5 + .5 * hash(i, j, 11)), cc, { taper: .8 + .16 * hash(i, j, 12), top: tint(cc, 1.08) }); } yield; }
      near.at(x, y + H0, z).rock(0, 0, 0, .09, .16, .08, GRAN, { seed: 5, sunk: .1, sides: 6 }); out.solid(x, z, r0 * .8, y + H0);
    }
  }
  // beacon mound: a round chimney of coursed stone on a low walled platform, fire mouth at the foot
  if (c.beacon) for (let q = 0; q < c.beacon; q++) {
    const k = c.bh || 1, u = c.beacon > 1 ? (q - .5) * 5.4 * k : 0, v = c.beacon > 1 ? -1 : 0, [x, z] = at(u, v), rp = 2.1 * k, y0 = min(low(u, v, rp), low(u, v, rp * .7)) - .2, yp = max(low(u, v, rp), g(u, v), g(u - rp, v), g(u + rp, v), g(u, v - rp), g(u, v + rp)) + .45 * k, Hb = 2.7 * k, rad = t => k * (1.32 - .5 * t - .1 * sin(t * PI)), n = 18, crs2 = 9;
    const wall = (r0, r1, a, b, m, sh, w0) => { far.at(x, 0, z, fy); const L = Array.from({ length: m }, (_, j) => (j + (sh & 1) * .5 + (hash(j, sh, 3) - .5) * .3) / m * T2); for (let j = 0; j < m; j++) { const p0 = L[j], p1 = j + 1 < m ? L[j + 1] : L[0] + T2, gap = .008, pt = (t, r, y) => [sin(t) * r, y, cos(t) * r], cc = tint(mix(STONE, GRAN, hash(j, sh, w0) * .8), .74 + .32 * hash(sh, j, 9 + w0)), bul = .02 * hash(j, sh, 5); far.quad(pt(p0 + gap, r0 + bul, a + .012), pt(p1 - gap, r0 + bul, a + .012), pt(p1 - gap, r1 + bul, b - .012), pt(p0 + gap, r1 + bul, b - .012), cc); } };
    const core = (r0, r1, a, b) => { far.at(x, 0, z, fy); skin(far, [Array.from({ length: n }, (_, j) => [sin(j / n * T2) * r1, b, cos(j / n * T2) * r1]), Array.from({ length: n }, (_, j) => [sin(j / n * T2) * r0, a, cos(j / n * T2) * r0])], true, () => [.3, .29, .27]); };
    core(rp * .95, rp * .95, y0, yp); const pc = max(2, Math.round((yp - y0) / (.3 * k))); for (let i = 0; i < pc; i++) wall(rp, rp * .995, y0 + (yp - y0) * i / pc, y0 + (yp - y0) * (i + 1) / pc, 20, i, 1); yield;
    far.at(x, 0, z, fy); for (let j = 0; j < n; j++) { const a = j / n * T2, b = (j + 1) / n * T2, P = (t, r) => [sin(t) * r, yp, cos(t) * r]; far.quad(P(a, rp * .995), P(b, rp * .995), P(b, rad(0) * .9), P(a, rad(0) * .9), tint(GRAN, .85 + .12 * hash(j, 1, 1))); }
    for (let i = 0; i < 3; i++) core(rad(i / 3) * .93, rad((i + 1) / 3) * .93, yp + Hb * i / 3, yp + Hb * (i + 1) / 3); for (let i = 0; i < crs2; i++) wall(rad(i / crs2), rad((i + 1) / crs2), yp + Hb * i / crs2, yp + Hb * (i + 1) / crs2, 13 - (i >> 1), i, 2); yield;
    far.at(x, 0, z, fy); const r1 = rad(1) + .05 * k, yt = yp + Hb - .03; for (let j = 0; j < n; j++) { const a = j / n * T2, b = (j + 1) / n * T2, P = (t, r, y) => [sin(t) * r, y, cos(t) * r], cc = tint(STONE, .9 + .15 * hash(j, 6, 6)); far.quad(P(a, r1, yt), P(b, r1, yt), P(b, r1, yt + .16 * k), P(a, r1, yt + .16 * k), cc); far.quad(P(a, r1, yt + .16 * k), P(b, r1, yt + .16 * k), P(b, r1 * .62, yt + .16 * k), P(a, r1 * .62, yt + .16 * k), tint(cc, 1.05)); far.quad(P(b, r1 * .62, yt - .1), P(a, r1 * .62, yt - .1), P(a, r1 * .62, yt + .16 * k), P(b, r1 * .62, yt + .16 * k), [.14, .13, .12]); far.tri([0, yt - .1, 0], P(a, r1 * .62, yt - .1), P(b, r1 * .62, yt - .1), [.06, .06, .06]); }
    const m = rad(0) - .08 * k; far.box(0, yp, m, .62 * k, .74 * k, .3 * k, tint(STONE, 1.02)); far.quad([-.2 * k, yp + .04, m + .165 * k], [.2 * k, yp + .04, m + .105 * k], [.2 * k, yp + .54 * k, m + .165 * k], [-.2 * k, yp + .54 * k, m + .165 * k], [.05, .05, .05]);
    out.solid(x, z, rp * .82, yp + Hb); yield;
  }
  if (c.heli) { // helipad: worn concrete blocks, white ring and H
    const p = yield* spot([[0, 0], [0, 9], [0, -9], [10, 0], [-10, 0], [8, 8], [-8, 8], [8, -8], [-8, -8], [0, 15], [0, -15], [15, 0], [-15, 0]].map(([u, v]) => [u + (c.beacon ? 12 : 0), v]), 5.4); if (p) {
      const [x, z] = at(...p), Rr = 5.2, y = (u, v) => H(x + u, z + v) + .09, n = 28, W = [.8, .8, .77]; far.at(x, 0, z).mark(1);
      const cell = (P, col) => { const Q = P.map(([u, v]) => [u, y(u, v) + (col === W ? .02 : 0), v]); far.quad(Q[0], Q[1], Q[2], Q[3], col, Q.map(() => [0, 1, 0])); }, pol = (a, r) => [sin(a) * r, cos(a) * r];
      const rg = [0, 1.3, 2.6, 3.6, 3.95, 4.6, Rr]; for (let i = 0; i + 1 < rg.length; i++) for (let j = 0; j < n; j++) { const a = j / n * T2, b = (j + 1) / n * T2, ring = i === 3; const q = [pol(a, rg[i]), pol(a, rg[i + 1]), pol(b, rg[i + 1]), pol(b, rg[i])]; const cc = ring ? tint(W, .86 + .14 * hash(j, i, 2)) : tint(CONC, .8 + .12 * hash(i, j >> 1, 5)); far.quad(...q.map(([u, v]) => [u, y(u, v), v]), cc, q.map(() => [0, 1, 0])); }
      for (let j = 0; j < n; j++) { const a = j / n * T2, b = (j + 1) / n * T2, A = pol(a, Rr), B = pol(b, Rr); far.quad([A[0], y(...A) - .3, A[1]], [B[0], y(...B) - .3, B[1]], [B[0], y(...B), B[1]], [A[0], y(...A), A[1]], tint(CONC, .8)); }
      const a = fy, bar = (u0, v0, u1, v1, m) => { for (let i = 0; i < m; i++) { const f = t => { const v = v0 + (v1 - v0) * t; return v; }, P = [[u0, f(i / m)], [u0, f((i + 1) / m)], [u1, f((i + 1) / m)], [u1, f(i / m)]].map(([u, v]) => [cos(a) * u + sin(a) * v, -sin(a) * u + cos(a) * v]); cell(P, W); } }; bar(-1.35, -1.8, -.85, 1.8, 4); bar(.85, -1.8, 1.35, 1.8, 4); bar(-.85, -.25, .85, .25, 1); far.mark();
    } yield;
  }
  if (c.booth) { // forest fire watch post: small panel cabin with windows all round
    const p = yield* spot([[5, -2], [-5, -2], [6, 3], [-6, 3], [0, -6], [8, 0], [-8, 0]], 1.4); if (p) {
      const [x, z] = at(...p), lo = low(...p, 1.1), y = max(g(...p), g(p[0] + 1, p[1]), g(p[0] - 1, p[1]), g(p[0], p[1] + 1), g(p[0], p[1] - 1)) + .12, a = fy, V = [.83, .84, .8], GR = [.2, .36, .27]; far.at(x, 0, z, a).box(0, lo - .2, 0, 2.3, y - lo + .2, 2.3, CONC).box(0, y, 0, 1.96, .95, 1.96, V).box(0, y + .95, 0, 1.86, .85, 1.86, [.16, .2, .22]).box(0, y + 1.8, 0, 1.96, .35, 1.96, V).box(0, y + 2.15, 0, 2.3, .1, 2.3, GR, { bottom: true });
      for (const e of [-1, 1]) for (const f of [-1, 1]) far.box(e * .95, y + .95, f * .95, .08, .85, .08, V); for (const q of [0, 1, 2, 3]) far.at(x, 0, z, a + q * PI / 2).box(0, y + .95, .96, .05, .85, .05, V).box(0, y + .92, .97, 1.96, .06, .07, GR); far.at(x, 0, z, a + PI / 2).box(-.3, y, .985, .72, 1.75, .03, GR).box(-.02, y + .85, 1.01, .03, .14, .04, STEEL);
      out.text('산불감시초소', x + sin(a) * .995, z + cos(a) * .995, sin(a), cos(a), .72, y + 1.86, .2, GR); out.text('산불조심', x + sin(a) * .995, z + cos(a) * .995, sin(a), cos(a), .6, y + .45, .28, [.75, .13, .1]); out.solid(x, z, 1.1, y + 2.2);
    } yield;
  }
  if (c.pav) { // eight sided view pavilion: stone foot, round timber posts, bracket band, tiled roof with raised hips
    const p = yield* spot([[0, -13], [12, -6], [-12, -6], [13, 5], [-13, 5], [0, 15], [16, -14], [-16, -14]], 3.6); if (p) {
      const [x, z] = at(...p), r = 2.6, lo = min(low(...p, 3), low(...p, 2)), y = max(g(...p), g(p[0] + 2.8, p[1]), g(p[0] - 2.8, p[1]), g(p[0], p[1] + 2.8), g(p[0], p[1] - 2.8)) + .4, P = (i, q, h) => { const a = (i + .5) / 8 * T2; return [sin(a) * q, h, cos(a) * q]; }, oct = q => Array.from({ length: 8 }, (_, i) => { const v = P(i, q, 0); return [v[0], v[2]]; }), RED = [.36, .18, .13], GRN = [.16, .33, .27], TIL = [.24, .245, .255];
      near.at(x, 0, z, fy); far.at(x, 0, z, fy).slab(oct(3.2), lo - .2, y, tint(STONE, .9), { top: STONE }).slab(oct(2.9), y, y + .14, tint(WOOD, 1.25), { top: [.45, .34, .24] }); yield;
      for (let i = 0; i < 8; i++) { const a = P(i, r, y + .1), b = P(i, r, y + 2.75), c1 = P(i + 1, r, 0); far.bar(a, b, .13, .12, 8, RED); far.bar([a[0], y + 2.6, a[2]], [c1[0], y + 2.6, c1[2]], .11, .11, 4, GRN); near.bar([a[0], y + 2.28, a[2]], [c1[0], y + 2.28, c1[2]], .05, .05, 4, RED); if (i !== 7) { for (const e of [.38, .62]) near.bar([a[0], y + e, a[2]], [c1[0], y + e, c1[2]], .035, .035, 5, RED); for (let k = 1; k < 5; k++) { const t = k / 5, u = a[0] + (c1[0] - a[0]) * t, w = a[2] + (c1[2] - a[2]) * t; near.box(u, y + .38, w, .04, .24, .04, RED); } } out.solid(...(q => [x + cos(fy) * q[0] + sin(fy) * q[2], z - sin(fy) * q[0] + cos(fy) * q[2]])(a), .13, y + 2.7); }
      yield; near.at(x, 0, z, fy); const ev = 3.75, prof = [[.16, 4.7], [.9, 4.12], [1.9, 3.55], [2.9, 3.14], [ev, 2.92]];
      for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) { const [q0, h0] = prof[k], [q1, h1] = prof[k + 1], up = q => .22 * (q / ev) ** 4, m = 6; for (let j = 0; j < m; j++) { const at2 = (q, hh, t) => { const a = P(i, q, 0), b = P(i + 1, q, 0), e = abs(t - .5) * 2; return [a[0] + (b[0] - a[0]) * t, y + hh + up(q) * e * e, a[2] + (b[2] - a[2]) * t]; }, t0 = j / m, t1 = (j + 1) / m; far.quad(at2(q1, h1, t0), at2(q1, h1, t1), at2(q0, h0, t1), at2(q0, h0, t0), tint(TIL, j % 2 ? 1.12 : .86)); if (k === 3) { far.quad(at2(r - .1, 2.74, t1), at2(q1, h1 - .1, t1), at2(q1, h1 - .1, t0), at2(r - .1, 2.74, t0), j % 2 ? GRN : [.36, .2, .15]); far.quad(at2(q1, h1 - .1, t0), at2(q1, h1 - .1, t1), at2(q1, h1, t1), at2(q1, h1, t0), tint(TIL, .7)); } } }
      yield; for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) { const [q0, h0] = prof[k], [q1, h1] = prof[k + 1], a = P(i, q1, y + h1 + .22 * (q1 / ev) ** 4 + .04), b = P(i, q0, y + h0 + .06); far.bar(a, b, .09, .08, 5, tint(TIL, 1.2), 0); } far.bar([0, y + 4.6, 0], [0, y + 5, 0], .24, .16, 8, tint(TIL, 1.1), 1).bar([0, y + 5, 0], [0, y + 5.35, 0], .13, .03, 7, tint(STONE, .9));
    }
  }
}
