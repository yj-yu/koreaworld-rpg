// What makes Seoul's large parks recognisable, at their real places. Drawn by kit.js, out of the main bundle.
//   Haneul Park (World Cup Park): the zigzag timber stairs (291 steps on the south east side, and the one on the north west side), the stairs of
//   Noeul Park, rope fences along the field paths, the bowl shaped lookout, five small wind turbines, landfill gas
//   wells, the metasequoia path sign. Olympic Park: the log palisade below the wall of Mongchontoseong, the lone tree on its lawn (나홀로나무), the
//   thatched hut on the wildflower hill (들꽃마루). Seoul Forest: the sika deer run with its fence and feed machine. Seonyudo: the garden of ivy grown
//   concrete columns. Name stones at park entrances and shade huts on Noeul Park.
//   Facts: stairs, paths and the ring round the lookout follow OpenStreetMap ways (ODbL) of the road chunks. Seoul city news (mediahub.seoul.go.kr):
//   291 steps, lookout 13.5 m wide and 4.6 m high, a name stone near the top of the stairs, gas wells all over the hill;
//   post holes every 1.8 m, 30 to 40 cm wide, palisade 2 m or more, on the north west and north east outer slopes; an oriental
//   arborvitae of about 10 m; a thatched hut on top of 들꽃마루; a feed machine beside the deer run of the eco forest; columns kept from the clear water tank.
//   Korea JoongAng Daily: five windmills of 30 m with 8 m rotors on the ridge of the hill.
//   ESTIMATES: every other size, colour and construction detail, and the exact spots of turbines, wells, palisade, lone tree, deer run, columns, huts,
//   signs and name stones (of the stones only the one of Haneul Park is reported by a source; the others stand for the entrance signs there).
//   Season: ivy is bare in winter, deer wear the plain grey brown winter coat.
import { sculpt, hash, tint, mix } from './kit.js';

export const id = 'big-parks', R = 220, FINE = 60;
const { hypot, sin, cos, PI, max, min, floor, atan2, round } = Math;
const WOOD = [.56, .49, .41], DARK = [.44, .37, .30], STEEL = [.60, .62, .62], RUST = [.42, .35, .30], STONE = [.56, .55, .52], CONC = [.58, .57, .54], ROPE = [.66, .59, .45], THATCH = [.51, .45, .35], GREEN = [.22, .31, .26];

const STAIRS = { // OSM ways, bottom to top; every stretch is one site
  haneul: [[-7672.9, 61.7], [-7688.5, 68.6], [-7683.3, 45.6], [-7700.7, 53.9], [-7696.2, 36.7], [-7712.6, 47.8], [-7710.3, 26.4], [-7730.4, 37.5], [-7732, 17.6], [-7750.8, 32.7], [-7748.9, 18]],
  west: [[-8577.9, -340.5], [-8578.2, -328.2], [-8564.4, -331.6], [-8563.9, -317.8], [-8549.1, -320.2], [-8550.2, -306], [-8537.6, -306.8], null, [-8535.6, -295.5], [-8523.2, -297.9], [-8522.8, -283.5], [-8508.9, -286], [-8508.6, -272.4], [-8495.1, -274.4], [-8494.2, -261.2], [-8480.5, -263.3]],
};
// [kind, x, z, yaw (0 faces +z, south), r, data]
const FIXED = [
  ['bowl', -8104, 11.3, 1.35, 60], ['tree', 12441, 4927, 0, 60], ['thatch', 12652, 5484, .5, 30], ['columns', -6824.5, 2550, .558, 20],
  ['pale', 12533, 4707, 0, -90, [[12516, 4729], [12524, 4718], [12538.5, 4698]], -1], ['pale', 12684, 4702, 0, -90, [[12676, 4680], [12688, 4711], [12694, 4727]], 1],
  ...[[-8424, -157], [-8351, -103], [-8279, -47], [-8204, 9], [-8130, 65]].map((p, i) => ['mill', p[0] - 6, p[1] + 9, 3.6 + i * .04, 260]),
  ['stone', -7995, -304, 2.2, 0, '하늘공원', 1], ['stone', -8752, -902, 1.6, 0, '노을공원', 1], ['stone', -4968, 4632, .9, 0, '여의도공원', 0], ['stone', -5226, 8026, 2.9, 0, '보라매공원', 0], ['stone', 5240, 10752, .3, 0, '매헌시민의숲', 0],
  ['stone', 410, 5092, .1, 0, '용산가족공원', 0], ['stone', 5663, 2588, 1.7, 0, '서울숲', 1], ['stone', 5858, -5903, 1.5, 0, '북서울꿈의숲', 0], ['stone', -6672, 2680, 1.9, 0, '선유도공원', 1],
  ['sign', -7913, 397, .9, 0], ['sign', -8690, -98, -.7, 0], ['deer', 5022, 2549, 2.7, -100, 4], ['deer', 4984, 2524, 1, -100, 3], ['feed', 5011, 2566.5, -.41, 0],
];
const RUN = [[4968, 2516], [4988, 2508.5], [5007, 2505], [5030, 2507.8], [5047, 2513.5], [5058, 2521.5], [5070, 2534], [5040, 2549.5], [5006, 2564.5], [4995, 2568], [4982, 2543.5]]; // deer fence, 4 m inside the paths round it

// kinds that are drawn from less than R: a negative radius shortens the distance, their small parts are a site of their own
const SPLIT = { stair: -194, pale: -178, run: -200, well: -192 };

export async function load(env) {
  const J = await env.json('nature/big-parks.json'), L = [], add = (k, kind, x, z, r, o) => { L.push({ k, kind, x, z, r, ...o }); if (SPLIT[kind]) L.push({ k: k + '+', kind, x, z, r: SPLIT[kind], fine: true, ...o }); };
  FIXED.forEach(([kind, x, z, yaw, r, a, b], i) => add(kind + i, kind, x, z, r, { yaw, a, b }));
  for (const w in STAIRS) STAIRS[w].forEach((p, i, A) => { const q = A[i + 1]; if (p && q) add(`stair-${w}${i}`, 'stair', (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -120, { p, q, n: A[i + 2], first: !A[i - 1] }); });
  RUN.forEach((p, i) => { const q = RUN[(i + 1) % RUN.length]; add('run' + i, 'run', (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -100, { p, q }); });
  // rope fences are only drawn close by: a negative radius shortens the drawing distance of one site
  J.seg.forEach((s, i) => { const n = s.length - 2, p = s.slice(0, n).map(v => v / 10), x = p[(n >> 2) * 2], z = p[(n >> 2) * 2 + 1], o = { p, m: [s[n], s[n + 1]], s: i }; if (hash(i, 7) < .7) add('rope' + i, 'rope', x, z, -192, o); });
  J.well.forEach(([x, z], i) => add('well' + i, 'well', x, z, -120, { yaw: hash(i, 3) * 6 })); J.hut.forEach(([x, z], i) => add('hut' + i, 'hut', x, z, 0, { yaw: hash(i, 4) * 6 }));
  return L;
}
export const sites = (L, x, z, R) => L.filter(s => (x - s.x) ** 2 + (z - s.z) ** 2 < (R + s.r) ** 2 && R + s.r > 0);

const quad = (S, a, b, c, d, o, col) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], k = (u[1] * v[2] - u[2] * v[1]) * o[0] + (u[2] * v[0] - u[0] * v[2]) * o[1] + (u[0] * v[1] - u[1] * v[0]) * o[2]; return k < 0 ? S.quad(a, d, c, b, col) : S.quad(a, b, c, d, col); };
// squared timber from a to b (foot line), w wide, h high; open at the ends, bottom only when asked
function beam(S, a, b, w, h, col, under = false) {
  const dx = b[0] - a[0], dz = b[2] - a[2], l = hypot(dx, dz) || 1, u = -dz / l * w / 2, v = dx / l * w / 2, A = (p, s, y) => [p[0] + u * s, p[1] + y, p[2] + v * s];
  quad(S, A(a, -1, h), A(b, -1, h), A(b, 1, h), A(a, 1, h), [0, 1, 0], tint(col, 1.08));
  for (const s of [-1, 1]) quad(S, A(a, s, 0), A(b, s, 0), A(b, s, h), A(a, s, h), [u * s, 0, v * s], col);
  if (under) quad(S, A(a, -1, 0), A(b, -1, 0), A(b, 1, 0), A(a, 1, 0), [0, -1, 0], tint(col, .8));
}
// free spot near x, z, always the same one
function* snap(env, x, z, r) { for (let i = 0; i < 40; i++) { const t = i * 2.4, d = Math.sqrt(i) * 1.7, u = x + cos(t) * d, v = z + sin(t) * d; if (env.free(u, v, r) && Math.abs(env.H(u + r, v) - env.H(u - r, v)) < r * .7 && Math.abs(env.H(u, v + r) - env.H(u, v - r)) < r * .7) return [u, v]; yield; } return null; }
const low = (env, x, z, r) => min(env.H(x, z), env.H(x + r, z), env.H(x - r, z), env.H(x, z + r), env.H(x, z - r));

const make = {
  // one stretch of the zigzag stairs: plank treads, squared posts, two rails and a top rail on both sides, then the landing at its far end
  * stair({ p, q, n, first }, env, { far, near }) {
    far.at(0, 0, 0); near.at(0, 0, 0);
    const L = hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], N = [-d[1], d[0]], HW = 1.3, a = first ? 0 : 1.6, b = n ? L - 1.6 : L, H = env.H;
    const P = (s, o) => [p[0] + d[0] * s + N[0] * o, p[1] + d[1] * s + N[1] * o], top = s => max(H(...P(s, -HW)), H(...P(s, HW)), H(...P(s, 0))) + .07;
    const k = max(1, round((b - a) / .6)), up = top(b) >= top(a) ? 1 : -1; let y0 = null;
    for (let i = 0; i < k; i++) {
      const s0 = a + (b - a) * i / k, s1 = a + (b - a) * (i + 1) / k, y = top((s0 + s1) / 2), c = tint(WOOD, .92 + hash(i, p[0], 3) * .2), A = P(s0, -HW), B = P(s0, HW), C = P(s1, HW), D = P(s1, -HW);
      quad(near, [A[0], y, A[1]], [B[0], y, B[1]], [C[0], y, C[1]], [D[0], y, D[1]], [0, 1, 0], c);
      if (y0 !== null && Math.abs(y - y0) > .004) quad(near, [A[0], y, A[1]], [B[0], y, B[1]], [B[0], y0, B[1]], [A[0], y0, A[1]], [-d[0] * (y > y0 ? 1 : -1), 0, -d[1] * (y > y0 ? 1 : -1)], DARK);
      const e = up > 0 ? s0 : s1 - .05, E = P(e, -HW), F = P(e + .05, HW), G = P(e + .05, -HW), I = P(e, HW); quad(near, [E[0], y + .006, E[1]], [I[0], y + .006, I[1]], [F[0], y + .006, F[1]], [G[0], y + .006, G[1]], [0, 1, 0], [.55, .50, .38]); // worn nosing strip
      y0 = y; if (i % 8 === 7) yield;
    }
    for (const o of [-1, 1]) quad(far, [...P(a, o * HW).slice(0, 1), top(a) - .02, P(a, o * HW)[1]], [P(b, o * HW)[0], top(b) - .02, P(b, o * HW)[1]], [P(b, o * HW)[0], top(b) - .5, P(b, o * HW)[1]], [P(a, o * HW)[0], top(a) - .5, P(a, o * HW)[1]], [N[0] * o, 0, N[1] * o], DARK);
    const lines = [[], []]; for (let i = 0, m = max(1, round((b - a) / 2.3)); i <= m; i++) [-1, 1].forEach((o, j) => { const s = a + (b - a) * i / m, u = P(s, o * (HW - .02)); lines[j].push([u[0], top(s), u[1]]); });
    if (n) { // landing: eight sided deck, its outer edge railed round the turn
      const e = [n[0] - q[0], n[1] - q[1]], l = hypot(...e), f = [e[0] / l, e[1] / l], t = [d[0] - f[0], d[1] - f[1]], tl = hypot(...t) || 1, M = [-f[1], f[0]], y = max(top(b), H(q[0] + f[0] * 1.6, q[1] + f[1] * 1.6) + .07), out = d[0] * f[1] - d[1] * f[0] > 0 ? 0 : 1, sg = out ? 1 : -1;
      const O = Array.from({ length: 8 }, (_, i) => [q[0] + cos(i * PI / 4 + .39) * 2.1, q[1] + sin(i * PI / 4 + .39) * 2.1]); far.slab(O, y - .55, y - .005, DARK, { top: tint(WOOD, .96) });
      const c = [q[0] + t[0] / tl * 1.95, q[1] + t[1] / tl * 1.95], g = o => [q[0] + f[0] * 1.6 + M[0] * o * (HW - .02), q[1] + f[1] * 1.6 + M[1] * o * (HW - .02)];
      const A = g(sg); lines[out].push([c[0], y, c[1]], [A[0], y, A[1]]);
    }
    for (const Q of lines) for (let i = 0; i < Q.length; i++) {
      const u = Q[i], v = Q[i + 1], t = .94 + hash(u[0] * 10, i) * .12; far.box(u[0], u[1] - .25, u[2], .1, 1.36, .1, tint(WOOD, t * .9), { yaw: atan2(-d[1], d[0]) });
      if (v) { const r = (S, y, w, h) => beam(S, [u[0], u[1] + y, u[2]], [v[0], v[1] + y, v[2]], w, h, tint(WOOD, t)); r(far, 1.08, .13, .05); r(near, .62, .05, .09); r(near, .26, .05, .09); }
    }
  },

  // the lookout "bowl that holds the sky": steel ribs opening upwards, timber hoops, a deck inside reached by steps through a doorway
  * bowl({ x, z, yaw }, env, out) {
    const { far, near } = out, y = env.H(x, z), n = 28, rad = t => 4.3 + 2.45 * t ** .75, pt = (i, t, o = 0) => { const a = i / n * 2 * PI, r = rad(t) + o; return [sin(a) * r, t * 4.6, cos(a) * r]; };
    for (const S of [far, near]) S.at(x, y, z, yaw);
    const ring = r => Array.from({ length: n }, (_, i) => [sin(i / n * 2 * PI) * r, cos(i / n * 2 * PI) * r]);
    far.slab(ring(4.75), -1.4, .12, CONC); yield;
    const door = i => i < 1 || i >= n - 1;
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { if (i === 0 && k < 2) continue; far.bar(pt(i, k / 3), pt(i, (k + 1) / 3), .075, .065, 4, RUST); } if (i % 6 === 5) yield; }
    for (let h = 0; h < 13; h++) { const t = .05 + h * .073, S = h % 2 ? near : far; for (let i = 0; i < n; i++) { if (door(i) && t < .58) continue; const a = pt(i, t, .07), b = pt(i + 1, t, .07), c = tint([.58, .51, .42], .86 + hash(h, i, 8) * .28), e = .19, w = [a, b, [b[0] * 1.012, b[1] + e, b[2] * 1.012], [a[0] * 1.012, a[1] + e, a[2] * 1.012]], m = [a[0] + b[0], 0, a[2] + b[2]]; quad(S, ...w, m, c); quad(S, ...w, m.map(v => -v), tint(c, .8)); } yield; }
    for (let i = 0; i < n; i++) far.bar(pt(i, 1), pt(i + 1, 1), .09, .09, 5, tint(RUST, 1.1));
    yield; far.slab(ring(5.9), 3.32, 3.46, DARK, { top: tint(WOOD, 1.05) });
    for (let i = 0; i < 11; i++) near.box(0, 0, 5.3 - i * .3, 2, .17 * (i + 1), .3, tint(DARK, .95 + (i & 1) * .1), { top: WOOD });
    for (const s of [-1, 1]) { far.box(s * 1.15, 0, 5.75, .16, 2.72, .16, RUST); near.bar([s * .95, .95, 5.4], [s * .95, 2.75, 2.3], .03, .03, 5, STEEL); near.bar([s * .95, 0, 5.4], [s * .95, .95, 5.4], .03, .03, 5, STEEL); }
    far.box(0, 2.72, 5.75, 2.5, .2, .18, RUST, { bottom: true }); out.solid(x, z, 4.4, y + 4.6);
  },

  // 30 m wind turbine with an 8 m rotor
  * mill({ x, z, yaw, k }, env, out) {
    const { far, near } = out, y = low(env, x, z, 1.4), W = [.84, .85, .85], sp = hash(k.length, x, 4) * 2; far.at(x, y, z, yaw); near.at(x, y, z, yaw);
    far.box(0, -1.6, 0, 3, 2.1, 3, CONC); let r = .52; for (const [a, b] of [[.5, 9], [9, 17.5], [17.5, 25.6]]) { far.bar([0, a, 0], [0, b, 0], r, r -= .1, 10, W); near.bar([0, b - .08, 0], [0, b + .08, 0], r + .05, r + .05, 10, tint(W, .85)); }
    far.bar([0, 26, -1.35], [0, 26, .55], .3, .42, 8, W, 2); far.bar([0, 26, .6], [0, 26, 1.15], .36, .08, 8, tint(W, .93), 1); far.box(0, 26.4, -1.5, .05, .9, .7, W);
    for (let b = 0; b < 3; b++) { const t = sp + b * 2 * PI / 3, u = [sin(t), cos(t)], v = [cos(t), -sin(t)], P = (l, w, d) => [u[0] * l + v[0] * w, 26 + u[1] * l + v[1] * w, .8 + d], S = [[.3, .12, .12, .1], [1, .34, .3, .06], [4, .1, .06, .03]];
      for (let i = 0; i < 2; i++) { const [l0, a0, e0, d0] = S[i], [l1, a1, e1, d1] = S[i + 1], A = [P(l0, a0, -d0), P(l1, a1, -d1), P(l1, -e1, d1), P(l0, -e0, d0)]; quad(far, ...A, [0, 0, 1], W); quad(far, ...A, [0, 0, -1], tint(W, .9)); } }
    near.box(0, .5, .46, .66, 1.95, .1, [.55, .58, .58]); near.box(1, .5, .9, .7, 1.1, .4, [.42, .47, .45]); // tower door, switch cabinet
    out.solid(x, z, .6, y + 25);
  },

  // round posts with a slack rope between the path and the field
  * rope({ p, m }, env, { far }) {
    far.at(0, 0, 0); for (let g = 0; g < 2; g++) { let last = null; for (let q = 0; q <= 24; q += 4) {
      const i = min(p.length / 2 - 2, q >> 2) * 2, t = q / 4 - i / 2; if (t > 1 || !(m[g] >>> min(23, q) & 1)) { last = null; continue; }
      const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = hypot(dx, dz) || 1, o = g ? -1.62 : 1.62, x = p[i] + dx * t - dz / l * o, z = p[i + 1] + dz * t + dx / l * o, y = env.H(x, z), v = hash(x * 10, z * 10) * .1;
      far.bar([x, y - .2, z], [x + v * .5, y + .74 + v, z], .055, .05, 4, tint(WOOD, .85 + v * 3), 1); const e = [x, y + .64 + v, z];
      if (last) { const c = [(e[0] + last[0]) / 2, (e[1] + last[1]) / 2 - .13, (e[2] + last[2]) / 2]; far.bar(last, c, .014, .014, 3, ROPE); far.bar(c, e, .014, .014, 3, ROPE); } last = e;
    } yield; }
  },

  // landfill gas well: capped standpipe with valve and header pipe on a pad inside a low mesh fence
  * well({ x, z, yaw }, env, out) {
    const { far, near } = out, y = env.H(x, z), S = far; S.at(x, y, z, yaw); near.at(x, y, z, yaw); S.box(0, -.35, 0, 1.7, .43, 1.7, CONC); const c = [.50, .54, .55];
    S.bar([0, .05, 0], [0, 1, 0], .13, .13, 9, c); S.bar([0, 1, 0], [0, 1.05, 0], .21, .21, 9, tint(c, .9), 2); S.bar([0, 1.06, 0], [0, 1.11, 0], .21, .21, 9, c, 2);
    S.bar([.1, .72, 0], [.62, .72, 0], .06, .06, 7, c); S.bar([.62, .72, 0], [.62, 0, 0], .06, .06, 7, c, 0); near.rock(.62, .72, 0, .085, .085, .085, c, { rough: 0, sunk: .5, sides: 7, smooth: true });
    near.bar([.34, .72, 0], [.34, .95, 0], .02, .02, 5, DARK); for (let i = 0; i < 8; i++) { const a = i * PI / 4, b = a + PI / 4; near.bar([.34 + cos(a) * .1, .95, sin(a) * .1], [.34 + cos(b) * .1, .95, sin(b) * .1], .012, .012, 3, [.62, .16, .13]); near.box(cos(a) * .17, 1.1, sin(a) * .17, .03, .025, .03, [.36, .36, .35]); }
    for (let i = 0; i < 4; i++) { const a = i * PI / 2, u = [cos(a) * 1.2, -sin(a) * 1.2], v = [sin(a) * 1.2, cos(a) * 1.2], A = [u[0] + v[0], u[1] + v[1]], B = [u[0] - v[0], u[1] - v[1]]; S.box(A[0], -.3, A[1], .06, 1.55, .06, GREEN); beam(S, [A[0], 1.17, A[1]], [B[0], 1.17, B[1]], .04, .04, GREEN, true); for (let h = 0; h < 5; h++) beam(near, [A[0], .12 + h * .21, A[1]], [B[0], .12 + h * .21, B[1]], .012, .012, GREEN); for (let h = 1; h < 12; h++) { const t = h / 12, X = A[0] + (B[0] - A[0]) * t, Z = A[1] + (B[1] - A[1]) * t; near.bar([X, .1, Z], [X, 1.17, Z], .008, .008, 3, GREEN); } }
    near.box(0, .62, 1.235, .62, .34, .015, [.86, .86, .82]); near.box(0, .86, 1.245, .62, .1, .01, [.75, .18, .14]);
    const n = [sin(yaw), cos(yaw)]; out.text('매립가스 포집정', x + n[0] * 1.255, z + n[1] * 1.255, ...n, .26, y + .69, .09); out.text('화기엄금', x + n[0] * 1.262, z + n[1] * 1.262, ...n, .16, y + .87, .075, [.95, .95, .93]); out.solid(x, z, 1.1, y + 1.2);
  },

  // log palisade: a stout post every 1.8 m, thinner logs between them, two ties lashed behind
  * pale({ a, b }, env, { far, near, solid }) {
    far.at(0, 0, 0); near.at(0, 0, 0); let i = 0, s = 0; const LOG = [.52, .46, .39];
    for (let j = 0; j + 1 < a.length; j++) {
      const [x0, z0] = a[j], dx = a[j + 1][0] - x0, dz = a[j + 1][1] - z0, l = hypot(dx, dz), n = [-dz / l * b, dx / l * b];
      for (; s < l; s += .3, i++) {
        const big = i % 6 === 0, h = hash(i, x0, 5), g = hash(i, x0, 6), x = x0 + dx * s / l + n[0] * (g - .5) * .05, z = z0 + dz * s / l + n[1] * (g - .5) * .05, y = env.H(x, z), r = big ? .165 : .092 + h * .035, t = y + (big ? 2.3 : 1.92) + h * .22, c = tint(mix(LOG, [.57, .55, .51], g * .7), .85 + h * .25), k = [x + (h - .5) * .06, t, z + (g - .5) * .06];
        far.bar([x, y - .4, z], k, r, r * .93, big ? 7 : 5, c); far.bar(k, [k[0], t + (big ? .16 : .09), k[2]], r * .93, big ? .05 : .02, big ? 7 : 5, tint(c, 1.18), big ? 1 : 0);
        if (big) { const X = x + dx * 1.8 / l, Z = z + dz * 1.8 / l; if (s + 1.8 < l + .9) for (const v of [.62, 1.5]) far.bar([x - n[0] * .16, y + v, z - n[1] * .16], [X - n[0] * .16, env.H(X, Z) + v, Z - n[1] * .16], .062, .056, 5, tint(LOG, .85)); for (const v of [.6, 1.48]) near.bar([x, y + v - .05, z], [x, y + v + .13, z], .18, .18, 7, [.47, .40, .30]); solid(x + dx / l * .9, z + dz / l * .9, .5, y + 2.2); }
        if (i % 8 === 7) yield;
      } s -= l;
    }
  },

  // 나홀로나무: a broad, dense oriental arborvitae of about 10 m, alone on the lawn
  * tree({ x, z }, env, out) {
    const { far, near } = out, y = env.H(x, z), c0 = env.winter ? [.25, .29, .17] : [.22, .33, .15]; far.at(x, y, z); near.at(x, y, z);
    const rad = t => 3.15 * (t < .3 ? .74 + .26 * sin(t / .3 * PI / 2) : cos((t - .3) / .7 * PI / 2) ** .74), Y = t => 1.1 + t * 8.8, bump = (a, t) => 1 + .07 * sin(a * 3 + t * 9) + .05 * sin(a * 5 - t * 17 + 1) + .03 * sin(t * 40 + a * 2);
    far.bar([0, -.3, 0], [.05, 1.9, 0], .34, .24, 8, [.46, .39, .33]); near.bar([.02, .5, 0], [.9, 2.1, .4], .13, .08, 6, [.44, .37, .31]); near.bar([0, .6, 0], [-.8, 2.1, -.5], .12, .07, 6, [.44, .37, .31]);
    const sd = 14, rows = 9, V = (i, j) => { const t = i / rows, a = (j % sd + (i & 1) * .5) / sd * 2 * PI, k = rad(t) * bump(a, t) * .93; return [sin(a) * k, Y(t) - (i ? 0 : .1), cos(a) * k]; }, nv = v => { const l = hypot(v[0], v[2]) || 1; return [v[0] / l * .8, .55, v[2] / l * .8]; };
    for (let i = 0; i < rows; i++) for (let j = 0; j < sd; j++) { const a = V(i, j), b = V(i, j + 1), c = V(i + 1, j + 1), d = V(i + 1, j); far.quad(a, b, c, d, tint(c0, .62 + i * .02 + hash(i, j, 2) * .1), [nv(a), nv(b), nv(c), nv(d)]); } yield;
    quad(far, [-1.7, 1.12, -1.7], [1.7, 1.12, -1.7], [1.7, 1.12, 1.7], [-1.7, 1.12, 1.7], [0, -1, 0], tint(c0, .4));
    // upright, finely cut sprays all over the crown
    const M = 860; for (let i = 0; i < M; i++) { const t = ((i + .5) / M) ** 1.1, a = i * 2.39996, h = hash(i, 3), g = hash(i, 4), r = rad(t) * bump(a, t) * (.92 + h * .07), w = .3 + h * .24, u = .5 + g * .36, tw = a + (g - .5) * 1.2, c = tint(mix(c0, env.winter ? [.42, .39, .22] : [.38, .47, .22], g * .4), .92 + h * .2), ux = cos(tw) * w / 2, uz = -sin(tw) * w / 2, y0 = Y(t) - u * .45, ox = sin(a), oz = cos(a), n = [ox * .8, .55, oz * .8], S = i % 5 > 2 ? near : far, m = y0 + u * (.42 + g * .2), l = (h - .5) * w;
      S.quad([ox * r, y0, oz * r], [ox * (r + .07) + ux, m, oz * (r + .07) + uz], [ox * (r + .02) + ux * l, y0 + u, oz * (r + .02) + uz * l], [ox * (r + .07) - ux, m - .06, oz * (r + .07) - uz], c, [n, n, n, n]); if (i % 60 === 59) yield; }
    out.solid(x, z, .4, y + 9);
  },

  // thatched hut on the wildflower hill, after an old farmhouse: log posts, low plank floor, deep straw eaves
  * thatch(s, env, out) { yield* hut(s, env, out, true); },
  * hut(s, env, out) { yield* hut(s, env, out, false); },

  // columns of the former clear water tank, kept when its roof was taken off, grown over with ivy
  * columns({ x, z, yaw }, env, { far, near, solid }) {
    const leaf = env.bare ? null : [.24, .37, .16];
    for (let i = 0; i < 30; i++) {
      const u = (i % 6 - 2.5) * 4.6, v = (floor(i / 6) - 2) * 4.4, X = x + cos(yaw) * u - sin(yaw) * v, Z = z + sin(yaw) * u + cos(yaw) * v; if (!env.free(X, Z, .8)) { yield; continue; }
      const y = low(env, X, Z, .4), h = 3.35 + (hash(i, 1) < .2 ? -.5 * hash(i, 2) : 0), c = tint([.53, .52, .48], .88 + hash(i, 3) * .2); far.at(X, y, Z, -yaw); near.at(X, y, Z, -yaw); solid(X, Z, .3, y + h);
      far.box(0, -.3, 0, .46, .3 + h, .46, c, { top: tint(c, .75) }); near.box((hash(i, 5) - .5) * .2, h - .02, (hash(i, 6) - .5) * .2, .24, .07, .2, tint(c, .85), { yaw: i }); for (const u of [-.13, .13]) near.bar([u, h, .1], [u * 1.2, h + .16 + hash(i, u * 100) * .1, .12], .011, .011, 3, RUST); // cut top with a few bars left
      const cov = h * (.5 + hash(i, 4) * .5), n = 8, rows = 4, V = (g, j) => { const t = g / rows, a = (j % n + (g & 1) * .5) / n * 2 * PI, q = (g === rows ? .3 : .345 + hash(i * 9 + g, j % n, 5) * (leaf ? .13 : .05)), sq = q / max(Math.abs(sin(a)), Math.abs(cos(a))) ** .45; return [sin(a) * sq, t * cov - (g ? hash(i, j % n, 6 + g) * .5 : .1), cos(a) * sq]; };
      if (leaf) for (let g = 0; g < rows; g++) for (let j = 0; j < n; j++) { if (g > 1 && hash(i, j, g + 30) < .16 * g) continue; const a = V(g, j), b = V(g, j + 1), d = V(g + 1, j), e = V(g + 1, j + 1); quad(far, a, b, e, d, [a[0] + b[0], .1, a[2] + b[2]], tint(leaf, .7 + hash(i, g * 8 + j, 7) * .35)); }
      if (leaf) for (let q = 0; q < 26; q++) { const a = hash(i, q, 40) * 6.3, H = hash(i, q, 41) * cov * .95, l = (hash(i, q, 43) - .5) * .1, A = [sin(a) * .44, H, cos(a) * .44], ux = cos(a) * .1, uz = -sin(a) * .1, T = [A[0] + cos(a) * l + sin(a) * .06, H - .2, A[2] - sin(a) * l + cos(a) * .06]; near.tri([A[0] - ux, H, A[2] - uz], [A[0] + ux, H, A[2] + uz], T, tint(leaf, .9 + hash(i, q, 44) * .5)); near.tri([A[0] + ux, H, A[2] + uz], [A[0] - ux, H, A[2] - uz], T, leaf); }
      else for (let f = 0; f < 4; f++) { const a = f * PI / 2, P = (w, H) => [cos(a) * w + sin(a) * .238, H, -sin(a) * w + cos(a) * .238]; // bare stems spreading up from the foot
        quad(near, P(-.225, 0), P(.225, 0), P(.2, .25 + hash(i, f, 8) * .5), P(-.18, .2 + hash(i, f, 9) * .6), [sin(a), 0, cos(a)], tint(c, .72));
        for (let q = 0; q < 4; q++) { let w = (hash(i, f * 6, 50) - .5) * .25 + (hash(i * 4 + f, q, 51) - .5) * .06, H = q > 1 ? cov * hash(i * 4 + f, q, 52) * .4 : 0, d = .011 - q * .0014; const top = H + (cov - H) * (.6 + hash(i * 4 + f, q, 53) * .4); for (let g = 0; g < 2; g++) { const w1 = max(-.21, min(.21, w + (hash(i * 4 + f, q * 3 + g, 54) - .5) * .3)), H1 = H + (top - H) / (2 - g), e = d * .72; quad(near, P(w - d, H), P(w + d, H), P(w1 + e, H1), P(w1 - e, H1), [sin(a), 0, cos(a)], tint([.30, .24, .19], .85 + hash(i, q, 55) * .4)); w = w1; H = H1; d = e; } } }
      yield;
    }
  },

  // name stone: a long natural boulder with a dressed face on a low plinth
  * stone({ x, z, yaw, a, b }, env, out) {
    const s = yield* snap(env, x, z, 1.9); if (!s) return; [x, z] = s; const { far, near } = out, y = low(env, x, z, .8), w = max(1.15, .27 * a.length + .3), h = .95 + b * .25, c = b ? [.62, .59, .55] : [.60, .59, .56]; far.at(x, y, z, yaw); near.at(x, y, z, yaw);
    const n = 14, O = Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI, k = .9 + hash(i, a.length, a.charCodeAt(0)) * .13, u = cos(t), v = sin(t); return [Math.sign(u) * Math.abs(u) ** .55 * w * k, .3 + h / 2 + Math.sign(v) * Math.abs(v) ** .6 * h * .56 * (v < 0 ? 1 : k)]; });
    const L = (k, d, dy = 0) => O.map(([u, v]) => [u * k, .3 + (v - .3) * k + dy, d]), rings = [L(.8, -.36, .02), L(1, -.16), L(1, .14), L(.93, .3, .015)];
    for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = rings[r][i], B = rings[r][j]; quad(far, A, B, rings[r + 1][j], rings[r + 1][i], [A[0] + B[0], A[1] + B[1] - .6 - h, 0], tint(c, .84 + hash(i, r, 7) * .24)); }
    const F = rings[3], K = rings[0]; for (let i = 1; i < n - 1; i++) { far.tri(F[0], F[i], F[i + 1], tint(c, 1.1)); far.tri(K[0], K[i + 1], K[i], tint(c, .85)); }
    far.box(0, -.35, 0, w * 2 + .5, .55, 1.15, tint(STONE, .9), { taper: .97, top: STONE }); far.rock(w + .5, 0, .2, .34, .24, .28, tint(c, .9), { seed: 3 }); near.rock(-w - .45, 0, .3, .26, .2, .24, tint(c, 1), { seed: 5 });
    const N = [sin(yaw), cos(yaw)], H2 = min(.42, w * 1.5 / a.length); out.text(a, x + N[0] * .315, z + N[1] * .315, ...N, w * .78, y + .3 + h / 2 - H2 / 2, H2, [.13, .13, .12]);
    for (const k of [-.7, 0, .7]) out.solid(x + cos(yaw) * k * w, z - sin(yaw) * k * w, .4, y + .3 + h);
  },

  // timber board at the ends of the metasequoia path
  * sign({ x, z, yaw }, env, out) {
    const s = yield* snap(env, x, z, 1); if (!s) return; [x, z] = s; const { far, near } = out, y = low(env, x, z, .6); far.at(x, y, z, yaw); near.at(x, y, z, yaw);
    for (const u of [-.82, .82]) { far.bar([u, -.3, 0], [u, 2.15, 0], .08, .075, 7, tint(DARK, 1.05), 1); near.bar([u, 0, 0], [u, .1, 0], .095, .095, 7, STEEL, 1); }
    for (let i = 0; i < 3; i++) far.box(0, 1.27 + i * .21, .1, 1.94, .2, .05, tint(WOOD, .95 + hash(i, x) * .18), { bottom: true }); far.box(0, 1.98, .04, 2.05, .06, .28, DARK, { bottom: true });
    const N = [sin(yaw), cos(yaw)]; out.text('메타세쿼이아길', x + N[0] * .15, z + N[1] * .15, ...N, .8, y + 1.56, .23, [.93, .90, .80]); out.text('월드컵공원', x + N[0] * .15, z + N[1] * .15, ...N, .4, y + 1.33, .13, [.85, .82, .72]); out.solid(x, z, .3, y + 2);
  },

  // deer run: green mesh fence, posts about every 3.6 m
  * run({ p, q }, env, { far, near, solid }) {
    far.at(0, 0, 0); near.at(0, 0, 0); const l = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, round(l / 3.6)), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], yaw = atan2(-d[1], d[0]), P = (s, h) => { const x = p[0] + d[0] * s, z = p[1] + d[1] * s; return [x, env.H(x, z) + h, z]; };
    for (let i = 0; i < n; i++) {
      const s = l * i / n, e = l * (i + 1) / n, a = P(s, 0), b = P(e, 0), A = h => [a[0], a[1] + h, a[2]], B = h => [b[0], b[1] + h, b[2]]; far.box(a[0], a[1] - .4, a[2], .07, 2.35, .07, GREEN, { yaw }); near.box(a[0], a[1] - .1, a[2], .25, .16, .25, CONC, { yaw });
      beam(far, A(1.86), B(1.86), .045, .045, GREEN, true); beam(far, A(.12), B(.12), .045, .045, GREEN, true); for (const h of [.42, .72, 1.02, 1.42]) beam(near, A(h), B(h), .01, .012, GREEN);
      for (let j = 1; j < 11; j++) { const t = j / 11, X = a[0] + (b[0] - a[0]) * t, Y = a[1] + (b[1] - a[1]) * t, Z = a[2] + (b[2] - a[2]) * t; near.quad([X - d[0] * .006, Y + .13, Z - d[1] * .006], [X + d[0] * .006, Y + .13, Z + d[1] * .006], [X + d[0] * .006, Y + 1.88, Z + d[1] * .006], [X - d[0] * .006, Y + 1.88, Z - d[1] * .006], GREEN); near.quad([X + d[0] * .006, Y + .13, Z + d[1] * .006], [X - d[0] * .006, Y + .13, Z - d[1] * .006], [X - d[0] * .006, Y + 1.88, Z - d[1] * .006], [X + d[0] * .006, Y + 1.88, Z + d[1] * .006], GREEN); }
      for (let j = 0; j < 3; j++) { const c = P(s + (e - s) * (j + .5) / 3, 0); solid(c[0], c[2], .4, c[1] + 1.9); } yield;
    }
  },
  * deer({ x, z, yaw, a }, env, out) {
    for (let i = 0; i < a; i++) { const t = i * 2.2 + 1, r = i ? 1.6 + hash(i, a) * 2.6 : 0, u = x + cos(t) * r, v = z + sin(t) * r; if (!env.free(u, v, .5)) { yield; continue; } deer(out.far, out.far, u, env.H(u, v), v, yaw + (hash(i, a, 2) - .5) * 2.6, hash(i, a, 3) < .45, .9 + hash(i, a, 4) * .14, env.winter); out.solid(u, v, .35, env.H(u, v) + 1); yield; }
    // hay rack
    const y = env.H(x + 1.2, z + 1.6), S = out.far; S.at(x + 1.2, y, z + 1.6, yaw); for (const s of [-.8, .8]) { S.bar([s, -.1, -.35], [s, 1, .1], .035, .035, 5, DARK); S.bar([s, -.1, .35], [s, 1, -.1], .035, .035, 5, DARK); } S.box(0, .5, 0, 1.6, .08, .3, WOOD, { bottom: true }); S.rock(0, .62, 0, .78, .24, .3, [.56, .50, .31], { rough: .4, sunk: .25, sides: 8 });
  },
  // feed machine beside the fence, a plain cabinet
  * feed({ x, z, yaw }, env, out) {
    const { far, near } = out, y = low(env, x, z, .4), N = [sin(yaw), cos(yaw)]; far.at(x, y, z, yaw); near.at(x, y, z, yaw); far.box(0, -.2, 0, 1, .28, .8, CONC); far.box(0, .08, 0, .72, 1.5, .55, [.36, .45, .33]); far.box(0, 1.58, .03, .82, .07, .72, DARK, { bottom: true });
    near.box(0, .85, .28, .52, .42, .02, [.20, .23, .22]); near.box(0, 1.33, .28, .62, .2, .02, [.90, .88, .78]); near.box(-.16, .32, .29, .2, .16, .05, [.62, .63, .62]); near.box(.2, .6, .29, .07, .14, .03, [.7, .71, .7]); near.bar([.2, .52, .29], [.2, .52, .33], .05, .05, 8, STEEL, 1);
    for (let i = 0; i < 3; i++) near.box(-.16 + i * .16, .9, .295, .11, .26, .015, tint([.62, .48, .28], .9 + i * .1)); out.text('사슴 먹이', x + N[0] * .295, z + N[1] * .295, ...N, .27, y + 1.37, .12); out.solid(x, z, .4, y + 1.6); yield;
  },
};

function* hut({ x, z, yaw }, env, out, straw) {
  const s = yield* snap(env, x, z, 2.2); if (!s) return; [x, z] = s; const { far, near } = out, y = env.H(x, z), W = straw ? 1.75 : 1.5, D = 1.35, e = straw ? .75 : .55; far.at(x, y, z, yaw); near.at(x, y, z, yaw);
  for (const u of [-W, W]) for (const v of [-D, D]) { far.bar([u, -.4, v], [u, 2.25, v], .09, .08, 7, tint(DARK, 1.05)); far.rock(u, .02, v, .2, .12, .2, STONE, { seed: 3 + u, sides: 6, rows: 2 }); }
  far.box(0, .38, 0, W * 2 + .16, .1, D * 2 + .16, DARK, { bottom: true, top: WOOD }); for (let i = 0; i < 9; i++) { const v = -D + (i + .5) * D * 2 / 9; near.box(0, .48, v, W * 2 + .1, .03, D * 2 / 9 - .02, tint(WOOD, .92 + hash(i, x) * .22)); }
  for (const v of [-D, D]) far.box(0, 2.2, v, W * 2 + .5, .14, .14, DARK, { bottom: true }); for (const u of [-W, W]) { far.box(u, 2.2, 0, .14, .14, D * 2 + .4, DARK, { bottom: true }); near.box(u, .85, 0, .06, .07, D * 2, WOOD, { bottom: true }); for (let i = 1; i < 6; i++) near.box(u, .5, -D + i * D / 3, .045, .36, .045, WOOD); }
  near.box(0, .85, -D, W * 2, .07, .06, WOOD, { bottom: true }); for (let i = 1; i < 8; i++) near.box(-W + i * W / 4, .5, -D, .045, .36, .045, WOOD); far.box(0, 0, D + .4, .8, .24, .35, STONE);
  yield;
  // roof: rings from the eave to the ridge; straw is thick, rounded and uneven, planks are thin and straight
  const n = straw ? 26 : 4, ring = (k, h, i0) => Array.from({ length: n }, (_, i) => { const t = (i + (straw ? 0 : .5)) / n * 2 * PI, c = cos(t), q = sin(t), p = straw ? .5 : 1, f = straw ? 1 + (hash(i, i0, 9) - .5) * .05 : 1, u = straw ? Math.sign(c) * Math.abs(c) ** p : Math.sign(c), v = straw ? Math.sign(q) * Math.abs(q) ** p : Math.sign(q); return [u * ((W + e) * k + (1 - k) * .75) * f, h - (straw ? hash(i, i0, 4) * .05 : 0), v * (D + e) * k * f]; });
  const R = straw ? [ring(.97, 1.98, 0), ring(1, 2.06, 1), ring(1.015, 2.24, 2), ring(.95, 2.46, 3), ring(.8, 2.76, 4), ring(.58, 3.09, 5), ring(.3, 3.4, 6), ring(.03, 3.54, 7)] : [ring(1, 2.18, 0), ring(1.01, 2.25, 1), ring(.7, 2.62, 2), ring(.36, 3.03, 3), ring(.02, 3.42, 4)], C = straw ? THATCH : [.40, .34, .28];
  for (let r = 0; r + 1 < R.length; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = R[r][i], b = R[r][j]; quad(far, a, b, R[r + 1][j], R[r + 1][i], [a[0] + b[0], r < (straw ? 2 : 1) ? 0 : 5, a[2] + b[2]], tint(C, (straw ? [.6, .72, .9, .96, 1, .96, .94][r] : r ? .92 : .68) + hash(i, r, 6) * (straw ? .09 : .16))); }
  for (let i = 1; i + 1 < n; i++) far.tri(R[0][0], R[0][i], R[0][i + 1], tint(DARK, .7)); // underside
  yield;
  if (straw) {
    for (let i = 0; i < n; i += 2) for (let r = 1; r < 7; r++) near.bar(R[r][i].map((v, k) => v + (k === 1 ? .025 : 0)), R[r + 1][i].map((v, k) => v + (k === 1 ? .025 : 0)), .016, .016, 3, tint(ROPE, .75)); // straw ropes over the thatch
    far.bar([-.85, 3.5, 0], [.85, 3.5, 0], .13, .13, 6, tint(C, .82), 2); }
  for (const u of [-W, W]) for (const v of [-D, D]) out.solid(x + cos(yaw) * u + sin(yaw) * v, z - sin(yaw) * u + cos(yaw) * v, .16, y + 2.2);
}

// sika deer, about 0.85 m at the shoulder; grazing or looking up
function deer(S, F, x, y, z, yaw, graze, k, winter) {
  S.at(x, y, z, yaw); F.at(x, y, z, yaw); const C = winter ? [.47, .40, .33] : [.66, .45, .29], B = winter ? [.60, .55, .48] : [.70, .56, .42], D = tint(C, .72), P = (a, b, c) => [a * k, b * k, c * k];
  const loft = (Q, col, belly) => { const n = 8, T = Q.map(([v, h, rx, ry]) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI, c = cos(t), s = sin(t); return [P(s * rx, h + c * ry, v), [s, c, 0]]; })); for (let r = 0; r + 1 < T.length; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = T[r][i], b = T[r][j], c = T[r + 1][j], d = T[r + 1][i]; S.quad(a[0], d[0], c[0], b[0], i > 2 && i < 5 ? belly : col, [a[1], d[1], c[1], b[1]]); } for (const [t, o] of [[T[0], -1], [T[T.length - 1], 1]]) for (let i = 1; i + 1 < n; i++) o < 0 ? S.tri(t[0][0], t[i][0], t[i + 1][0], col) : S.tri(t[0][0], t[i + 1][0], t[i][0], col); };
  loft([[-.56, .70, .05, .08], [-.5, .69, .13, .17], [-.3, .67, .17, .2], [0, .64, .165, .2], [.26, .66, .15, .2], [.42, .7, .1, .15]], C, B);
  const nk = graze ? [0, .3, .86] : [0, 1.16, .66], hd = graze ? [0, .06, 1.04] : [0, 1.08, .93]; S.bar(P(0, .7, .32), P(...nk), .125 * k, .07 * k, 7, C); S.bar(P(...nk), P(...hd), .078 * k, .036 * k, 7, tint(C, 1.04), 2); S.rock(nk[0], nk[1] * k, nk[2] * k, .08 * k, .085 * k, .085 * k, C, { rough: 0, sunk: .5, sides: 7, rows: 2, smooth: true });
  F.box(0, hd[1] * k - .02, hd[2] * k + .005, .035, .035, .03, [.10, .09, .09]);
  for (const s of [-1, 1]) {
    const e = [s * .06, nk[1] + .05, nk[2] - .02], t = [s * .2, nk[1] + (graze ? .12 : .15), nk[2] - .06], w = [s * .1, nk[1] + .0, nk[2] - .05]; for (const o of [1, -1]) quad(S, P(...e), P(s * .15, nk[1] + .15, nk[2] - .03), P(...t), P(...w), [0, 0, o], o > 0 ? B : C);
    F.box(s * .066 * k, (nk[1] + (hd[1] - nk[1]) * .3 + .02) * k, (nk[2] + (hd[2] - nk[2]) * .3) * k, .02, .026, .026, [.06, .05, .05]);
    for (const [v, f] of [[.33, 1], [-.4, 0]]) { const o = (s > 0 ? .05 : -.04), kn = [s * .09, f ? .36 : .40, v + (f ? 0 : -.07) + o * .5], ft = [s * .09, .05, v + o]; S.bar(P(s * .09, .64, v), P(...kn), (f ? .06 : .09) * k, .03 * k, 5, C); S.bar(P(...kn), P(...ft), .026 * k, .018 * k, 5, D); S.box(ft[0] * k, 0, (ft[2] + .01) * k, .04, .06, .06, [.13, .11, .10]); }
    if (!winter) for (let i = 0; i < 9; i++) { const v = -.42 + i * .095, h = .72 + (i % 3) * .035, rx = .168; F.box(s * rx * k * .93, h * k, v * k, .012, .03, .03, [.90, .86, .78]); }
  }
  for (const s of [-1, 1]) quad(S, P(0, .82, -.545), P(s * .1, .72, -.525), P(s * .07, .58, -.535), P(0, .56, -.55), [0, 0, -1], [.85, .83, .78]); S.bar(P(0, .81, -.55), P(0, .64, -.6), .028 * k, .012 * k, 5, [.80, .77, .71]);
}

export function* build(s, env, out) {
  if (!SPLIT[s.kind]) return yield* make[s.kind](s, env, out);
  const none = () => {}, o = s.fine ? { far: sculpt(), near: out.far, solid: none, text: (...a) => out.text(...a) } : { far: out.far, near: sculpt(), text: none, solid: (...a) => out.solid(...a) }; yield* make[s.kind](s, env, o);
}
