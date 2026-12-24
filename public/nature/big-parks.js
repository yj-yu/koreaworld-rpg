// What makes Seoul's large parks recognisable, at their real places. Drawn by kit.js, out of the main bundle.
//   Haneul Park (World Cup Park): the zigzag timber stairs (291 steps on the south east side, and the one on the north west side), the stairs of
//   Noeul Park, rope fences along the field paths, the bowl shaped lookout, five small wind turbines, landfill gas
//   wells, the metasequoia path sign. Olympic Park: the log palisade below the wall of Mongchontoseong, the lone tree on its lawn (나홀로나무), the
//   thatched hut on the wildflower hill (들꽃마루). Seoul Forest: the sika deer run with its fence and feed machine. Seonyudo: the garden of ivy grown
//   concrete columns. Name stones at park entrances and shade huts on Noeul Park.
//   Boramae Park: the air park with eight retired aircraft (C-123K, F-4D, F-86F, F-5B, T-33A, T-37C, O-2A, UH-1B). Yeouido Park: the C-47 on the plaza and the moored moon balloon (서울달).
//   Facts: stairs, paths and the ring round the lookout follow OpenStreetMap ways (ODbL) of the road chunks. Seoul city news (mediahub.seoul.go.kr):
//   291 steps, lookout 13.5 m wide and 4.6 m high, a name stone near the top of the stairs, gas wells all over the hill;
//   post holes every 1.8 m, 30 to 40 cm wide, palisade 2 m or more, on the north west and north east outer slopes; an oriental
//   arborvitae of about 10 m; a thatched hut on top of 들꽃마루; a feed machine beside the deer run of the eco forest; columns kept from the clear water tank.
//   mediahub.seoul.go.kr names the eight types; aviationmuseum.eu their serial numbers; places and headings were read off a satellite picture
//   (looked at, not stored): sure for the C-123K, F-4D, T-33A, T-37C, O-2A and C-47, a best guess for the F-86F, F-5B (half under trees) and UH-1B.
//   Length, span and height are those of the types; paint, wheel pads, cockpit steps and boards are estimates.
//   Korea JoongAng Daily: five windmills of 30 m with 8 m rotors on the ridge of the hill.
//   ESTIMATES: every other size, colour and construction detail, and the exact spots of turbines, wells, palisade, lone tree, deer run, columns, huts,
//   signs and name stones (of the stones only the one of Haneul Park is reported by a source; the others stand for the entrance signs there).
//   Seouldal: 22 m across, up to 20
//   riders, flies to 130 m (culture.seoul.go.kr); its place is from the satellite picture; it is shown on the ground; crater print, net, gondola and fence are estimates.
//   Season: ivy is bare in winter, deer wear the plain grey brown winter coat.
import { sculpt, hash, tint, mix } from './kit.js';

export const id = 'big-parks', R = 220, FINE = 60;
const { hypot, sin, cos, PI, max, min, floor, atan2, round } = Math;
const WOOD = [.56, .49, .41], DARK = [.44, .37, .30], STEEL = [.60, .62, .62], RUST = [.42, .35, .30], STONE = [.56, .55, .52], CONC = [.58, .57, .54], ROPE = [.66, .59, .45], THATCH = [.51, .45, .35], GREEN = [.22, .31, .26];

const WALL = [.55, .60, .66];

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
  // retired aircraft of the Boramae air park: places and headings as they stand from above; the two of the north row between trees and the noses of the small ones are the best guess
  ['craft', -5158, 8006.2, 2.09, 0, 'c123'], ['craft', -5076.5, 8018.3, .8, 0, 'f4', 1], ['craft', -5071.5, 8000, -2.99, 0, 'f86', 1], ['craft', -5110.8, 8001.2, .37, 0, 'f5'], ['craft', -5137.3, 8020, 2.85, 0, 't33', 1], ['craft', -5121.5, 8023, 2.94, 0, 't37'], ['craft', -5107, 8025.5, 2.92, 0, 'o2'], ['craft', -5127.3, 7997, 1.37, 0, 'uh1'],
  ['craft', -5016.5, 4559, -.68, 40, 'c47'], ['moon', -4900.5, 4481, .6, 260], ['dock', -4900.5, 4481, .6, 0],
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

// ---- retired aircraft: +z is the nose, y up from the ground, metres; both sides are mirrored. Lengths, spans and heights are those of the types
const [SILVER, OLIVE, TAN, SEA, SOOT, GLASS, TYRE, BELLY] = [[.66, .67, .68], [.29, .31, .23], [.55, .47, .35], [.30, .37, .26], [.13, .13, .13], [.17, .22, .25], [.12, .12, .12], [.60, .61, .60]];
const WHITE = [.80, .80, .77], ORANGE = [.74, .33, .16], camo = (i, j, s = 0) => { const h = hash(i, j, s); return tint(h < .4 ? TAN : h < .72 ? SEA : OLIVE, .93 + h * .14); };
// hull through sections [z, y, half width, half height]; col(ring, side) or a colour, end colours for tail and nose; sq < 1: squarer section
function hull(S, Q, col, { n = 10, x = 0, tail = SOOT, nose = null, sq = 1, T = p => p } = {}) {
  const c = typeof col === 'function' ? col : () => col, G = Q.map(([z, y, a, b]) => Array.from({ length: n }, (_, i) => { const t = (i + .5) / n * 2 * PI, u = sin(t), v = cos(t); return [T([x + Math.sign(u) * Math.abs(u) ** sq * a, y + Math.sign(v) * Math.abs(v) ** sq * b, z]), [u, v, 0]]; }));
  for (let r = 0; r + 1 < G.length; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = G[r][i], b = G[r][j], d = G[r + 1][j], e = G[r + 1][i]; S.quad(a[0], e[0], d[0], b[0], c(r, i, n), [a[1], e[1], d[1], b[1]]); }
  for (const [t, o, k] of [[G[0], 0, tail], [G[G.length - 1], 1, nose]]) if (k) for (let i = 1; i + 1 < n; i++) o ? S.tri(t[0][0], t[i + 1][0], t[i][0], k) : S.tri(t[0][0], t[i][0], t[i + 1][0], k);
}
// lifting surface from [x, y, front z, back z] to the same at its tip, m pieces, th: thickness at both ends; side 0: both, 1 or -1: one
function wing(S, a, b, th, tp, top, bot, { m = 1, T = p => p } = {}) {
  const at = (t, s) => { const q = mix(a, b, t), h = (th + (tp - th) * t) / 2, M = q[2] + (q[3] - q[2]) * .35; return [[q[0] * s, q[1], q[2]], [q[0] * s, q[1] + h, M], [q[0] * s, q[1], q[3]], [q[0] * s, q[1] - h, M]].map(T); };
  for (const s of [-1, 1]) for (let i = 0; i < m; i++) { const A = at(i / m, s), B = at((i + 1) / m, s), t = typeof top === 'function' ? k => top(i * 2 + k, s) : () => top; quad(S, A[0], B[0], B[1], A[1], [0, 1, 0], t(0)); quad(S, A[1], B[1], B[2], A[2], [0, 1, 0], t(1)); quad(S, A[0], B[0], B[3], A[3], [0, -1, 0], bot); quad(S, A[3], B[3], B[2], A[2], [0, -1, 0], bot); if (i === m - 1) quad(S, B[0], B[1], B[2], B[3], [s, 0, 0], bot); }
}
// upright fin: foot [y, front z, back z], top the same, at x
function fin(S, a, b, th, col, { x = 0, T = p => p } = {}) {
  const P = (q, w) => [[x, q[0], q[1]], [x + w / 2, q[0], q[1] + (q[2] - q[1]) * .4], [x, q[0], q[2]], [x - w / 2, q[0], q[1] + (q[2] - q[1]) * .4]].map(T), A = P(a, th), B = P(b, th * .6), c = typeof col === 'function' ? col : () => col;
  quad(S, A[0], A[1], B[1], B[0], [1, 0, 0], c(0, 7)); quad(S, A[1], A[2], B[2], B[1], [1, 0, 0], c(1, 7)); quad(S, A[0], A[3], B[3], B[0], [-1, 0, 0], c(0, 8)); quad(S, A[3], A[2], B[2], B[3], [-1, 0, 0], c(1, 8)); quad(S, B[0], B[1], B[2], B[3], [0, 1, 0], c(2, 7));
}
const wheel = (S, x, z, r, w, y) => { S.bar([x - w / 2, r, z], [x + w / 2, r, z], r, r, 10, TYRE, 2); S.bar([x - w / 2 - .01, r, z], [x + w / 2 + .01, r, z], r * .5, r * .5, 7, [.62, .62, .60], 2); if (y) S.bar([x * .97, r, z], [x * .9, y, z + .05], .055, .07, 5, [.70, .70, .68]); };
const legs = (S, x, z, r, y, nz, nr, ny) => { for (const s of [-1, 1]) wheel(S, s * x, z, r, r * .55, y); if (nr) wheel(S, 0, nz, nr, nr * .6, ny); };
// propeller seen from the front: blades with yellow tips on a boss
function prop(S, x, y, z, r, n, turn, T = p => p) { for (let b = 0; b < n; b++) { const t = turn + b * 2 * PI / n, u = [sin(t), cos(t)], v = [cos(t), -sin(t)], P = (l, w) => T([x + u[0] * l + v[0] * w, y + u[1] * l + v[1] * w, z + w * .35]), w = r * .075; for (const o of [1, -1]) { quad(S, P(r * .1, -w * .6), P(r * .1, w * .6), P(r * .92, w), P(r * .92, -w), [0, 0, o], SOOT); quad(S, P(r * .92, -w), P(r * .92, w), P(r, w * .8), P(r, -w * .8), [0, 0, o], [.75, .62, .18]); } } S.bar(T([x, y, z - .15]), T([x, y, z + .3]), r * .1, r * .04, 7, [.45, .45, .44], 1); }
// national roundel on a face that looks along +x or -x (s), or up (s 0)
function roundel(S, x, y, z, r, s, T = p => p) {
  const P = (u, v, d) => T(s ? [x + s * d, y + v, z - s * u] : [x + u, y + d, z - v]), N = s ? [s, 0, 0] : [0, 1, 0], R = [.70, .16, .17], B = [.13, .22, .46];
  for (const k of [-1, 1]) quad(S, P(k * r * .9, -r * .32, .012), P(k * r * 2.1, -r * .32, .012), P(k * r * 2.1, r * .32, .012), P(k * r * .9, r * .32, .012), N, WHITE);
  for (let i = 0; i < 12; i++) { const a = i * PI / 6, b = a + PI / 6, A = P(cos(a) * r, sin(a) * r, .02), C = P(cos(b) * r, sin(b) * r, .02); quad(S, P(0, 0, .02), A, C, C, N, i < 6 ? R : B); }
}
// steel steps up to a cockpit or door: foot at x, z, climbing h towards +z or, turned, along dir
function steps(S, x, z, h, yaw) {
  const n = round(h / .24), c = cos(yaw), s = sin(yaw), P = (u, y, v) => [x + c * u + s * v, y, z - s * u + c * v], run = n * .26, Y = [.70, .60, .22];
  for (let i = 0; i < n; i++) { const p = P(0, (i + 1) * h / n - .04, i * .26); S.box(...p, .7, .04, .25, STEEL, { yaw, bottom: true }); }
  const d = P(0, h - .04, run + .3); S.box(...d, .8, .05, .8, STEEL, { yaw, bottom: true });
  for (const u of [-.38, .38]) { S.bar(P(u, 0, -.05), P(u, h - .08, run), .035, .035, 4, STEEL); S.bar(P(u, .9, 0), P(u, h + .9, run), .022, .022, 4, Y); S.bar(P(u, h + .9, run), P(u, h + .9, run + .7), .022, .022, 4, Y); for (const q of [[0, 0], [h, run], [h, run + .7]]) S.bar(P(u, q[1] > run ? 0 : q[0], q[1]), P(u, q[0] + .9, q[1]), .022, .022, 4, q[1] > run ? STEEL : Y); }
}
const slate = (f = .55) => (r, i, n) => { const v = cos((i + .5) / n * 2 * PI); return v < -f ? BELLY : camo(r * 3 + (i > n / 2 ? 1 : 0), i >> 1, n); };

const CRAFT = {
  // F-86F: 11.4 m long, 11.3 m span, bare metal, swept wing, open nose
  f86(F, N) {
    hull(F, [[-6, 2.1, .36, .38], [-3.6, 1.98, .62, .66], [-1, 1.83, .72, .84], [1.6, 1.72, .72, .86], [3.6, 1.62, .6, .7], [4.9, 1.5, .44, .43], [5.35, 1.46, .33, .29]], SILVER, { nose: SOOT, n: 12 });
    wing(F, [.5, 1.35, 1.9, -1.1], [5.65, 1.62, -2.1, -3.45], .32, .12, tint(SILVER, 1.03), tint(SILVER, .85)); wing(F, [.2, 2.6, -4, -5.3], [1.95, 2.9, -5.2, -5.95], .14, .07, SILVER, tint(SILVER, .85)); fin(F, [2.45, -2.8, -5.5], [4.45, -5.1, -6.1], .2, SILVER);
    hull(F, [[-.3, 2.45, .12, .1], [.8, 2.55, .36, .5], [1.8, 2.52, .38, .5], [2.75, 2.24, .2, .2]], GLASS, { n: 8 }); legs(F, 1.25, -.4, .34, 1.4, 3.3, .25, 1.2);
    for (const z of [.75, 1.85]) N.bar([-.4, 2.5, z], [0, 3.07, z - .02], .03, .03, 4, SILVER).bar([0, 3.07, z - .02], [.4, 2.5, z], .03, .03, 4, SILVER);
    for (const s of [-1, 1]) { roundel(N, s * .7, 1.95, -1.6, .3, s); N.box(s * .58, 1.52, 4.2, .02, .06, .55, SOOT); } roundel(N, 3.4, 1.62, -1.75, .42, 0); fin(N, [3.72, -4.4, -5.75], [3.9, -4.6, -5.8], .23, [.75, .62, .18]); return [.115, 3.2, -5, '525483'];
  },
  // F-4D: 17.8 m long, 11.7 m span, 5 m high; folded up wing tips, drooping tailplane, side intakes, two seats
  f4(F, N) {
    hull(F, [[-8.4, 2.75, .12, .16], [-5.6, 2.55, .55, .6], [-3, 2.3, 1.05, .85], [2.4, 2.15, .95, .95], [5, 2.1, .7, .85], [7.4, 1.95, .48, .52], [8.9, 1.86, .14, .14], [9.2, 1.85, .02, .02]], (r, i, n) => r > 5 ? SOOT : slate()(r, i, n), { n: 12 });
    for (const s of [-1, 1]) { hull(F, [[-5.4, 1.75, .42, .42], [-3.6, 1.8, .6, .6], [1.5, 1.95, .55, .75], [3.5, 2.1, .34, .72]], slate(.5), { x: s * .85, nose: SOOT, n: 8 }); hull(N, [[-6.1, 1.72, .3, .3], [-5.4, 1.74, .4, .4]], [.36, .33, .30], { x: s * .85, n: 8 }); }
    wing(F, [.9, 1.55, 2.6, -3.9], [4.2, 1.6, -1.5, -4.2], .34, .2, camo, BELLY, { m: 2 }); wing(F, [4.2, 1.6, -1.3, -4.3], [5.85, 2.05, -3.2, -4.75], .18, .08, (i, s) => camo(i, s, 5), BELLY); wing(F, [.45, 2.5, -5.4, -7.7], [2.75, 1.75, -7.3, -8.45], .18, .08, (i, s) => camo(i, s, 6), [.55, .54, .51]); fin(F, [2.7, -3.4, -8.3], [5, -7.1, -8.7], .28, (i, j) => camo(i, j, 7));
    hull(F, [[.6, 2.95, .1, .06], [1.6, 3.05, .4, .5], [4.6, 2.95, .42, .55], [5.9, 2.55, .24, .2]], GLASS, { n: 8 }); legs(F, 2.7, -1.6, .4, 1.6, 5.6, .24, 1.4);
    for (const z of [2.9, 3.2, 4.7]) N.bar([-.44, 2.9, z], [0, 3.53 - (z > 4 ? .06 : 0), z], .035, .035, 4, SEA).bar([0, 3.53 - (z > 4 ? .06 : 0), z], [.44, 2.9, z], .035, .035, 4, SEA);
    for (const s of [-1, 1]) roundel(N, s * 1.4, 2.05, -1.4, .3, s); roundel(N, 4.9, 1.88, -2.9, .4, 0); return [.17, 3.5, -7.2, '40-948'];
  },
  // F-5B: 14 m long, 7.7 m span, 4 m high, needle nose, tip tanks, two seats
  f5(F, N) {
    const G = [.63, .65, .67];
    hull(F, [[-6.3, 1.72, .5, .36], [-3.6, 1.8, .72, .55], [.4, 1.85, .62, .72], [3.4, 1.8, .5, .62], [5.6, 1.62, .32, .36], [7.4, 1.5, .08, .1], [7.8, 1.5, .02, .02]], (r, i) => r > 4 ? [.30, .31, .32] : tint(G, .96 + hash(r, i) * .06), { n: 12 }); for (const s of [-1, 1]) hull(F, [[-3, 1.72, .3, .42], [-.4, 1.75, .3, .5], [1.4, 1.8, .2, .44]], G, { x: s * .62, nose: SOOT, n: 8 });
    wing(F, [.7, 1.42, .9, -2.5], [3.75, 1.4, -1.5, -2.6], .2, .1, tint(G, 1.03), tint(G, .85)); wing(F, [.6, 1.5, -4.3, -6], [2.1, 1.4, -5.6, -6.3], .1, .05, G, tint(G, .85)); fin(F, [2.15, -3, -5.7], [4.05, -5.1, -6.1], .16, G);
    for (const s of [-1, 1]) hull(F, [[-3.4, 1.4, .05, .05], [-2.2, 1.4, .22, .22], [-.4, 1.4, .22, .22], [.9, 1.4, .02, .02]], ORANGE, { x: s * 3.86, n: 7 });
    hull(F, [[.7, 2.45, .1, .06], [1.7, 2.5, .34, .48], [3.7, 2.3, .34, .5], [5, 1.92, .16, .18]], GLASS, { n: 8 }); legs(F, 1.7, -.9, .3, 1.35, 4, .22, 1.3);
    for (const z of [2.6, 2.8]) N.bar([-.36, 2.4, z], [0, 2.93, z], .03, .03, 4, G).bar([0, 2.93, z], [.36, 2.4, z], .03, .03, 4, G); for (const s of [-1, 1]) roundel(N, s * .73, 1.95, -2.3, .24, s); roundel(N, 2.5, 1.48, -1.6, .34, 0); return [.095, 2.9, -5, '42-117'];
  },
  // T-33A: 11.5 m long, 11.9 m span with tip tanks, bare metal
  t33(F, N) {
    hull(F, [[-5.2, 1.85, .28, .3], [-3, 1.75, .52, .58], [0, 1.6, .7, .78], [2.4, 1.55, .6, .72], [4.4, 1.45, .42, .48], [5.7, 1.38, .12, .14]], (r, i, n) => r > 2 && (i < 2 || i > n - 3) ? [.25, .27, .24] : SILVER, { n: 12, nose: SILVER }); for (const s of [-1, 1]) hull(F, [[-1.4, 1.5, .2, .3], [.4, 1.5, .25, .42], [1.5, 1.5, .2, .38]], SILVER, { x: s * .72, nose: SOOT, n: 8 });
    wing(F, [.6, 1.3, 1.2, -1.6], [5.6, 1.62, .3, -.9], .34, .16, tint(SILVER, 1.03), tint(SILVER, .85)); wing(F, [.2, 1.98, -3.7, -4.9], [2.35, 2, -4.2, -4.9], .12, .07, SILVER, tint(SILVER, .85)); fin(F, [2, -3.1, -4.9], [3.55, -4.4, -5.2], .18, SILVER);
    for (const s of [-1, 1]) hull(F, [[-2.1, 1.62, .04, .04], [-.9, 1.62, .32, .32], [.9, 1.62, .32, .32], [1.9, 1.62, .06, .06]], ORANGE, { x: s * 5.75, n: 8 });
    hull(F, [[-1.4, 2.2, .1, .06], [-.4, 2.3, .36, .46], [1.9, 2.25, .37, .5], [3, 2, .2, .16]], GLASS, { n: 8 }); legs(F, 1.4, -.3, .32, 1.3, 3.6, .22, 1.1);
    for (const z of [.7, 1.9]) N.bar([-.38, 2.2, z], [0, 2.79, z], .03, .03, 4, SILVER).bar([0, 2.79, z], [.38, 2.2, z], .03, .03, 4, SILVER); for (const s of [-1, 1]) roundel(N, s * .58, 1.8, -2.4, .26, s); roundel(N, 3.7, 1.63, -.2, .4, 0); return [.105, 2.75, -4.3, '70606'];
  },
  // T-37C: 8.9 m long, 10.3 m span, low, two seats side by side, engines in the wing roots
  t37(F, N) {
    hull(F, [[-4.5, 1.45, .14, .2], [-2.4, 1.3, .45, .5], [0, 1.15, .82, .66], [1.9, 1.1, .8, .62], [3.4, 1.02, .5, .42], [4.2, .98, .14, .14]], (r, i, n) => r === 4 ? ORANGE : WHITE, { n: 12, nose: ORANGE }); for (const s of [-1, 1]) hull(F, [[-1.9, 1.05, .22, .22], [-.6, .98, .36, .36], [1.3, .98, .32, .32]], WHITE, { x: s * .95, nose: SOOT, n: 8 });
    wing(F, [1, .95, .95, -1.1], [5.1, 1.25, .6, -.75], .3, .14, (i, s) => WHITE, tint(WHITE, .85)); wing(F, [4.2, 1.19, .7, -.85], [5.12, 1.26, .62, -.77], .19, .16, ORANGE, ORANGE); wing(F, [.1, 2.2, -3.2, -4.4], [2.1, 2.25, -3.6, -4.4], .1, .06, WHITE, tint(WHITE, .85)); fin(F, [1.6, -2.4, -4.5], [2.85, -3.9, -4.7], .16, (i, j) => i === 2 ? ORANGE : WHITE);
    hull(F, [[-.9, 1.7, .3, .08], [.1, 1.78, .66, .46], [1.3, 1.72, .68, .46], [2.5, 1.42, .5, .14]], GLASS, { n: 8 }); legs(F, 1.9, -.4, .24, 1, 2.9, .2, .9); N.box(0, 1.95, .7, .05, .26, 2.2, WHITE); for (const s of [-1, 1]) roundel(N, s * .47, 1.32, -2.4, .2, s); roundel(N, 3, 1.17, .05, .34, 0); return [.09, 2.15, -3.9, '73-1687'];
  },
  // O-2A: 9.1 m long, 11.6 m span, engines at both ends of the cabin, twin booms
  o2(F, N) {
    const G = [.56, .58, .56]; hull(F, [[-1.7, 1.75, .42, .45], [-.8, 1.68, .62, .72], [1.2, 1.6, .64, .78], [2, 1.42, .55, .55], [3.1, 1.35, .42, .42]], (r, i, n) => r < 2 && (i === 2 || i === n - 3) ? GLASS : G, { n: 12, tail: SOOT, nose: SOOT, sq: .8 }); quad(F, [-.5, 1.95, 2], [.5, 1.95, 2], [.46, 2.38, 1.25], [-.46, 2.38, 1.25], [0, .5, 1], GLASS);
    wing(F, [0, 2.42, .85, -.75], [2.5, 2.46, .85, -.75], .24, .22, G, BELLY); wing(F, [2.5, 2.46, .85, -.75], [5.8, 2.62, .6, -.5], .22, .12, G, BELLY); for (const s of [-1, 1]) { hull(F, [[-5.6, 1.95, .06, .1], [-.7, 2.28, .13, .16], [.3, 2.4, .06, .06]], G, { x: s * 1.65, n: 6 }); fin(F, [1.6, -4.6, -5.8], [3, -5.2, -5.95], .1, G, { x: s * 1.65 }); F.bar([s * .6, 1.1, .4], [s * 2.4, 2.4, .3], .04, .04, 5, G); }
    wing(F, [0, 2.05, -4.9, -5.8], [1.62, 2.05, -4.9, -5.8], .1, .1, G, BELLY); prop(F, 0, 1.35, 3.2, 1, 2, .5); prop(F, 0, 1.75, -1.95, 1, 2, 1.2); legs(F, 1.1, -.5, .24, 1.05, 2.3, .2, .95); roundel(N, 4.1, 2.62, .15, .32, 0); for (const s of [-1, 1]) roundel(N, s * 1.74, 2.12, -3, .13, s); return [1.71, 2.25, -5.3, '10-834', .5];
  },
  // UH-1B: olive helicopter, two rotor blades of 6.7 m, skids
  uh1(F, N) {
    hull(F, [[-1.7, 1.6, .45, .55], [-.9, 1.45, 1.12, .95], [1.5, 1.4, 1.2, .98], [2.6, 1.25, 1.02, .78], [3.5, 1, .5, .4]], (r, i, n) => r === 2 && (i < 3 || i > n - 4) || r === 3 && (i < 3 || i > n - 4) || r === 1 && (i === 2 || i === n - 3) ? GLASS : OLIVE, { n: 12, sq: .7, nose: OLIVE }); hull(F, [[-7.3, 2.1, .12, .2], [-1.6, 1.7, .36, .48]], OLIVE, { n: 8, tail: OLIVE }); hull(F, [[-2.3, 2.45, .16, .2], [-1.4, 2.55, .42, .34], [.5, 2.55, .45, .36], [1.1, 2.4, .2, .1]], tint(OLIVE, .92), { n: 8 });
    fin(F, [2.1, -6.6, -7.4], [3.5, -7.6, -8.2], .14, OLIVE); wing(F, [.1, 1.95, -5.3, -5.9], [1.2, 1.95, -5.4, -5.9], .06, .04, OLIVE, OLIVE); F.bar([0, 2.8, -.1], [0, 3.72, -.1], .08, .07, 6, [.42, .42, .40], 1); F.box(0, 3.62, -.1, .22, .12, 1.7, SOOT, { bottom: true }); for (const s of [-1, 1]) { beam(F, [0, 3.66, -.1 + s * .3], [0, 3.6 - .28, -.1 + s * 6.7], .5, .05, SOOT, true); F.bar([s * 1.15, .08, -1.6], [s * 1.15, .08, 2], .05, .05, 6, SOOT, 2); F.bar([s * 1.15, .08, 2], [s * 1.15, .3, 2.35], .05, .04, 6, SOOT, 1); for (const z of [-.8, 1.3]) F.bar([s * 1.15, .1, z], [s * .5, .7, z], .05, .05, 5, SOOT); }
    N.bar([.1, 3.1, -7.55], [.3, 3.1, -7.55], .05, .05, 6, SOOT); beam(N, [.3, 3.06, -8.1], [.3, 3.06, -6.95], .03, .1, SOOT, true); for (const s of [-1, 1]) { N.box(s * 1.21, .75, .1, .02, 1.3, .03, tint(OLIVE, .6)); N.box(s * 1.21, .75, 1.4, .02, 1.3, .03, tint(OLIVE, .6)); roundel(N, s * .42, 1.85, -3, .2, s); } return [.23, 1.85, -4.7, '38734', .6];
  },
  // C-123K: 23.1 m long, 33.5 m span, 10.4 m high; high wing, two radial engines and two jet pods, upswept tail
  c123(F, N) {
    hull(F, [[-12.6, 4.1, .2, .4], [-9, 3.75, .85, 1], [-5, 2.95, 1.5, 1.6], [-1, 2.35, 1.72, 1.9], [5.6, 2.35, 1.72, 1.9], [8, 2.2, 1.55, 1.62], [9.7, 1.85, .95, 1], [10.4, 1.7, .3, .35]], (r, i, n) => r === 5 && (i < 2 || i > n - 3) ? GLASS : slate(.6)(r, i, n), { n: 14, sq: .75, nose: SEA, tail: OLIVE });
    wing(F, [0, 4.35, 2.5, -1.7], [4.6, 4.4, 2.5, -1.7], .56, .54, camo, BELLY); wing(F, [4.6, 4.4, 2.5, -1.7], [16.7, 5, 1.3, -.6], .54, .2, (i, s) => camo(i, s, 9), BELLY, { m: 3 }); fin(F, [4.3, -5.4, -12.2], [6.2, -8.8, -12.6], .4, (i, j) => camo(i, j, 3)); fin(F, [6.2, -8.8, -12.6], [10.35, -10.7, -12.8], .3, (i, j) => camo(i, j, 4)); wing(F, [.4, 4.75, -9.6, -12.2], [6.1, 4.8, -10.5, -12.2], .26, .12, (i, s) => camo(i, s, 2), BELLY);
    for (const s of [-1, 1]) {
      hull(F, [[-1.9, 4.1, .1, .15], [.6, 3.9, .62, .66], [3.2, 3.95, .76, .76], [4.6, 3.95, .72, .72]], (r, i, n) => r === 2 ? OLIVE : slate(.3)(r, i, n), { x: s * 4.6, n: 10, nose: SOOT }); prop(F, s * 4.6, 3.95, 4.8, 2.28, 3, .3 + s); hull(F, [[-1, 3.3, .24, .24], [.2, 3.3, .42, .42], [2.4, 3.3, .4, .4]], BELLY, { x: s * 7.7, n: 8, nose: SOOT }); F.box(s * 7.7, 3.65, .7, .16, .8, 1.5, BELLY);
      hull(F, [[-1.8, 1, .1, .2], [-.4, .95, .5, .55], [1.8, .95, .5, .55], [3, 1, .1, .2]], SEA, { x: s * 1.75, n: 7 }); for (const z of [0, 1.35]) wheel(F, s * 2, z, .6, .4, 0);
      for (let i = 0; i < 5; i++) N.box(s * 1.7, 2.75, -2 + i * 1.6, .06, .36, .32, GLASS); N.box(s * 1.72, 1.2, -4, .05, 1.8, .9, tint(OLIVE, .7)); roundel(N, s * 1.74, 2.35, 4.6, .42, s); roundel(N, s * 11.2, 4.92, .35, .75, 0);
    } for (const s of [-.25, .25]) wheel(F, s, 7.6, .36, .22, .9); return [.2, 7.3, -10.9, '40622', 1.5];
  },
  // C-47: 19.4 m long, 28.9 m span, 5.2 m high, sits on its tail wheel
  c47(F, N) {
    const a = 11 * PI / 180, c = cos(a), k = sin(a), T = p => [p[0], p[1] * c + (p[2] - 1.5) * k + .02, (p[2] - 1.5) * c - p[1] * k + 1.5], G = [.35, .36, .28], B = [.50, .52, .53];
    hull(F, [[-12.6, 3.3, .1, .15], [-9, 3, .55, .75], [-5, 2.75, 1.05, 1.2], [-1, 2.65, 1.22, 1.32], [2.8, 2.65, 1.2, 1.3], [4.6, 2.6, 1.02, 1.12], [5.9, 2.4, .72, .72], [6.7, 2.25, .2, .25]], (r, i, n) => r === 5 && (i < 2 || i > n - 3) ? GLASS : i > 4 && i < n - 5 ? B : tint(G, .97 + hash(r, i, 3) * .06), { n: 14, nose: G, T });
    wing(F, [.2, 1.75, 2.3, -2.2], [3.6, 1.75, 2.3, -2.2], .6, .56, G, B, { T }); wing(F, [3.6, 1.75, 2.3, -2.2], [14.2, 2.75, -.5, -2.1], .56, .16, G, B, { m: 2, T }); wing(F, [.2, 3.45, -9.1, -11.7], [3.9, 3.5, -10.2, -11.7], .22, .1, G, B, { T }); fin(F, [3.5, -7.6, -12], [5.3, -10.2, -12.6], .3, G, { T }); fin(F, [5.3, -10.2, -12.6], [6.3, -11.2, -12.4], .2, G, { T });
    for (const s of [-1, 1]) { hull(F, [[-1.8, 1.9, .1, .12], [.5, 1.9, .6, .62], [2.9, 1.95, .74, .74], [3.9, 1.95, .7, .7]], (r, i) => r === 2 ? tint(G, .9) : G, { x: s * 2.9, n: 10, nose: SOOT, T }); prop(F, s * 2.9, 1.95, 4.1, 1.75, 3, .5 + s, T); wheel(F, s * 2.9, 1.75, .57, .34, 1.3);
      for (let i = 0; i < 7; i++) { const z = 3.1 - i * 1.02; quad(N, ...[[2.85, z], [2.85, z - .42], [3.2, z - .42], [3.2, z]].map(([y, q]) => T([s * (1.225 - Math.abs(q) * .008), y, q])), [s, 0, 0], GLASS); } roundel(N, s * 1.02, 2.85, -5.9, .42, s, T); roundel(N, s * 9.6, 2.42, -1.2, .7, 0, T); }
    quad(N, ...[[1.75, -3.9], [1.75, -5.2], [3.35, -5.2], [3.35, -3.9]].map(([y, q]) => T([1.17 + (q + 3.9) * .06, y, q])), [1, 0, 0], tint(G, .55)); const t = T([0, 2.6, -10.4]); wheel(F, 0, t[2], .22, .14, 0); F.bar([0, .22, t[2]], [0, t[1], t[2] + .3], .06, .07, 5, STEEL); steps(N, 2.95, -4.3, .95, -PI / 2);
  },
};

// [half track, main wheel z, nose or tail wheel z, half length, height] of each type: pads under the wheels, solids along the hull
const GEAR = { f86: [1.25, -.4, 3.3, 5, 3], f4: [2.7, -1.6, 5.6, 8, 3.4], f5: [1.7, -.9, 4, 6, 2.8], t33: [1.4, -.3, 3.6, 5, 2.7], t37: [1.9, -.4, 2.9, 4, 2.2], o2: [1.1, -.5, 2.3, 2, 2.4], uh1: [1.15, .1, 0, 3, 3.6], c123: [2, .7, 7.6, 10, 4.4], c47: [2.9, 1.75, 0, 6, 4] };
Object.assign(make, {
  // retired aircraft on concrete pads, its serial on the fin, a type board in front, steps at some
  * craft({ x, z, yaw, a, b }, env, out) {
    const { far, near } = out, [t, g, nz, L, top] = GEAR[a], c = cos(yaw), s = sin(yaw), W = (u, v) => [x + c * u + s * v, z - s * u + c * v], foot = [[-t, g], [t, g], ...(nz ? [[0, nz]] : a === 'c47' ? [[0, -10.4]] : [])], y = max(...foot.map(p => env.H(...W(...p)))) + .06, pad = (u, v, w, d) => far.box(u, y0, v, w, .7, d, [.55, .54, .51]), y0 = -.7;
    far.at(x, y, z, yaw); near.at(x, y, z, yaw); for (const u of a === 'uh1' ? [0] : [-t, t]) pad(u, g, a === 'uh1' ? 3.4 : a === 'c123' ? 1.6 : 1.3, a === 'uh1' ? 5 : a === 'c123' ? 3 : 1.4); if (nz) pad(0, nz, 1.3, 1.4); if (a === 'c47') pad(0, -10.4, 1.1, 1.1); yield;
    const r = CRAFT[a](far, near); yield;
    if (r) { const [w, h, v, str, k = .85] = r, u = w === 1.71 ? w : 0; for (const q of [-1, 1]) { const p = W(q * (w + .02), v); out.text(str, ...p, q * c, -q * s, k, y + h, a === 'c123' ? .8 : .42, a === 'f4' || a === 'c123' || a === 'uh1' ? [.82, .82, .78] : [.12, .13, .15]); } }
    if (b) steps(near, -(a === 'f4' ? 1.6 : 1.15), (a === 'f4' ? 3.2 : 1) - 2.6, a === 'f4' ? 2.2 : 1.75, 0);
    if (a !== 'c47') { const v = (nz || 3) + 3.6, B = W(1.4, v), f = env.H(...B) - y; near.box(1.4, f - .2, v, .07, 1.05, .07, STEEL); near.quad([.95, f + .72, v + .22], [1.85, f + .72, v + .22], [1.85, f + 1.12, v - .1], [.95, f + 1.12, v - .1], [.25, .30, .36]); near.quad([1.85, f + .72, v + .21], [.95, f + .72, v + .21], [.95, f + 1.12, v - .11], [1.85, f + 1.12, v - .11], STEEL); }
    for (let v = -L; v <= L; v += 1.4) out.solid(...W(0, v), a === 'c123' ? 1.6 : .8, y + top); if (a === 'c123' || a === 'c47') for (const u of [-t, t]) out.solid(...W(u, g), .8, y + 3);
  },

  // 서울달: the moon shaped helium balloon of Yeouido Park, 22 m across, moored over its pad with the ring shaped gondola on the ground
  * moon({ x, z, yaw }, env, out) {
    const { far, near } = out, y = env.H(x, z), R = 11, cy = 20.5, C = [.87, .84, .74], n = 28, m = 16; far.at(x, y, z, yaw); near.at(x, y, z, yaw);
    // envelope: round on top, drawn in a little towards the load ring below; panels hardly differ
    const V = (i, j) => { const t = i / m * PI, a = j / n * 2 * PI, b = t > 2 ? (t - 2) ** 2 * .9 : 0; return [[sin(a) * sin(t) * R, cy + cos(t) * R - b, cos(a) * sin(t) * R], [sin(a) * sin(t), cos(t), cos(a) * sin(t)]]; };
    for (let i = 0; i < m; i++) { for (let j = 0; j < n; j++) { const a = V(i, j), b = V(i + 1, j), c = V(i + 1, j + 1), d = V(i, j + 1), k = tint(C, .985 + hash(j, 1) * .02 - i * .004); if (i < m - 1) far.tri(a[0], b[0], c[0], k, [a[1], b[1], c[1]]); if (i) far.tri(a[0], c[0], d[0], k, [a[1], c[1], d[1]]); } if (i % 4 === 3) yield; }
    // printed craters and seas: flat patches a hand above the skin that follow the ball
    for (let q = 0; q < 18; q++) { const t = .5 + hash(q, 11) * 1.75, a = q * 2.4 + hash(q, 12), r = q < 7 ? .2 + hash(q, 13) * .16 : .06 + hash(q, 13) * .08, k = tint(mix(C, [.66, .63, .56], q < 7 ? .3 : .42), 1), P = (u, e) => { const w = r * (.8 + hash(q, u, 14) * .35) * e, T = t + cos(u * PI / 5) * w, A = a + sin(u * PI / 5) * w / sin(t), v = [sin(A) * sin(T), cos(T), cos(A) * sin(T)], b = T > 2 ? (T - 2) ** 2 * .9 : 0; return [[v[0] * (R + .06), cy + v[1] * (R + .06) - b, v[2] * (R + .06)], v]; }, o = P(0, 0), I = Array.from({ length: 10 }, (_, u) => P(u, .5)), O = Array.from({ length: 10 }, (_, u) => P(u, 1));
      for (let u = 0; u < 10; u++) { const v = (u + 1) % 10; far.tri(o[0], I[u][0], I[v][0], tint(k, .985), [o[1], I[u][1], I[v][1]]); far.quad(I[u][0], O[u][0], O[v][0], I[v][0], k, [I[u][1], O[u][1], O[v][1], I[v][1]]); } if (q % 6 === 5) yield; }
    // net lines from the lower half of the ball to the load ring, then to the gondola
    const ring = (r, h, k) => [sin(k) * r, h, cos(k) * r]; for (let i = 0; i < 16; i++) { const k = i / 16 * 2 * PI, a = V(11, 0), r = hypot(a[0][0], a[0][2]); far.bar(ring(r, a[0][1], k), ring(2.6, 4.7, k), .035, .035, 3, [.80, .79, .74]); if (!(i & 1)) far.bar(ring(2.6, 4.7, k), ring(2.95, 1.45, k), .03, .03, 3, STEEL); far.bar(ring(2.6, 4.7, k), ring(2.6, 4.7, k + PI / 8), .09, .09, 4, STEEL); }
    for (let i = 0; i < 12; i++) { const k = i * PI / 6; quad(far, ring(3, .25, k), ring(3, .25, k + PI / 6), ring(3, 1.45, k + PI / 6), ring(3, 1.45, k), ring(1, 0, k + PI / 12), WALL); }
    far.bar([0, .1, 0], [0, 4.6, 0], .03, .03, 4, SOOT); out.solid(x, z, 3, y + 2.4);
  },
  // gondola, a walkway in the shape of a ring netted to above head height, on its landing pad inside a low fence that opens towards the plaza
  * dock({ x, z, yaw }, env, out) {
    const { far, near } = out, y = env.H(x, z), ring = (r, h, k) => [sin(k) * r, h, cos(k) * r]; far.at(x, y, z, yaw); near.at(x, y, z, yaw);
    const N = 12, W = (r, h, i) => ring(r, h, i / N * 2 * PI);
    for (let i = 0; i < N; i++) { const j = i + 1; quad(far, W(2, .5, i), W(3, .5, i), W(3, .5, j), W(2, .5, j), [0, 1, 0], [.45, .45, .43]);
      for (const [r, s] of [[2, -1], [3, 1]]) { const o = W(s, 0, i + .5), a = W(r, .25, i), b = W(r, .25, j), c = W(r, 1.45, j), d = W(r, 1.45, i); if (s < 0) quad(far, a, b, c, d, o, tint(WALL, .9)); quad(near, a, b, c, d, o.map(v => -v), tint(WALL, .8)); far.bar(W(r, 1.45, i), W(r, 2.35, i), .025, .025, 3, STEEL); near.bar(d, c, .04, .04, 4, STEEL); far.bar(W(r, 2.35, i), W(r, 2.35, j), .035, .035, 3, STEEL); for (const h of [1.7, 1.95, 2.15]) near.bar(W(r, h, i), W(r, h, j), .01, .01, 3, STEEL); } }
    far.box(0, 0, 0, 1.3, .55, 1.3, [.40, .42, .43]); // tether and its pulley
    const O = r => Array.from({ length: 24 }, (_, i) => [sin(i / 24 * 2 * PI) * r, cos(i / 24 * 2 * PI) * r]); far.slab(O(6.2), -.5, .1, CONC, { top: [.62, .61, .58] }); yield;
    for (let i = 2; i < 23; i++) { const p = i / 24 * 2 * PI, q = (i + 1) / 24 * 2 * PI, a = ring(13, 0, p), b = ring(13, 0, q), g = v => env.H(x + cos(yaw) * v[0] + sin(yaw) * v[2], z - sin(yaw) * v[0] + cos(yaw) * v[2]) - y; a[1] = g(a); b[1] = g(b); if (!env.free(x + cos(yaw) * a[0] + sin(yaw) * a[2], z - sin(yaw) * a[0] + cos(yaw) * a[2], .4)) continue; const mx = x + cos(yaw) * (a[0] + b[0]) / 2 + sin(yaw) * (a[2] + b[2]) / 2, mz = z - sin(yaw) * (a[0] + b[0]) / 2 + cos(yaw) * (a[2] + b[2]) / 2; far.box(a[0], a[1] - .2, a[2], .07, 1.35, .07, STEEL, { yaw: p }); if (i < 22 && env.free(mx, mz, .4)) { const h = v => [[a[0], a[1] + v, a[2]], [b[0], b[1] + v, b[2]]]; beam(far, ...h(1.08), .05, .05, STEEL, true); beam(far, ...h(.15), .05, .05, STEEL, true); for (const v of [.4, .65, .88]) beam(near, ...h(v), .015, .02, STEEL, true); out.solid(mx, mz, .5, y + (a[1] + b[1]) / 2 + 1.1); } if (i % 8 === 7) yield; }
  },
});

export function* build(s, env, out) {
  if (!SPLIT[s.kind]) return yield* make[s.kind](s, env, out);
  const none = () => {}, o = s.fine ? { far: sculpt(), near: out.far, solid: none, text: (...a) => out.text(...a) } : { far: out.far, near: sculpt(), text: none, solid: (...a) => out.solid(...a) }; yield* make[s.kind](s, env, o);
}
