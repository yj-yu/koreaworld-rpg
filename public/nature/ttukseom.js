// Ttukseom Hangang Park: the outdoor pool yard with the snow sled hill of the winter, the climbing wall and the rose garden.
// Sourced: outlines of the yard, pools, showers, kiosk, wall and garden from OpenStreetMap (public/data/nature/ttukseom.json, ODbL). The sled hill stands in the
//   pool yard; winter 2026-27: 31 December to 14 February, 9:00 to 17:00, slopes closed 12:00 to 13:00, 6,000 won (hangang.seoul.go.kr mid=506, read
//   2026-12-24). The large slope was 80 m long and the small one 30 m in 2025-26 (mediahub.seoul.go.kr/archives/2016665). Pool 2026: 19 June to 30 August.
//   The climbing wall is free, 8:00 to 22:00, with a form to fill in (hangang.seoul.go.kr mid=516). A rose garden lies upstream of the pool (archives/46661):
//   its outline, the square shaped like a cross and the fountain in the middle are OpenStreetMap ways, a tunnel of climbing roses stands there (brunch.co.kr/@ziihiion/44).
//   The climbing wall is 15 m high with five faces (kns.tv 52279).
// ESTIMATES: height (8 m) and shape of the hill and where in the yard it stands, bumps, ice and loose snow, tents, facets, colours
//   and holds of the wall, rows of roses, place and shape of the tunnel, all colours. The ground of the yard is levelled by scripts/fit-ttukseom.mjs.
import { hash, tint } from './kit.js';
export const id = 'ttukseom', R = 260, FINE = 70;
const { sin, cos, PI, hypot, min, max, atan2, floor, round, abs } = Math;
const SNOW = [.84, .87, .91], WHITE = [.84, .85, .84], ZINC = [.6, .62, .63], IRON = [.25, .26, .28], BLUE = [.16, .36, .62], RED = [.72, .18, .15], YELLOW = [.88, .67, .14], INK = [.08, .1, .14], WOOD = [.5, .38, .27], PAVE = [.56, .55, .52], AQUA = [.36, .62, .72];

// ---- frames: a place [x, z], the way +x runs and the way +z runs. at(a, b) gives the place of a metres along and b across
const frame = (x, z, ax, az) => { const l = hypot(ax, az), c = ax / l, s = az / l; return { x, z, c, s, yaw: atan2(-s, c), at: (a, b) => [x + c * a - s * b, z + s * a + c * b] }; };
// the sled hill: a runs down the slope from the start line (west, towards the J-Bug), b to the rider's right (north)
const YARD = frame(7822.3, 4004.4, 171.2, 64.8), HILL0 = YARD.at(112, 84);
export const HILL = { ...frame(HILL0[0], HILL0[1], -171.2, -64.8), len: 80, hw: 8.5, top: 8, finish: 62, mats: 66, stairs: { b: 10.6, hw: 1.4, foot: 40 }, back: -6.5 };
const bump = (s, m, l, h) => (abs(s - m) < l / 2 ? h * (.5 + .5 * cos((s - m) / l * 2 * PI)) : 0);
/** height of the slope above the yard, s metres down from the start line */
export function hillH(s) {
  if (s <= 0) return HILL.top; const t = s / 56, main = s < 56 ? max(.12, HILL.top * (1 - t) ** 1.7) : .12;
  return main + bump(s, 21, 5.4, .46) + bump(s, 39, 5.4, .44) + (s > 71 ? min(1.3, ((s - 71) / 8) ** 2 * 1.3) : 0);
}
export const stairH = s => { const f = HILL.stairs.foot; return s <= 0 ? HILL.top : s >= f ? 0 : HILL.top * (1 - s / f); };
// [metres down, metres to the right]. Ice is polished and quick, loose snow brakes
export const ICE = [[8, -4], [8, 5], [16, .4], [27, -5], [27, 3.4], [35, -1.4], [35, 6], [45, -5.4], [45, 2], [54, -.6], [54, 5.4]], ICE_L = 5, ICE_W = 1.8;
export const LOOSE = [[13, -2], [13, 3.4], [22, -2.6], [22, 6], [31, 1.2], [31, -6], [40, -3.4], [40, 4], [50, -2.4], [50, 2.6], [58, -4.4], [58, 2.6]], LOOSE_R = 1;
export const BOOTH = HILL.at(39, 21), RACK = HILL.at(43, 14.5);

// ---- the climbing wall: a along the foot, b out of the face towards the river
export const WALL = frame(7443.1, 3799.2, 21.6, 6.9);
// facets: from, to along the wall, depth of the foot, height, and how far the face leans out at a height
export const FACETS = [
  { a0: 0, a1: 5.8, b: 11.7, top: 15, lean: () => 0 },
  { a0: 5.8, a1: 11.6, b: 11.7, top: 15, lean: h => (h < 4 ? 0 : min(2, (h - 4) * .3)) },
  { a0: 12.7, a1: 23, b: 4.4, top: 12, lean: h => (h > 8 ? min(.5, (h - 8) * .2) : 0) },
];
// routes: facet, colour, holds [a, height, size 0..1]. Big holds rest the hands
export const ROUTES = [
  { id: 'easy', f: 2, col: [.93, .74, .1], n: 21, a: 17.6, sway: .85, size: [.72, 1], step: .42 },
  { id: 'mid', f: 0, col: [.12, .42, .85], n: 25, a: 2.9, sway: .8, size: [.42, .8], step: .47 },
  { id: 'hard', f: 1, col: [.86, .14, .16], n: 24, a: 8.7, sway: .9, size: [.2, .55], step: .485 },
].map((r, i) => {
  const holds = [[r.a - .22, 1.55, 1], [r.a + .22, 1.6, 1]];
  for (let k = 0; k < r.n; k++) { const rest = k % 8 === 7, side = k & 1 ? 1 : -1, w = r.sway * sin(k * .42 + i * 2); holds.push([r.a + w + side * .24 + (hash(k, i, 3) - .5) * .16, 1.95 + k * r.step + (hash(k, i, 4) - .5) * .1, rest ? 1 : r.size[0] + (r.size[1] - r.size[0]) * hash(k, i, 5)]); if (k % 5 === 2) holds.push([r.a + w - side * .62, 2.05 + k * r.step, .9]); }
  return { ...r, holds: holds.sort((p, q) => p[1] - q[1]), top: 1.95 + (r.n - 1) * r.step };
});
export const facePoint = (f, a, h, out = 0) => { const F = FACETS[f], [x, z] = WALL.at(a, F.b + F.lean(h) + out); return [x, h, z]; };

// ---- seasons. Months and days in Korea, md = month * 100 + day
export const korea = (t = Date.now()) => { const d = new Date(t + 324e5); return { y: d.getUTCFullYear(), md: (d.getUTCMonth() + 1) * 100 + d.getUTCDate() }; };
export const within = (md, a, b) => { const p = a[0] * 100 + a[1], q = b[0] * 100 + b[1]; return p <= q ? md >= p && md <= q : md >= p || md <= q; };
export const hillStands = (D, md) => within(md, D.sled.stands, D.sled.gone);

export async function load(env) { return env.json('nature/ttukseom.json'); }
const mid = P => { let x = 0, z = 0; for (const p of P) { x += p[0] / P.length; z += p[1] / P.length; } return [x, z]; };
let list = null, was = '';
export function sites(D, x, z, r) {
  const md = korea().md, hill = hillStands(D, md), swim = within(md, D.swim.open, D.swim.close), key = hill + ',' + swim;
  if (!list || was !== key) {
    was = key; const S = (k, p, rad, o) => ({ k, x: p[0], z: p[1], r: rad, D, swim, ...o });
    list = [hill ? S('hill', HILL.at(37, 6), 46) : S('pool' + (swim ? '-open' : ''), mid(D.pool), 48), ...(hill ? [S('hill-foot', HILL.at(20, 27), 30)] : []),
      S('kids' + (swim ? '-open' : ''), mid([...D.kids, ...D.splash]), 48, { hill }), S('huts', mid(D.huts.flatMap(h => h.p)), 40), S('wall', WALL.at(11, 6), 16),
      S('rose', [8450, 4270], 30), ...PLOTS.map((p, i) => S('roses' + i, GARDEN.at(...p), 19, { i }))];
  }
  return list.filter(s => hypot(s.x - x, s.z - z) < r + s.r);
}

// triangles of any simple outline (ears cut off one by one)
export function ears(P) {
  let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += P[j][0] * P[i][1] - P[i][0] * P[j][1];
  const Q = a > 0 ? [...P].reverse() : [...P], T = [], cr = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); // corners turn left on the map seen from above
  for (let guard = 0; Q.length > 3 && guard < 900; guard++) { const n = Q.length, i = guard % n, p = Q[(i + n - 1) % n], q = Q[i], r = Q[(i + 1) % n]; if (cr(p, q, r) >= 0) continue; if (Q.some(k => k !== p && k !== q && k !== r && cr(p, q, k) <= 0 && cr(q, r, k) <= 0 && cr(r, p, k) <= 0)) continue; T.push([p, q, r]); Q.splice(i, 1); }
  if (Q.length === 3) T.push(Q); return T;
}
function sheet(F, P, y, col) { for (const t of ears(P)) F.tri(...t.map(p => [p[0], y, p[1]]), col); }
// a basin: rim, wall seen inside, and either water or the painted floor
function basin(F, P, y, open, deep) {
  let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += P[j][0] * P[i][1] - P[i][0] * P[j][1]; const g = a > 0 ? -1 : 1, n = P.length;
  F.mark(1); sheet(F, P, y + .05, open ? deep : tint(AQUA, 1.12)); const O = P.map((p, i) => { const q = P[(i + 1) % n], o = P[(i + n - 1) % n], l = hypot(q[0] - o[0], q[1] - o[1]) || 1; return [p[0] - (q[1] - o[1]) / l * g * .55, p[1] + (q[0] - o[0]) / l * g * .55]; });
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = [[P[i], .16], [P[j], .16], [O[j], .16], [O[i], .16]].map(([p, h]) => [p[0], y + h, p[1]]); if (g > 0) F.quad(A[0], A[3], A[2], A[1], WHITE); else F.quad(A[0], A[1], A[2], A[3], WHITE); const w = [[P[i][0], y + .05, P[i][1]], [P[j][0], y + .05, P[j][1]]]; if (g > 0) F.quad(w[1], w[0], A[0], A[1], AQUA); else F.quad(w[0], w[1], A[1], A[0], AQUA); const o = [[O[i][0], y - .1, O[i][1]], [O[j][0], y - .1, O[j][1]]]; if (g > 0) F.quad(o[0], o[1], A[2], A[3], PAVE); else F.quad(o[1], o[0], A[3], A[2], PAVE); }
  F.mark();
}
// white tent of a fair: four posts, a roof that rises to one point, or a gable along x
function tent(F, x, z, y, L, W, yaw, col, skirt = 0) {
  F.at(x, y, z, yaw); const h = 2.4; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) F.box(a * (L / 2 - .06), 0, b * (W / 2 - .06), .08, h, .08, ZINC);
  const e = h - .1, r = h + W * .3, a = L / 2 + .1, b = W / 2 + .1, T = (...p) => { F.quad(...p, col); F.quad(p[3], p[2], p[1], p[0], tint(col, .72)); };
  T([-a, e, b], [a, e, b], [a, r, 0], [-a, r, 0]); T([a, e, -b], [-a, e, -b], [-a, r, 0], [a, r, 0]); for (const k of [1, -1]) { const t = [[k * a, e, k * b], [k * a, e, -k * b], [k * a, r, 0]]; F.tri(...t, tint(col, .93)); F.tri(t[2], t[1], t[0], tint(col, .7)); }
  if (skirt) { F.quad([a - .15, 0, -b + .15], [-a + .15, 0, -b + .15], [-a + .15, e, -b + .15], [a - .15, e, -b + .15], tint(col, .96)); F.quad([-a + .15, 0, -b + .15], [a - .15, 0, -b + .15], [a - .15, e, -b + .15], [-a + .15, e, -b + .15], tint(col, .66)); for (const k of [1, -1]) F.box(k * (a - .17), 0, 0, .05, e, 2 * b - .3, tint(col, .9)); }
}
// a sled tube lying at x, y, z of the frame of F
export function tube(F, x, y, z, r, col, n = 12) {
  const m = 6, w = .19, q = (i, j) => { const a = i / n * 2 * PI, b = j / m * 2 * PI, k = r - w + w * cos(b); return [[x + cos(a) * k, y + .17 + .17 * sin(b), z - sin(a) * k], [cos(a) * cos(b), sin(b), -sin(a) * cos(b)]]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const A = [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)]; F.quad(A[0][0], A[1][0], A[2][0], A[3][0], i % 4 === 0 ? tint(col, 1.35) : col, A.map(p => p[1])); }
  for (let i = 1; i < n - 1; i++) F.tri(...[0, i, i + 1].map(k => [x + cos(k / n * 2 * PI) * (r - w * 1.5), y + .16, z - sin(k / n * 2 * PI) * (r - w * 1.5)]), tint(col, .45));
}
const low = (env, p, r) => { let y = 1e9; for (let a = 0; a < 6; a++) y = min(y, env.H(p[0] + cos(a) * r, p[1] + sin(a) * r)); return y; };
export const yardY = H => H(...HILL.at(30, 0)); // level of the yard
export const levelYard = H => { let a = 1e9, b = -1e9; for (const [s, x] of [[-6, -8], [-6, 12], [20, 0], [40, 14], [60, -8], [60, 8], [80, 0], [30, 22]]) { const y = H(...HILL.at(s, x)); a = min(a, y); b = max(b, y); } return b - a < 1; };

function* hill(s, env, out) {
  if (!levelYard(env.H)) return; // the ground of the terrain source has pits here: nothing can stand on it before it is repaired
  const Y = yardY(env.H), F = out.far.at(HILL.x, Y, HILL.z, HILL.yaw), N = out.near.at(HILL.x, Y, HILL.z, HILL.yaw), W = HILL.hw, B = HILL.back, h = (i, j, k = 1) => .955 + .045 * hash(i, j, k), top = (a0, a1, b0, b1, h0, h1, c) => F.quad([a0, h0, b1], [a1, h1, b1], [a1, h1, b0], [a0, h0, b0], c);
  // snow on the slope, in strips one or two metres long, with a beaten edge on both sides
  const BX = [-W, -4.4, 0, 4.4, W];
  for (let a = 0, i = 0, g = 2; a < HILL.len; a += g, i++) {
    g = abs(a + 1 - 21) < 3.5 || abs(a + 1 - 39) < 3.5 ? 1 : 2; const h0 = hillH(a), h1 = hillH(a + g), mat = a >= HILL.mats && a < 72; for (let j = 0; j < 4; j++) top(a, a + g, BX[j], BX[j + 1], h0, h1, mat ? tint([.35, .5, .62], h(i, j)) : tint(SNOW, h(i, j)));
    for (const e of [1, -1]) { const p = [[a, h0, e * W], [a + g, h1, e * W], [a + g, h1 + .42, e * (W + .35)], [a, h0 + .42, e * (W + .35)]], q = [[a + g, h1 + .42, e * (W + .35)], [a, h0 + .42, e * (W + .35)], [a, h0 - .1, e * (W + .8)], [a + g, h1 - .1, e * (W + .8)]]; const c = tint(SNOW, h(i, 9 + e)); if (e > 0) { F.quad(p[1], p[0], p[3], p[2], c); F.quad(q[1], q[2], q[3], q[0], tint(c, .97)); } else { F.quad(...p, c); F.quad(q[0], q[3], q[2], q[1], tint(c, .97)); }
      // the sides: blue cloth on a steel frame
      if (h1 > .5) { const L = [[a, 0, e * (W + .7)], [a + g, 0, e * (W + .7)], [a + g, h1 - .1, e * (W + .7)], [a, h0 - .1, e * (W + .7)]], k = a % 12 < 6 ? [.23, .43, .66] : [.72, .77, .8]; if (e > 0) F.quad(...L, k); else F.quad(L[1], L[0], L[3], L[2], k); } }
    if (i % 8 === 7) yield;
  }
  yield;
  // polished ice and heaps of loose snow
  for (const [i, [a, b]] of ICE.entries()) { const l = ICE_L / 5, w = [.35, .85, 1, .95, .75, .2].map(k => k * ICE_W / 2 * 1.05), y = k => hillH(a - ICE_L / 2 + k * l) + .035; for (let k = 0; k < 5; k++) { const a0 = a - ICE_L / 2 + k * l; for (const [c, m] of [[1, 0], [.5, .012]]) F.quad([a0, y(k) + m, b + w[k] * c], [a0 + l, y(k + 1) + m, b + w[k + 1] * c], [a0 + l, y(k + 1) + m, b - w[k + 1] * c], [a0, y(k) + m, b - w[k] * c], c < 1 ? [.5, .71, .86] : tint([.68, .8, .89], h(i, k))); } }
  for (const [i, [a, b]] of LOOSE.entries()) F.rock(a, hillH(a) - .04, b, LOOSE_R, .34, LOOSE_R, tint(SNOW, 1.06), { seed: i + 3, rough: .3, sunk: .35, sides: 7, rows: 2, smooth: true });
  // lines of the start and the finish, painted into the snow
  top(-.15, .15, -W, W, HILL.top + .03, hillH(.15) + .04, BLUE); for (let j = 0; j < 17; j++) top(HILL.finish - .5, HILL.finish + .5, -W + j, -W + j + 1, .16, .16, j & 1 ? INK : WHITE);
  yield;
  // platform, its back and the stairs with a rail
  const b1 = HILL.stairs.b + HILL.stairs.hw, T = HILL.top; F.quad([B, T, b1], [0, T, b1], [0, T, -W], [B, T, -W], tint(SNOW, .93)); F.quad([B, 0, -W], [B, 0, b1], [B, T, b1], [B, T, -W], [.23, .43, .66]);
  F.quad([0, 0, -W - .7], [B, 0, -W - .7], [B, T, -W - .7], [0, T, -W - .7], [.23, .43, .66]); F.quad([B, 0, b1], [0, 0, b1], [0, T, b1], [B, T, b1], [.72, .77, .8]);
  const f = HILL.stairs.foot, s0 = HILL.stairs.b - HILL.stairs.hw, n = 32; for (let i = 0; i < n; i++) { const a0 = f * i / n, a1 = f * (i + 1) / n, y = stairH(a0) - .02, y1 = stairH(a1) - .02; top(a0, a1, s0, b1, y, y, i & 1 ? WOOD : tint(WOOD, 1.12)); F.quad([a1, y1, b1], [a1, y1, s0], [a1, y, s0], [a1, y, b1], tint(WOOD, .7)); }
  F.quad([0, 0, b1], [f, 0, b1], [f, .01, b1], [0, T, b1], [.72, .77, .8]);
  const rail = (p, q, k = 1) => { const m = max(1, round(hypot(q[0] - p[0], q[2] - p[2]) / 3)), at = t => p.map((v, i) => v + (q[i] - v) * t), up = (v, y) => [v[0], v[1] + y, v[2]]; for (const y of [1.05, .55]) F.bar(up(p, y), up(q, y), .03, .03, 4, YELLOW); if (k) for (let i = 0; i <= m; i++) { const v = at(i / m); N.box(v[0], v[1], v[2], .05, 1.05, .05, ZINC); } };
  rail([0, T, b1], [f, 0, b1]); rail([B, T, -W], [B, T, b1]); rail([B, T, b1], [0, T, b1]); rail([B, T, -W], [0, T, -W]); rail([.4, T - .05, s0], [f - 6, stairH(f - 6), s0]); yield;
  // steel frame in front of the cloth, seen from close by
  for (let a = 0; a < 44; a += 6) { const t = hillH(a) - .2; if (t < 1.2) break; N.bar([a, 0, -W - .85], [a, t, -W - .85], .045, .045, 4, ZINC); const u = hillH(a + 6) - .2; if (u > 1) N.bar([a, .2, -W - .85], [a + 6, u, -W - .85], .03, .03, 3, ZINC); }
  // start gate and finish arch, air filled
  for (const [a, y, c] of [[-1.2, T, BLUE], [HILL.finish, .1, RED]]) { for (const e of [1, -1]) F.bar([a, y - .1, e * (W - .2)], [a, y + 3.1, e * (W - .2)], .42, .4, 7, c); F.bar([a, y + 3.3, -W - .1], [a, y + 3.3, W + .1], .42, .42, 7, c, 2); F.box(a, y + 3.75, 0, .16, .9, 7, WHITE); }
  const [tx, tz] = HILL.at(HILL.finish + .1, 0), [qx, qz] = HILL.at(-1.1, 0); out.text('도착', tx, tz, HILL.c, HILL.s, 3, Y + 3.95, .7, [.1, .2, .5]); out.text('뚝섬 눈썰매장', qx, qz, HILL.c, HILL.s, 3.2, Y + T + 3.85, .7, [.1, .2, .5]);
  const [rx, rz] = HILL.at(B - .03, 1.6); out.text('뚝섬 눈썰매장', rx, rz, -HILL.c, -HILL.s, 6, Y + 4.4, 1.5, [.95, .96, .97]); yield;
  // walking: the slope, the platform with its rails and the stairs; blocks fill the inside so that nobody walks under the snow
  const P = []; for (let a = 0; a <= HILL.len; a++) P.push([a, hillH(a)]); out.path(HILL.x, HILL.z, Y, HILL.yaw, P, W, 0);
  const [mx, mz] = HILL.at(0, (b1 - W) / 2); out.path(mx, mz, Y, HILL.yaw, [[B, T], [0, T]], (b1 + W) / 2, 1); const [sx, sz] = HILL.at(0, HILL.stairs.b), Q = []; for (let a = 0; a <= f; a += 2) Q.push([a, stairH(a)]); out.path(sx, sz, Y, HILL.yaw, Q, HILL.stairs.hw, 1);
  for (let b = -W; b <= b1; b += .8) out.solid(...HILL.at(B - .1, b), .3, Y + T + 1);
  for (let a = 1; a < 34; a += 3) { const t = Y + min(hillH(a + 2.4), stairH(a + 2.4)) - .9; if (t < Y + 1) break; for (const b of [-W + 1.4, 0, W - 1, b1 - 1.2]) out.solid(...HILL.at(a, b), 1.1, t); }
}
function* foot(s, env, out) {
  if (!levelYard(env.H)) return; const Y = yardY(env.H), F = out.far, N = out.near;
  F.at(HILL.x, Y, HILL.z, HILL.yaw); F.mark(1); for (const [a0, a1, b0, b1] of [[36, 84, 9.6, 17], [80, 86, -9, 9.6], [50, 84, 17, 27]]) F.quad([a0, .05, b1], [a1, .05, b1], [a1, .05, b0], [a0, .05, b0], tint(SNOW, .94)); F.mark();
  // the small slope for children, 30 m long, 3.5 m high, runs the same way
  const kh = a => 3.5 * (1 - min(1, a / 22)) ** 1.5 + .08, K = [51, 18.5, 26.5]; for (let i = 0; i < 10; i++) { const a = i * 3, h0 = kh(a), h1 = kh(a + 3), A = K[0] + a; F.quad([A, h0, K[2]], [A + 3, h1, K[2]], [A + 3, h1, K[1]], [A, h0, K[1]], tint(SNOW, .96 + .04 * (i & 1))); F.quad([A, 0, K[2]], [A + 3, 0, K[2]], [A + 3, h1, K[2]], [A, h0, K[2]], YELLOW); F.quad([A + 3, 0, K[1]], [A, 0, K[1]], [A, h0, K[1]], [A + 3, h1, K[1]], YELLOW); }
  F.quad([K[0] - 3, 0, K[1]], [K[0] - 3, 0, K[2]], [K[0] - 3, 3.58, K[2]], [K[0] - 3, 3.58, K[1]], YELLOW); F.quad([K[0] - 3, 3.58, K[2]], [K[0], 3.58, K[2]], [K[0], 3.58, K[1]], [K[0] - 3, 3.58, K[1]], SNOW); F.quad([K[0] - 3, 0, K[2]], [K[0], 0, K[2]], [K[0], 3.58, K[2]], [K[0] - 3, 3.58, K[2]], YELLOW); F.quad([K[0], 0, K[1]], [K[0] - 3, 0, K[1]], [K[0] - 3, 3.58, K[1]], [K[0], 3.58, K[1]], YELLOW);
  for (let a = -2; a < 16; a += 2) for (let b = K[1] + 1; b < K[2]; b += 2) out.solid(...HILL.at(K[0] + a, b), 1, Y + max(.4, kh(max(0, a)))); yield;
  // ticket booth: the window looks at the foot of the stairs
  F.at(BOOTH[0], Y, BOOTH[1], HILL.yaw); F.box(0, 0, 0, 3.4, 2.5, 2.2, WHITE); F.box(0, 2.5, 0, 3.8, .22, 2.7, BLUE, { bottom: true }); F.box(0, 1.05, -1.12, 2.2, 1, .06, [.16, .22, .28]); F.box(0, .95, -1.3, 2.4, .07, .45, WOOD, { bottom: true });
  const [bx, bz] = HILL.at(39, 21 - 1.14); out.text('매표소', bx, bz, HILL.s, -HILL.c, .8, Y + 2.1, .34, [.1, .2, .5]); for (const a of [-1, 0, 1]) for (const b of [-.6, .6]) { const p = HILL.at(39 + a * 1.2, 21 + b); out.solid(p[0], p[1], .55, Y + 2.7); } yield;
  // the rack of tubes, and two tents with food and a warm place to sit
  F.at(RACK[0], Y, RACK[1], HILL.yaw); const C = [BLUE, RED, YELLOW]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) tube(F, (i - 1) * 1.35, j * .34, 1.1, .6, C[(i + j) % 3], 8); for (const a of [-1.35, 0, 1.35]) out.solid(...HILL.at(43 + a, 15.6), .6, Y + 1.1); yield;
  for (const [a, b, L, w] of [[24, 27, 12, 7], [10, 27, 12, 7]]) { const [x, z] = HILL.at(a, b); tent(F, x, z, Y, L, w, HILL.yaw + PI, WHITE, 1); for (const [k, m] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) out.solid(...HILL.at(a + k * (L / 2 - .1), b + m * (w / 2 - .1)), .12, Y + 2.4); for (let t = -5; t <= 5; t += 1) out.solid(...HILL.at(a + t, b + w / 2), .5, Y + 2.4); N.at(x, Y, z, HILL.yaw + PI); for (const t of [-3.6, 0, 3.6]) { N.box(t, .7, .3, 1.8, .05, .75, WOOD, { bottom: true }); for (const e of [-.7, .7]) N.box(t + e, 0, .3, .05, .7, .6, IRON); for (const e of [-.75, .75]) N.box(t, .4, .3 + e, 1.7, .05, .3, tint(WOOD, .8), { bottom: true }); } }
  const [fx, fz] = HILL.at(24, 27 - 3.62); out.text('분식 라면 어묵', fx, fz, HILL.s, -HILL.c, 2.4, Y + 2.32, .4, [.6, .12, .1]);
  for (let i = 0; i < 9; i++) { const [x, z] = HILL.at(60 + hash(i, 2) * 22, 11 + hash(i, 5) * 4); F.at(x, Y, z).rock(0, 0, 0, .5 + hash(i, 1) * .6, .35 + hash(i, 3) * .3, .6, SNOW, { seed: i, sides: 6, rows: 2, smooth: true }); }
}
function* pool(s, env, out) {
  if (!levelYard(env.H)) return; const Y = yardY(env.H), F = out.far.at(0, 0, 0); basin(F, s.D.pool, Y, s.swim, [.12, .47, .62]); yield;
  // sun shades along the south side and the chairs of the lifeguards
  for (let i = 0; i < 9; i++) { const p = YARD.at(14 + i * 9, 111); F.at(p[0], env.H(...p), p[1], YARD.yaw); F.bar([0, 0, 0], [0, 2.3, 0], .035, .035, 5, ZINC); if (s.swim) { const c = i & 1 ? BLUE : WHITE; for (let k = 0; k < 8; k++) { const a = k * PI / 4, b = a + PI / 4, A = [cos(b) * 1.5, 2, sin(b) * 1.5], C = [cos(a) * 1.5, 2, sin(a) * 1.5]; F.tri(A, C, [0, 2.6, 0], c); F.tri(C, A, [0, 2.6, 0], tint(c, .6)); } } out.solid(p[0], p[1], .1, Y + 2.3); }
}
function* kids(s, env, out) {
  if (!levelYard(env.H)) return; const F = out.far.at(0, 0, 0), N = out.near.at(0, 0, 0);
  for (const P of [s.D.kids, s.D.baby]) { basin(F, P, env.H(...mid(P)), s.swim, [.2, .6, .72]); yield; }
  const c = mid(s.D.splash), y = env.H(...c); F.mark(1); sheet(F, s.D.splash, y + .06, [.33, .55, .62]); F.mark(); F.at(c[0], y, c[1], YARD.yaw);
  // water play frame: tower with a roof, bucket and slide
  for (const [a, b] of [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]]) F.bar([a, 0, b], [a, 3.6, b], .07, .07, 6, YELLOW); F.box(0, 1.5, 0, 2.8, .12, 2.8, BLUE, { bottom: true }); F.bar([0, 3.5, 0], [0, 4.7, 0], 2.1, .05, 8, RED); F.quad([1.4, 1.55, .5], [4.6, .2, .5], [4.6, .2, -.5], [1.4, 1.55, -.5], YELLOW); F.quad([1.4, 1.5, -.5], [4.6, .15, -.5], [4.6, .15, .5], [1.4, 1.5, .5], tint(YELLOW, .7)); for (const e of [.5, -.5]) F.box(3, .7, e, 3.4, .16, .06, YELLOW, { bottom: true }); F.bar([-3.2, 0, 2], [-3.2, 3.2, 2], .08, .08, 6, BLUE); F.bar([-3.2, 3.1, 2], [-2.2, 3.1, 2], .05, .05, 5, BLUE); F.bar([-2.2, 2.4, 2], [-2.2, 3, 2], .2, .36, 8, RED, 0);
  for (let i = 0; i < 4; i++) { const p = 1.8 + i * .9; N.bar([-5 + p, 0, -3.5], [-5 + p, 2.2, -3.5], .05, .05, 5, i & 1 ? YELLOW : BLUE); N.bar([-5 + p, 2.2, -3.5], [-5 + p, 2.2, -2.8], .05, .04, 5, i & 1 ? YELLOW : BLUE); }
  const k = YARD, at = (a, b) => [c[0] + k.c * a - k.s * b, c[1] + k.s * a + k.c * b]; for (const [a, b, r] of [[-1.3, -1.3, .12], [1.3, -1.3, .12], [1.3, 1.3, .12], [-1.3, 1.3, .12], [-3.2, 2, .12]]) out.solid(...at(a, b), r, y + 3.5); out.solid(...at(3.4, 0), .5, y + .9);
}
function* huts(s, env, out) {
  if (!levelYard(env.H)) return; const F = out.far.at(0, 0, 0), N = out.near.at(0, 0, 0);
  for (const { t, p: P } of s.D.huts) {
    const c = mid(P), y = low(env, c, 6), h = 3.1, L = P.map(p => [p[0], p[1]]); F.slab(L, y - .3, y + .35, tint(PAVE, .8)); F.slab(L, y + .35, y + h, [.74, .76, .75]); const O = L.map(p => { const d = hypot(p[0] - c[0], p[1] - c[1]); return [p[0] + (p[0] - c[0]) / d * .6, p[1] + (p[1] - c[1]) / d * .6]; }); F.slab(O, y + h, y + h + .28, [.2, .38, .56], { top: [.62, .64, .65] });
    // the long side nearest the pools carries door, windows and the name
    let e = 0, bd = -1; for (let i = 0; i < 4; i++) { const a = L[i], b = L[(i + 1) % 4], l = hypot(b[0] - a[0], b[1] - a[1]), k = l - hypot((a[0] + b[0]) / 2 - 7885, (a[1] + b[1]) / 2 - 4085) * .2; if (k > bd || !i) { bd = k; e = i; } }
    const a = L[e], b = L[(e + 1) % 4], l = hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; let nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; if (nx * (mx - c[0]) + nz * (mz - c[1]) < 0) { nx = -nx; nz = -nz; }
    F.at(mx, y, mz, atan2(nx, nz)); F.box(0, .35, .02, 1.6, 2.1, .06, [.18, .24, .28]); for (const k of [-1, 1]) F.box(k * l * .3, 1.35, .02, l * .22, .9, .06, [.2, .27, .32]); N.box(0, 0, .5, 2, .17, 1, PAVE); out.text(t, mx + nx * .05, mz + nz * .05, nx, nz, t.length * .24, y + 2.56, .42, [.1, .2, .4]); F.at(0, 0, 0);
    const n = 5; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const u = (i + .5) / n, v = (j + .5) / 3, q = k => (L[0][k] * (1 - u) + L[1][k] * u) * (1 - v) + (L[3][k] * (1 - u) + L[2][k] * u) * v; out.solid(q(0), q(1), 1.1, y + h + .3); } yield;
  }
}
function* wall(s, env, out) {
  const Y = min(env.H(...WALL.at(6, 12)), env.H(...WALL.at(18, 5)), env.H(...WALL.at(2, 6))), F = out.far.at(WALL.x, Y, WALL.z, WALL.yaw), N = out.near.at(WALL.x, Y, WALL.z, WALL.yaw), GREY = [.66, .65, .61], DARK = [.36, .38, .4], LID = [.3, .33, .37];
  // rubber floor in front, bedded on the highest ground below it
  const mats = [[-.5, 12.6, 11.7, 16.2], [12.6, 24, 4.4, 9]]; for (const [a0, a1, b0, b1] of mats) for (let a = a0; a < a1 - .1; a += (a1 - a0) / 4) { const e = a + (a1 - a0) / 4, q = (u, v) => { const [x, z] = WALL.at(u, v); return [u, env.H(x, z) - Y + .06, v]; }; F.mark(1).quad(q(a, b1), q(e, b1), q(e, b0), q(a, b0), [.2, .33, .3]).mark(); } yield;
  for (const [fi, f] of FACETS.entries()) {
    const n = round((f.a1 - f.a0) / 1.45), m = round(f.top / 1.5), da = (f.a1 - f.a0) / n, dh = f.top / m;
    for (let j = 0; j < m; j++) { for (let i = 0; i < n; i++) { const a = f.a0 + i * da, h0 = j * dh - (j ? 0 : .8), h1 = (j + 1) * dh, b0 = f.b + f.lean(max(0, h0)), b1 = f.b + f.lean(h1), band = fi === 1 ? (j + i) % 5 === 0 : fi === 0 ? j === 6 || j === 7 : j === 5, c = tint(band ? [[.24, .5, .62], [.76, .44, .2], [.32, .55, .36]][fi] : GREY, .94 + .1 * hash(i, j, fi)); F.quad([a, h0, b0], [a + da, h0, b0], [a + da, h1, b1], [a, h1, b1], c); } }
    // the two cheeks of the facet, its back and its lid
    const T = f.top, bt = f.b + f.lean(T), back = 0; for (const e of [0, 1]) { const a = e ? f.a1 : f.a0, H = [0, 4, 8, 11, T].filter(h => h <= T); for (let i = 0; i + 1 < H.length; i++) { const p = [a, H[i] - (i ? 0 : .8), back], q = [a, H[i] - (i ? 0 : .8), f.b + f.lean(H[i])], r = [a, H[i + 1], f.b + f.lean(H[i + 1])], t = [a, H[i + 1], back]; if (e) F.quad(q, p, t, r, DARK); else F.quad(p, q, r, t, DARK); } }
    F.quad([f.a1, -.8, back], [f.a0, -.8, back], [f.a0, T, back], [f.a1, T, back], tint(DARK, 1.1)); F.box((f.a0 + f.a1) / 2, T, (back + bt) / 2 + .5, f.a1 - f.a0 + .5, .22, bt - back + 1.8, LID, { bottom: true });
    yield;
  }
  F.quad([11.6, -.8, 4.4], [12.7, -.8, 4.4], [12.7, 12, 4.4], [11.6, 12, 4.4], DARK);
  // holds: the three routes, and others between them
  for (const r of ROUTES) { const f = FACETS[r.f]; for (const [a, h, z] of r.holds) N.box(a, h - .06, f.b + f.lean(h) + .05, .12 + .16 * z, .09 + .08 * z, .12 + .04 * z, r.col, { taper: .62, yaw: (hash(round(a * 9), round(h * 9)) - .5) * .5 }); const T = r.top + .5, g = f.b + f.lean(T); F.bar([r.a, T, g], [r.a, T, g + .28], .05, .05, 5, ZINC, 1); } yield;
  const C = [[.2, .6, .3], [.75, .4, .7], [.9, .45, .15], [.8, .8, .78]]; for (const [fi, f] of FACETS.entries()) for (let i = 0; i < 26; i++) { const a = f.a0 + .4 + (f.a1 - f.a0 - .8) * hash(i, fi, 7), h = 1 + (f.top - 2.2) * hash(i, fi, 8), r = ROUTES.find(q => q.f === fi); if (r.holds.some(q => hypot(q[0] - a, q[1] - h) < .45)) continue; N.box(a, h, f.b + f.lean(h) + .05, .16, .12, .13, C[i % 4], { taper: .55 }); }
  // name above the wall and the board with the hours
  const [nx, nz] = [-WALL.s, WALL.c]; out.text('뚝섬 인공암벽장', ...WALL.at(5.8, 13.72 + .6), nx, nz, 4.4, Y + 15 + .24, 1, [.92, .92, .9]);
  F.box(5.8, 15.2, 13.72 + .5, 9.4, 1.15, .1, [.16, .3, .42]); const [px, pz] = WALL.at(13.4, 9.6), py = env.H(px, pz); F.at(px, py, pz, WALL.yaw); F.box(0, 0, 0, .08, 1.9, .08, ZINC); F.box(1.6, 0, 0, .08, 1.9, .08, ZINC); F.box(.8, .8, .02, 1.7, 1.1, .08, [.16, .3, .42], { bottom: true }); out.solid(px, pz, .1, py + 1.9); const tb = WALL.at(14.2, 9.67); out.text('08:00 - 22:00 무료', tb[0], tb[1], nx, nz, .76, py + 1.4, .2, [.95, .95, .92]); out.text('이용 신청서 작성', tb[0], tb[1], nx, nz, .76, py + 1.05, .2, [.95, .95, .92]);
  for (const f of FACETS) for (let a = f.a0 + .5; a < f.a1; a += 1) for (let b = .5; b < f.b; b += 1) if (b < 1 || b > f.b - 1.2 || a < f.a0 + 1 || a > f.a1 - 1) out.solid(...WALL.at(a, b), .5, Y + f.top); for (const b of [1, 3]) out.solid(...WALL.at(12.1, b), .6, Y + 12);
}
// rose garden: the square round the fountain, a tunnel of climbing roses over its western arm, and rows of roses between the paths.
//   In winter the roses are cut back to a few canes, their feet heaped with straw. GARDEN: a along the north side, b towards the river
export const GARDEN = frame(8435, 4224.5, 83.8, 26.1), PLOTS = [0, 1, 2, 3, 4, 5].map(i => [13 + (i % 3) * 26, i < 3 ? 18 : 47]);
const ROSE = [[.78, .12, .2], [.9, .5, .6], [.92, .87, .8], [.9, .7, .25], [.8, .3, .42]], STRAW = [.42, .37, .29], CANE = [.27, .2, .14];
const within2 = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
function bush(F, N, x, y, z, i, m) {
  if (m > 11 || m < 3) {
    F.bar([x, y - .05, z], [x, y + .26 + .08 * hash(i, 1), z], .27, .1, 5, tint(STRAW, .85 + .3 * hash(i, 2)), 0);
    for (let k = 0; k < 3; k++) { const a = hash(i, k, 6) * 1.6 + k * 2.09, r = .16 + .12 * hash(i, k, 3); N.blade(x, y + .15, z, .4 + .25 * hash(i, k, 4), .05, a, r, CANE); } return;
  }
  const g = m === 3 || m === 11 ? [.33, .33, .2] : [.16, .3, .13]; F.rock(x, y, z, .5, .45 + .12 * hash(i, 4), .5, g, { seed: i + 1, sides: 5, rows: 2, rough: .28, sunk: .1 });
  if (m >= 5 && m <= 10) for (let k = 0; k < 3; k++) { const a = hash(i, k, 6) + k * 2.09, c = cos(a), n = sin(a), r = .3 + .1 * hash(i, k, 3), h = y + .56 - r * .35 + .1 * hash(i, k, 2), w = .13, P = (u, v) => [x + c * (r + u) - n * v, h - u * 1.1, z + n * (r + u) + c * v]; (k ? N : F).quad(P(w, -w), P(-w, -w), P(-w, w), P(w, w), ROSE[(i >> 3) % 5]); } // a head of flowers facing up and out
}
function* rose(s, env, out) {
  const F = out.far.at(0, 0, 0), N = out.near.at(0, 0, 0), m = floor(korea().md / 100), H = env.H, PV = [.52, .5, .46], v = p => [p[0], H(...p) + .05, p[1]];
  // paving, cut into pieces small enough to follow the ground
  const cut = (T, n) => { const L = [0, 1, 2].map(i => hypot(T[i][0] - T[(i + 1) % 3][0], T[i][1] - T[(i + 1) % 3][1])), k = L.indexOf(max(...L)); if (L[k] < 9 || n > 9) return void F.tri(...T.map(v), PV); const a = T[k], b = T[(k + 1) % 3], c = T[(k + 2) % 3], q = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; cut([a, q, c], n + 1); cut([q, b, c], n + 1); };
  F.mark(1); for (const T of ears(s.D.plaza)) { cut(T, 0); } F.mark(); yield;
  // the tunnel: white hoops with lath between them, climbing roses on top. a: from its western end to the square
  const A = [8428.5, 4255.6], B = [8452.6, 4263.9], l = hypot(B[0] - A[0], B[1] - A[1]), T = frame(A[0], A[1], B[0] - A[0], B[1] - A[1]), n = 12, W = 1.7, prof = i => { const t = i / 8; return i === 0 ? [-W, 0] : i === 8 ? [W, 0] : [-W * cos((i - 1) / 6 * PI), 1.75 + 1.15 * sin((i - 1) / 6 * PI)]; };
  const leaf = m >= 4 && m <= 11 ? [.2, .34, .15] : [.3, .24, .17], at = (a, u, y) => { const [x, z] = T.at(a, u); return [x, y, z]; }, gy = a => H(...T.at(a, 0));
  for (let i = 0; i < n; i++) { const a = 1 + (l - 2) * i / (n - 1), g = gy(a), a1 = 1 + (l - 2) * (i + 1) / (n - 1), g1 = gy(a1);
    for (let j = 0; j < 8; j++) { const p = prof(j), q = prof(j + 1), c = i < n - 1 && j > 0; F.bar(at(a, p[0], g + p[1] - (j ? 0 : .15)), at(a, q[0], g + q[1] - (j < 7 ? 0 : .15)), .035, .035, 3, WHITE, 0); if (c && (j & 1 || j === 4)) N.bar(at(a, p[0], g + p[1]), at(a1, p[0], g1 + p[1]), .02, .02, 3, WHITE, 0);
      // canes that wind up over the laths, leaves and flowers in their season
      if (i < n - 1) { const h = (hash(i, j, 5) - .5) * .5, u = [at(a + .2, p[0] * 1.03, g + p[1] + .04), at(a + .3 + h, q[0] * 1.03, g + q[1] + .04)]; if (m < 4 || m > 11) N.bar(u[0], u[1], .017, .012, 3, tint(leaf, .8 + .4 * hash(i, j, 6)), 0);
        else if ((i + j) & 1) { const k = (u[0][0] + u[1][0]) / 2, y = (u[0][1] + u[1][1]) / 2, z = (u[0][2] + u[1][2]) / 2; F.rock(k, y - .25, z, 1.15, .42, 1.15, tint(leaf, .85 + .3 * hash(i, j, 7)), { seed: i * 9 + j, sides: 5, rows: 2, rough: .35 }); if (m === 5 || m === 6) for (let f = 0; f < 5; f++) { const o = hash(i, j, f + 20) * 6.3, r = .75, w = .1, h = y + .02 - hash(f, i) * .2, X = k + cos(o) * r, Z = z + sin(o) * r; N.quad([X - w, h, Z + w], [X + w, h, Z + w], [X + w, h + .06, Z - w], [X - w, h + .06, Z - w], ROSE[j % 3]); } } } }
    for (const e of [-W, W]) out.solid(...T.at(a, e), .1, g + 2); if (i % 4 === 3) yield; }
  yield;
  // benches round the fountain, a name stone where the southern arm begins
  const C = [8470.6, 4270.3]; for (const a of [.75, 2.35, 3.9, 5.5]) { const p = [C[0] + cos(a) * 9.2, C[1] + sin(a) * 9.2]; if (!env.free(p[0], p[1], .8)) continue; const g = H(...p); F.at(p[0], g, p[1], -a + PI / 2); F.box(0, .4, 0, 1.7, .06, .42, WOOD, { bottom: true }); F.box(0, .6, .22, 1.7, .32, .05, WOOD, { bottom: true }); for (const e of [-.7, .7]) F.box(e, 0, 0, .06, .4, .4, IRON); F.at(0, 0, 0); out.solid(p[0], p[1], .5, g + .8); }
  const e = [8466.8, 4303.6], ey = H(...e), dir = [-GARDEN.s, GARDEN.c]; F.at(e[0], ey - .1, e[1], atan2(dir[0], dir[1])); F.box(0, 0, 0, 1.7, 1.2, .3, [.47, .46, .44], { taper: .92 }); out.text('장미원', e[0] + dir[0] * .17, e[1] + dir[1] * .17, dir[0], dir[1], .55, ey + .5, .38, [.12, .12, .12]); out.solid(e[0], e[1], .5, ey + 1.1);
}
// one sixth of the garden: rows of beds, 1.4 m wide, that stop before every path
function* bed(s, env, out) {
  const F = out.far.at(0, 0, 0), N = out.near.at(0, 0, 0), H = env.H, m = floor(korea().md / 100), [a0, b0] = PLOTS[s.i], at = GARDEN.at; let k = s.i * 200;
  for (let b = b0 - 12.3; b < b0 + 14; b += 4.9) {
    let run = []; for (let a = a0 - 12.5; a <= a0 + 13.6; a += 1.5) {
      const p = at(a, b), ok = a < a0 + 13.2 && !within2(p[0], p[1], s.D.plaza) && !within2(...at(a, b - 1), s.D.plaza) && !within2(...at(a, b + 1), s.D.plaza) && env.free(p[0], p[1], .95); if (ok) run.push(a); if (ok && run.length < 5) continue;
      if (run.length > 1) { const u = run[0] - .75, w = run.at(-1) + .75, C = [at(u, b + .7), at(w, b + .7), at(w, b - .7), at(u, b - .7)]; F.mark(1).quad(...C.map(q => [q[0], H(...q) + .05, q[1]]), tint([.3, .25, .19], .92 + .16 * hash(k, 9))).mark(); for (const t of run) { const q = at(t, b + (hash(k, 3) - .5) * .4); bush(k & 1 ? N : F, N, q[0], H(...q), q[1], k++, m); } }
      run = [];
    } yield;
  }
}
export function* build(s, env, out) { yield* s.k === 'hill' ? hill(s, env, out) : s.k === 'hill-foot' ? foot(s, env, out) : s.k.startsWith('pool') ? pool(s, env, out) : s.k.startsWith('kids') ? kids(s, env, out) : s.k === 'huts' ? huts(s, env, out) : s.k === 'wall' ? wall(s, env, out) : s.k === 'rose' ? rose(s, env, out) : bed(s, env, out); }
