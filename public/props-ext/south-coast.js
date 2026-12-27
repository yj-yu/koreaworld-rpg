// Structures of three beaches on the south and east coast that the map data has only as lines, or not at all:
//   Jinha (Ulsan): the Myeongseongyo footbridge with its spiral ramps, the plaza and breakwater at its foot, the floating bridge to
//     Myeongseondo and the octagonal house on the sand. Hakdong (Geoje): the pier of the tour boats. Sangju (Namhae): the stone jetty and
//     the round plaza. One mesh each, loaded by busan-places.js near the place.
//   Places and ground sizes: read by eye from aerial imagery, 2026-12-27 (nothing of it is kept). Estimates: all heights (from the length
//   of shadows), rails, cables, the parts of the pylon, the inside of the towers, the boat and all small things.
import { rnd, walk, X, Z } from './site-kit.js';

const at = ([lon, lat]) => [X(lon), Z(lat)], WHITE = 0xe9ebea, STONE = 0x9a958b, PAVE = 0x9a7868, TAU = Math.PI * 2;
const mid = (a, b, t = .5) => a.map((v, i) => v + (b[i] - v) * t);
// floor you can stand on and pass below
const floor = (K, pts, y, low) => { K.solid(pts, y, true); if (low !== undefined) K.solids.at(-1).low = low; };
const wall = (K, pts, top, low) => { K.solid(pts, top); if (low !== undefined) K.solids.at(-1).low = low; };
const strip = (a, b, h) => { const u = b[0] - a[0], v = b[1] - a[1], l = Math.hypot(u, v) || 1, n = -v / l * h, m = u / l * h; return [[a[0] + n, a[1] + m], [b[0] + n, b[1] + m], [b[0] - n, b[1] - m], [a[0] - n, a[1] - m]]; };
// seen from above, corners [x, y, z] go against the clock (the light needs it)
const ccw = ([a, b, c]) => (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0;
const up = (K, a, b, c, col) => K.tri(a, ...(ccw([a, b, c]) ? [b, c] : [c, b]), col, 0, [0, 1, 0]);
// slab between two edges, each [left, right] with corners [x, y, z], th thick
function slab(K, [a, b], [c, d], th, top, side = top) {
  if (!ccw([a, b, d])) [a, b, c, d] = [b, a, d, c];
  const u = p => [p[0], p[1] - th, p[2]];
  K.quad(a, b, d, c, top, 0, [0, 1, 0]); K.quad(u(a), u(c), u(d), u(b), side, 0, [0, -1, 0]);
  K.quad(u(b), u(d), d, b, side); K.quad(u(c), u(a), a, c, side);
}
// posts and bars along points [x, y, z]; the walls that hold people come with it
function rail(K, pts, col, { h = 1.15, every = 1, g = 0, solid = true } = {}) {
  K.tube(pts.map(([x, y, z]) => [x, y + h, z]), .045, col, { n: 3, g });
  K.near(() => {
    for (const f of [.55]) K.tube(pts.map(([x, y, z]) => [x, y + h * f, z]), .014, 0xaab0b2, { n: 3 });
    pts.forEach(([x, y, z], i) => i % every || K.box(x, y - .05, z, .06, h + .05, .06, col, { skip: 'bt' }));
  });
  if (solid) for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; wall(K, strip([a[0], a[2]], [b[0], b[2]], .06), Math.max(a[1], b[1]) + h, Math.min(a[1], b[1]) - .3); }
}
// level paved ground over an outline, on the highest ground inside it. Returns its height
function plaza(K, ground, P, col, lift = .06) {
  const c = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]); let y = 1.2;
  for (const p of P) for (const t of [0, .3, .6, .9]) { const q = mid(c, p, t); y = Math.max(y, ground(q[0], q[1])); }
  y += lift; if (!ccw(P.map(p => [p[0], 0, p[1]]))) P = [...P].reverse();
  P.forEach((p, i) => { const q = P[(i + 1) % P.length]; up(K, [c[0], y, c[1]], [p[0], y, p[1]], [q[0], y, q[1]], col); K.quad([p[0], -1, p[1]], [q[0], -1, q[1]], [q[0], y, q[1]], [p[0], y, p[1]], STONE); });
  floor(K, P, y); return y;
}
function tetrapod(K, x, y, z, seed) {
  const a = rnd(seed, 1) * TAU, t = [0, .62, 1.9, 2.5][seed & 3], r = 1.2, c = .8 + .22 * rnd(seed, 2);
  K.tone(c, () => { for (let i = 0; i < 4; i++) {
    const b = i * TAU / 3, d = i ? [Math.cos(b) * .943, -.333, Math.sin(b) * .943] : [0, 1, 0], v = d[1] * Math.cos(t) - d[2] * Math.sin(t), w = d[1] * Math.sin(t) + d[2] * Math.cos(t), e = [d[0] * Math.cos(a) + w * Math.sin(a), v, w * Math.cos(a) - d[0] * Math.sin(a)], m = [x, y + .75, z], q = k => m.map((s, j) => s + e[j] * r * k);
const col = e[1] < 0 ? 0x77776f : 0xa3a196; K.tube([q(0), q(1)], k => .5 - k * .19, col, { n: 4 });
    // flat end, on the same corners as the tube
    if (e[1] > .1) { const u = Math.abs(e[1]) > .9 ? [0, e[2], -e[1]] : [-e[2], 0, e[0]], l = Math.hypot(...u), h = u.map(v => v / l * .31), g = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]], f = v => q(1).map((w, k) => w + v[k]), n = v => v.map(w => -w); K.quad(f(h), f(g), f(n(h)), f(n(g)), col, 0, e); }
  } });
}
const lamp = (K, x, y, z, h = 4.6) => { K.tube([[x, y - .1, z], [x, y + h, z]], .055, 0x5d6468, { n: 5 }); K.ball(x, y + h + .16, z, .22, 0xfff0d2, { n: 6, m: 4, g: 1 }); };

/* ---------- Jinha ---------- */
const PY = 17.5; // walkway of the bridge above the sea, estimated from its shadow
const SOUTH = { c: at([129.346115, 35.388867]), R: 9 }, NORTH = { c: at([129.346563, 35.390113]), R: 11 }, PYLON = at([129.346312, 35.389492]);
const QUAY = [[129.34582, 35.389179], [129.346799, 35.388688], [129.347174, 35.388491], [129.347268, 35.388393]].map(at);
const FOOT = [[129.34582, 35.389179], [129.346799, 35.388688], [129.34657, 35.38849], [129.34638, 35.38846], [129.34622, 35.38868], [129.34606, 35.38874], [129.34598, 35.38891]].map(at);
const HEAD = [[129.34625, 35.3902], [129.34654, 35.38998], [129.34679, 35.39011], [129.34681, 35.39028], [129.34652, 35.39031], [129.34638, 35.39026]].map(at);
const MOLE = [[129.34657, 35.38994], [129.34682, 35.39009], [129.3471, 35.39017], [129.34731, 35.39025]].map(at);
const FLOAT = [[129.349183, 35.385893], [129.34935, 35.38586], [129.34952, 35.38581], [129.34966, 35.385792]].map(at), HOUSE = at([129.347736, 35.38568]);

// Ramp of three turns up to y1. It starts under the bridge and ends beside it: dir is the angle of the bridge seen from here
function rotunda(K, { c: [cx, cz], R }, y0, y1, dir) {
  const n = 24, N = n * 3, r = R - 2.4, p = (q, a, y) => [cx + Math.cos(a) * q, y, cz + Math.sin(a) * q], da = TAU / n, e = 2.3 / R;
  const A = i => dir + e + (TAU * 3 - 2 * e) * i / N, Y = i => y0 + (y1 - y0) * i / N, outer = [], inner = [];
  for (let i = 0; i <= N; i++) {
    outer.push(p(R - .08, A(i), Y(i))); inner.push(p(r + .08, A(i), Y(i))); if (!i) continue;
    slab(K, [p(R, A(i - 1), Y(i - 1)), p(r, A(i - 1), Y(i - 1))], [p(R, A(i), Y(i)), p(r, A(i), Y(i))], .38, i % 2 ? 0x8d8984 : 0x928e88, WHITE);
    const y = (Y(i) + Y(i - 1)) / 2; floor(K, [p(R, A(i - 1), 0), p(R, A(i), 0), p(r, A(i), 0), p(r, A(i - 1), 0)].map(q => [q[0], q[2]]), y, y - .5);
  }
  rail(K, outer, WHITE, { g: .12, every: 3 }); rail(K, inner, WHITE, { every: 3 });
  for (let i = 0; i < 8; i++) { const a = dir + (i + .5) * TAU / 8, [x, , z] = p(R + .22, a, 0); K.cyl(x, y0 - 1.5, z, .22, y1 - y0 + 1.4, WHITE, { n: 6, cap: false }); wall(K, strip([x - .2, z], [x + .2, z], .2), y1 - .4); }
  // tower of the lift, a landing round it and a glass roof
  const ux = Math.cos(dir), uz = Math.sin(dir), q = 3.9, ring = []; for (let i = 0; i <= 12; i++) { const a = dir + .55 + (TAU - 1.1) * i / 12; ring.push(p(q, a, y1)); }
  const poly = Array.from({ length: 12 }, (_, i) => { const a = dir + i * TAU / 12, w = p(q + .1, a, 0); return [w[0], w[2]]; });
  K.lathe(cx, cz, [[1.2, y1 - 1.1], [q + .1, y1 - .45], [q + .1, y1]], WHITE, { n: 12, cap: true }); floor(K, poly, y1, y1 - .5); rail(K, ring, WHITE);
  K.at(cx - ux * 1.3, 0, cz - uz * 1.3, Math.atan2(ux, uz), () => {
    K.box(0, y0 - 1, 0, 2.5, y1 - y0 + 4.1, 2.5, 0x7f979c); for (const a of [-1.27, 1.27]) for (const b of [-1.27, 1.27]) K.box(a, y0 - 1, b, .16, y1 - y0 + 4.2, .16, WHITE);
    for (let y = y0 + 2.4; y < y1 + 3; y += 2.9) K.box(0, y, 0, 2.62, .14, 2.62, WHITE, { skip: '' });
    for (const y of [y0, y1]) { K.box(0, y, 1.28, 1.15, 2.1, .06, 0xb9bfc1); K.box(0, y, 1.32, .03, 2.1, .02, 0x4b5154); K.box(.85, y + 1.05, 1.3, .12, .22, .04, 0xffe2a0, { g: 1 }); }
    K.box(0, y1 + 3.1, 1.1, 5.6, .16, 5.4, 0x8fa39d, { skip: '' }); for (const a of [-2.5, 2.5]) K.box(a, y1, 3.1, .12, 3.1, .12, WHITE);
    K.block(0, 0, 2.6, 2.6, y1 + 3.1);
  });
}
function bridge(K, ys, yn) {
  const a = SOUTH.c, b = NORTH.c, L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz, nz = ux, w = 2.1, dir = Math.atan2(uz, ux);
  const y = s => PY + .55 * Math.sin(Math.PI * s / L), P = (s, d, h = 0) => [a[0] + ux * s + nx * d, y(s) + h, a[1] + uz * s + nz * d];
  rotunda(K, SOUTH, ys, PY, dir); rotunda(K, NORTH, yn, PY, dir + Math.PI);
  const m = 48, S = i => L * i / m, T = (PYLON[0] - a[0]) * ux + (PYLON[1] - a[1]) * uz;
  for (let i = 1; i <= m; i++) {
    const s = S(i - 1), t = S(i); slab(K, [P(s, w), P(s, -w)], [P(t, w), P(t, -w)], .55, s < 20 || t > L - 20 ? 0x83807c : i % 2 ? 0x94806f : 0x8c7867, WHITE);
    floor(K, [P(s, w), P(t, w), P(t, -w), P(s, -w)].map(q => [q[0], q[2]]), (y(s) + y(t)) / 2, y(s) - 1.1);
  }
  // edge beams, and rails with gaps where the ramps arrive and where the balcony of the pylon opens
  for (const d of [-w - .2, w + .2]) { const e = i => P(S(i), d, .1); for (let i = 1; i <= m; i++) { const p = e(i - 1), q = e(i), o = [nx * .18, nz * .18]; slab(K, [[p[0] + o[0], p[1], p[2] + o[1]], [p[0] - o[0], p[1], p[2] - o[1]]], [[q[0] + o[0], q[1], q[2] + o[1]], [q[0] - o[0], q[1], q[2] - o[1]]], .95, WHITE); } }
  const run = (s, t, d) => { const k = Math.max(1, Math.round((t - s) / 3)), q = []; for (let i = 0; i <= k; i++) q.push(P(s + (t - s) * i / k, d)); rail(K, q, WHITE, { g: .25 }); };
  for (const d of [-w, w]) { run(3.6, SOUTH.R - 2.5, d); run(SOUTH.R + .1, T - 3.6, d); run(T + 3.6, L - NORTH.R - .1, d); run(L - NORTH.R + 2.5, L - 3.6, d); }
  // pylon: two leaning masts on one footing, a beam below the walkway and one high above it, a balcony on both sides
  const C = (d, h, s = 0) => [PYLON[0] + nx * d + ux * s, h, PYLON[1] + nz * d + uz * s], mast = t => 2.6 + 8.2 * t, top = 49, py = y(T);
  K.lathe(...[PYLON[0], PYLON[1]], [[4.6, -4], [4.6, .9], [4.2, 1.3]], STONE, { n: 14, cap: true });
  for (const d of [-1, 1]) K.tube([0, .25, .5, .75, 1].map(t => C(d * mast(t), .8 + (top - .8) * t)), t => 1.05 - .5 * t, WHITE, { n: 8 });
  for (const h of [py - 1.6, 27]) { const v = mast((h - .8) / (top - .8)), p = C(-v, h, -.5), q = C(-v, h, .5), r = C(v, h, -.5), s = C(v, h, .5); slab(K, [q, p], [s, r], 1, WHITE); }
  const oval = Array.from({ length: 20 }, (_, i) => { const t = i / 20 * TAU; return C(Math.cos(t) * 9.4, py, Math.sin(t) * 3.7); }), c = C(0, py);
  oval.forEach((p, i) => { const q = oval[(i + 1) % 20], u = v => [v[0], v[1] - .55, v[2]]; up(K, [c[0], py + .02, c[2]], [p[0], py + .02, p[2]], [q[0], py + .02, q[2]], 0x94806f); K.tri([c[0], py - .7, c[2]], u(q), u(p), WHITE, 0, [0, -1, 0]); K.quad(u(p), u(q), q, p, WHITE); });
  floor(K, oval.map(p => [p[0], p[2]]), py, py - .8);
  for (const from of [2, 12]) rail(K, Array.from({ length: 7 }, (_, i) => oval[(from + 16 + i) % 20]), WHITE, { g: .25 });
  for (const d of [-1, 1]) { const q = C(d * mast((py - .8) / (top - .8)), 0); wall(K, strip([q[0] - .6, q[2]], [q[0] + .6, q[2]], .6), 30); }
  for (const d of [-1, 1]) for (const v of [-1, 1]) for (let i = 0; i < 8; i++) { const s = T + v * (12 + i * (v > 0 ? 6.2 : 6.6)), t = .97 - (7 - i) * .035, e = P(Math.max(3, Math.min(L - 3, s)), d * (w + .2), .1); K.tube([C(d * mast(t), .8 + (top - .8) * t), e], .045, 0xdfe3e4, { n: 3, g: .1 }); }
}
function breakwater(K, y) {
  // sea wall in painted panels, a walk behind it on the sand, blocks in front
  const paint = [0xc9564a, 0xe0a13c, 0xe3cf58, 0x5d9b62, 0x4a86b4, 0x7c6aa8, 0xd8d8d2]; let k = 0;
  for (let i = 1; i < QUAY.length; i++) {
    const [a, b] = [QUAY[i - 1], QUAY[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 3)), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    if (i > 1) K.at(a[0], 0, a[1], yaw, () => { K.box(-2, -1, L / 2, 4, y, L, 0xa9a59b); K.solid([[-4, 0], [0, 0], [0, L], [-4, L]], y - 1, true); });
    K.at(a[0], 0, a[1], yaw, () => { for (let j = 0; j < n; j++, k++) { K.box(0, -1.5, (j + .5) * L / n, .5, y + 2.5, L / n, 0xa8a49a); K.quad([-.27, y + .1, j * L / n + .1], [-.27, y + .1, (j + 1) * L / n - .1], [-.27, y + .85, (j + 1) * L / n - .1], [-.27, y + .85, j * L / n + .1], paint[(k * 3 + (k >> 2)) % 7]); } K.solid([[-.3, 0], [.3, 0], [.3, L], [-.3, L]], y + 1); });
  }
}
function* blocks(K, ground, line, rows, step, side, seed) {
  for (const [x, z, ux, uz, s] of walk(line, step)) { if ((s / step | 0) % 12 === 11) yield; for (let r = 0; r < rows; r++) { const j = seed++, d = side * (1.5 + r * 2.1 + rnd(j, 4) * .7), a = x - uz * d + ux * rnd(j, 5) * 1.2, b = z + ux * d + uz * rnd(j, 6) * 1.2; tetrapod(K, a, Math.max(-.7, Math.min(ground(a, b), 2.6) - .3) + (rows - 1 - r) * .45, b, j); } }
  for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = side * (rows * 1.05 + 1), o = [-(b[1] - a[1]) / l * m, (b[0] - a[0]) / l * m]; K.solid(strip([a[0] + o[0], a[1] + o[1]], [b[0] + o[0], b[1] + o[1]], rows * 1.05), 2.2); }
}
function octagon(K, y) {
  // two floors under two tiers of blue and white roof
  const ring = (r, h) => Array.from({ length: 8 }, (_, i) => { const a = (i + .5) * TAU / 8; return [Math.cos(a) * r, h, Math.sin(a) * r]; }), tier = (A, B, f) => A.forEach((p, i) => f(p, A[(i + 1) % 8], B[(i + 1) % 8], B[i], i));
  K.at(HOUSE[0], y, HOUSE[1], .12, () => {
    const W = (r0, y0, r1, y1, c, g = 0) => tier(ring(r0, y0), ring(r1, y1), (a, b, d, e, i) => K.quad(b, a, e, d, Array.isArray(c) ? c[i % c.length] : c, g));
    W(8.3, -1.2, 8.3, .45, 0x9c978c); W(8.3, .45, 6.8, .46, 0xaaa59a); W(6.8, .45, 6.8, 1.35, WHITE); W(6.76, 1.35, 6.76, 3.1, 0x4d6c7c, .25); W(6.8, 3.1, 6.8, 3.7, WHITE); W(8.4, 3.6, 5.4, 4.9, [0x3f78a8, 0xdfe6e8]); W(5.4, 3.65, 8.4, 3.6, WHITE);
    W(5.2, 4.8, 5.2, 5.5, WHITE); W(5.16, 5.5, 5.16, 6.8, 0x4d6c7c, .25); W(5.2, 6.8, 5.2, 7.2, WHITE); W(6.3, 7.1, 1.3, 8.9, [0x3f78a8, 0xdfe6e8]); W(4.8, 7.15, 6.3, 7.1, WHITE); W(1.3, 8.8, 1.3, 9.6, WHITE); W(1.7, 9.5, 0, 10.6, 0x35648c);
    K.near(() => { for (const [r, h, y0] of [[6.83, 1.75, 1.35], [5.22, 1.3, 5.5]]) ring(r, y0).forEach((p, i, A) => { const q = A[(i + 1) % 8]; for (const t of [0, .25, .5, .75]) { const m = mid(p, q, t); K.box(m[0], y0, m[2], .1, h, .1, WHITE, { skip: 'bt' }); } }); });
    K.solid(ring(8.3, 0).map(p => [p[0], p[2]]), .45, true); K.solid(ring(6.8, 0).map(p => [p[0], p[2]]), 7);
  });
}
function floating(K) {
  // plastic pontoons in shades of purple, laid on the bar at low water
  const W = walk(FLOAT, 1.5); let last = null; const L = [], R = [];
  W.forEach(([x, z, ux, uz], i) => {
    const e = [[x - uz * 1.65, .82, z + ux * 1.65], [x + uz * 1.65, .82, z - ux * 1.65]];
    if (last) { slab(K, last, e, .5, [0x8d78a8, 0x9a86b4, 0x7f6b9c][i % 3], 0x6d5b88); floor(K, [last[0], last[1], e[1], e[0]].map(p => [p[0], p[2]]), .82); }
    if (i % 2 === 0) { L.push(mid(e[0], e[1], .03)); R.push(mid(e[0], e[1], .97)); } last = e;
  });
  for (const S of [L, R]) { K.tube(S.map(p => [p[0], p[1] + .95, p[2]]), .022, 0xf0ede2, { n: 3 }); for (const p of S) K.cyl(p[0], .8, p[2], .04, .98, 0xe9ebea, { n: 5 }); }
}
// the way over the bridge, for the test: middle of a ramp from its foot (0 south, 1 north), and the middle of the walkway
const across = Math.atan2(NORTH.c[1] - SOUTH.c[1], NORTH.c[0] - SOUTH.c[0]);
export const WAY = {
  ramp: q => { const { c, R } = q ? NORTH : SOUTH, e = 2.3 / R, n = 90; return Array.from({ length: n + 1 }, (_, i) => { const a = across + q * Math.PI + e + (TAU * 3 - 2 * e) * i / n; return [c[0] + Math.cos(a) * (R - 1.2), c[1] + Math.sin(a) * (R - 1.2)]; }); },
  deck: [0, 1].flatMap(q => { const { c, R } = q ? NORTH : SOUTH, a = across + q * Math.PI, P = [[c[0] + Math.cos(a) * (R - 1.2), c[1] + Math.sin(a) * (R - 1.2)], [c[0] + Math.cos(a) * (R + 6), c[1] + Math.sin(a) * (R + 6)]]; return q ? P.reverse() : P; }),
};
export const jinha = {
  id: 'jinha', x: X(129.3472), z: Z(35.3883), show: 1100, near: 420, probes: [SOUTH.c, NORTH.c, HOUSE, QUAY[1], HEAD[4], MOLE[2]],
  *build(K, { ground }) {
    const y = plaza(K, ground, FOOT, PAVE), h = plaza(K, ground, HEAD, PAVE); yield;
    bridge(K, y, h); yield; breakwater(K, y); octagon(K, ground(...HOUSE) + .1); floating(K); yield;
    // the round stage of the plaza, its flower beds and lamps
    const [sx, sz] = at([129.346504, 35.388598]); for (const [r, c, d] of [[6.2, 0x8b8178, .02], [4.6, 0xa39488, .04], [2.6, 0x6f6963, .06]]) K.cyl(sx, y - .1, sz, r, .1 + d, c, { n: 24 });
    for (const [lon, lat] of [[129.346204, 35.388771], [129.346204, 35.388696], [129.346257, 35.38864]]) { const [x, z] = at([lon, lat]); K.cyl(x, y - .1, z, 2, .5, 0xa8a297, { n: 12 }); K.ball(x, y + .3, z, 1.8, 0x4f6b38, { n: 10, m: 3, sy: .45, lo: .5 }); K.block(x, z, 2.8, 2.8, y + .4); }
    for (const [lon, lat] of [[129.3461, 35.38903], [129.34638, 35.38884], [129.34667, 35.38868]]) lamp(K, ...[at([lon, lat])].flatMap(([x, z]) => [x, y, z])); yield;
    yield* blocks(K, ground, QUAY, 2, 3, -1, 10); yield* blocks(K, ground, MOLE, 3, 3, 1, 900);
  },
};

/* ---------- Hakdong ---------- */
const HK = { a: at([128.64000, 34.77283]), b: at([128.64159, 34.77241]), q: at([128.64020, 34.77258]), r: at([128.64070, 34.77244]) };
// a concrete quay: kerb, tyres on the sides, mooring posts; a slope from the shore for the first metres
function quay(K, ground, a, b, w, top, slope) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), h = w / 2, y0 = Math.max(top, ground(...a) + .05), n = 8;
  K.at(a[0], 0, a[1], yaw, () => {
    for (let i = 0; i < n; i++) { const p = i / n * slope, q = (i + 1) / n * slope, u = y0 + (top - y0) * i / n, v = y0 + (top - y0) * (i + 1) / n; slab(K, [[-h, u, p], [h, u, p]], [[-h, v, q], [h, v, q]], 4, 0xa29e94, 0x8a877e); K.solid([[-h, p], [h, p], [h, q], [-h, q]], (u + v) / 2, true); }
    const m = Math.ceil((L - slope) / 8); for (let i = 0; i < m; i++) { const d = (L - slope) / m, z = slope + (i + .5) * d; K.tone(.93 + .1 * rnd(i, w), () => K.box(0, -4, z, w, top + 4, d - .03, 0xa7a399)); }
    K.solid([[-h, slope], [h, slope], [h, L], [-h, L]], top, true);
    for (const s of [-1, 1]) { K.box(s * (h - .14), top, (L + slope) / 2, .22, .18, L - slope, 0xb4b0a6); for (let z = slope + 6; z < L; z += 9) { K.cyl(s * (h - .5), top, z, .15, .42, 0x35393b, { n: 7, r1: .2 }); K.near(() => K.tube(Array.from({ length: 9 }, (_, i) => [s * (h + .12), top - .75 + Math.sin(i / 8 * TAU) * .42, z + 3 + Math.cos(i / 8 * TAU) * .42]), .13, 0x25282a, { n: 5 })); } }
  });
  return yaw;
}
// tour boat, 24 m, moored: hull by stations [z, half width, deck height], two decks of windows, open deck on top
function boat(K, x, z, yaw) {
  const S = [[-12, 2.5, 1.5], [-8, 2.9, 1.45], [0, 3, 1.5], [5, 2.75, 1.65], [9, 1.7, 1.95], [12, .05, 2.4]];
  K.at(x, 0, z, yaw, () => {
    for (let i = 1; i < S.length; i++) { const [a, b] = [S[i - 1], S[i]]; for (const s of [-1, 1]) { const f = (c, k, y) => [s * c[1] * k, y ?? c[2] + .75, c[0] - (k < 1 ? (c[0] > 5 ? .9 : 0) : 0)], q = (p, r, u, v, c) => s > 0 ? K.quad(p, r, u, v, c) : K.quad(r, p, v, u, c); q(f(b, .8, -.6), f(a, .8, -.6), f(a, .95, .5), f(b, .95, .5), 0x7c3a34); q(f(b, .95, .5), f(a, .95, .5), f(a, 1), f(b, 1), 0xe4e8ea); q(f(b, 1.012, b[2] + .35), f(a, 1.012, a[2] + .35), f(a, 1.012, a[2] + .6), f(b, 1.012, b[2] + .6), 0x2f6c9e); } K.quad([a[1], a[2], a[0]], [-a[1], a[2], a[0]], [-b[1], b[2], b[0]], [b[1], b[2], b[0]], 0x8c9a96); }
    K.quad([2.4, -.6, -12], [-2.4, -.6, -12], [-2.5, 2.25, -12], [2.5, 2.25, -12], 0xe4e8ea);
    for (const [y, w, l, m] of [[1.45, 4.9, 15, -2], [3.95, 4.4, 11, -2.6]]) { K.box(0, y, m, w, .9, l, WHITE); K.box(0, y + .9, m, w - .08, 1.1, l - .08, 0x35505f, { g: .3 }); K.box(0, y + 2, m, w + .5, .5, l + .6, WHITE, { skip: '' }); K.near(() => { for (let k = -l / 2 + .1; k <= l / 2; k += 1.45) for (const s of [-1, 1]) K.box(s * (w / 2 - .02), y + .9, m + k, .06, 1.1, .16, WHITE, { skip: 'bt' }); }); }
    K.box(0, 6.45, 1.6, 2.6, 1.7, 2.2, WHITE, { top: .86 }); K.box(0, 7.1, 1.75, 2.5, .6, 2.1, 0x35505f); K.tube([[0, 8.1, .8], [0, 10.6, .4]], .06, 0xd9dcdc); K.box(0, 9.6, .5, 1.3, .1, .12, 0xd9dcdc, { skip: '' });
    const E = [[-2.3, 6.45, 2.6], [-2.3, 6.45, -8], [2.3, 6.45, -8], [2.3, 6.45, 2.6]]; K.tube(E.map(p => [p[0], p[1] + 1, p[2]]), .03, 0xd9dcdc, { n: 4 }); K.near(() => { for (let k = -8; k < 3; k += 1.5) for (const s of [-2.3, 2.3]) K.box(s, 6.45, k, .05, 1, .05, 0xd9dcdc, { skip: 'bt' }); for (let k = -7; k < 0; k += 1.3) for (const s of [-1.1, 1.1]) { K.box(s, 6.85, k, 1.5, .06, .42, 0x3f78a8, { skip: '' }); K.box(s, 6.45, k, 1.2, .4, .1, 0x8a9294, { skip: 'bt' }); K.box(s, 6.9, k - .22, 1.5, .45, .05, 0x3f78a8, { skip: '' }); } });
    K.solid([[-3, -12], [3, -12], [3, 5], [1.7, 9], [0, 12], [-1.7, 9], [-3, 5]], 6.45);
  });
}
export const hakdong = {
  id: 'hakdong', x: X(128.6410), z: Z(34.7726), show: 900, near: 330, probes: [HK.a, HK.q, mid(HK.a, HK.b)],
  *build(K, { ground }) {
    const yaw = quay(K, ground, HK.a, HK.b, 6.5, 2.35, 14), [x, z] = HK.b, s = Math.sin(yaw), c = Math.cos(yaw), W = (r, f) => [x + c * r + s * f, z - s * r + c * f]; yield;
    quay(K, ground, HK.q, HK.r, 9, 1.9, 9); yield;
    // head of the pier with a shelter for those who wait, a life ring and two lamps
    K.at(x, 0, z, yaw, () => {
      K.box(0, -4, 8, 25, 6.35, 17, 0xa7a399); K.solid([[-12.5, -.5], [12.5, -.5], [12.5, 16.5], [-12.5, 16.5]], 2.35, true);
      K.box(0, 2.35, 16.35, 25, .2, .25, 0xd8b437); for (const q of [-12.35, 12.35]) K.box(q, 2.35, 8, .25, .2, 17, 0xd8b437);
      for (const [a, b] of [[-11.8, 2], [-11.8, 14], [11.8, 2], [11.8, 14], [-5, 15.7], [5, 15.7]]) K.cyl(a, 2.35, b, .16, .45, 0x35393b, { n: 8, r1: .22 });
      for (const a of [-10, -5]) for (const b of [4, 7]) K.box(a, 2.35, b, .12, 2.6, .12, 0xd9dcdc, { skip: 'bt' }); K.box(-7.5, 4.95, 5.5, 6.2, .14, 4.2, 0x5b7f97, { skip: '' }); K.box(-7.5, 2.35, 4, 5, 2.3, .06, 0x8fa9b1); K.block(-7.5, 4, 5, .3, 5);
      for (const b of [4.7, 6.3]) { K.box(-7.5, 2.75, b, 4.4, .07, .42, 0x8d6e4d, { skip: '' }); for (const a of [-9.3, -5.7]) K.box(a, 2.35, b, .1, .4, .38, 0x6d7375); }
      K.box(9.5, 2.35, 12, .09, 1.7, .09, 0xd9dcdc); K.near(() => K.tube(Array.from({ length: 11 }, (_, i) => [9.5 + Math.cos(i / 10 * TAU) * .32, 3.6 + Math.sin(i / 10 * TAU) * .32, 12.1]), .07, 0xe0672e, { n: 5 }));
    });
    for (const [r, f] of [[3, -.2], [-3, -52], [3, -100], [-11, 15.6]]) { const [a, b] = W(r, f); lamp(K, a, 2.35, b); } yield;
    boat(K, ...W(15.9, 5), yaw + Math.PI);
  },
};

/* ---------- Sangju ---------- */
const JETTY = [[127.98552, 34.71976], [127.98605, 34.71935], [127.98662, 34.71878]].map(at), ROUND = at([127.98480, 34.71820]);
export const sangju = {
  id: 'sangju', x: X(127.9857), z: Z(34.7190), show: 800, near: 300, probes: [ROUND, JETTY[0], JETTY[1], JETTY[2], [ROUND[0] + 18, ROUND[1]], [ROUND[0], ROUND[1] - 18]],
  *build(K, { ground }) {
    // jetty: rough stone on both sides of a concrete path that comes down from the shore
    const W = walk(JETTY, 3), n = W.length, y = i => Math.max(2.15, ground(W[0][0], W[0][1]) + .05 - i * .22); let last = null;
    for (let i = 0; i < n; i++) {
      const [x, z, ux, uz] = W[i], e = [[x - uz * 1.6, y(i), z + ux * 1.6], [x + uz * 1.6, y(i), z - ux * 1.6]]; if (i % 10 === 9) yield;
      if (last) { slab(K, last, e, 1.6, i % 2 ? 0xa49f94 : 0x9c978d, 0x8d897f); floor(K, [last[0], last[1], e[1], e[0]].map(p => [p[0], p[2]]), (last[0][1] + y(i)) / 2); }
      last = e; if (y(i) - ground(x, z) < .5 && i < 5) continue;
      for (const s of [-1, 1]) for (const [d, r, h] of [[2.3, 1.25, y(i) - 1.05], [3.8, 1.4, .1]]) { const j = i * 7 + s * 3 + d, a = x - uz * s * d + ux * rnd(j, 1), b = z + ux * s * d + uz * rnd(j, 2); K.rock(a, Math.max(h, ground(a, b) - .5), b, r + .35 * rnd(j, 3), [0x8c877d, 0x7d7870, 0x9a9488][Math.floor(rnd(j, 4) * 3)], { seed: j, n: 6, m: 3 }); }
    }
    const T = [last[0], last[1]].map(p => [p[0], p[2]]); for (let i = 0; i < 5; i++) { const p = mid(T[0], T[1], i / 4), [, , ux, uz] = W[n - 1], a = p[0] + ux * 1.5, b = p[1] + uz * 1.5; K.rock(a, .5, b, 1.5, 0x857f76, { seed: 400 + i, n: 6, m: 3 }); }
    for (const s of [-1, 1]) for (let i = 5; i + 1 < n; i += 1) { const [a, b] = [W[i], W[i + 1]], q = s * 3.2; K.solid(strip([a[0] - a[3] * q, a[1] + a[2] * q], [b[0] - b[3] * q, b[1] + b[2] * q], 1.5), 1.5, true); }
    yield;
    // round plaza: rings of paving round a compass star, a sitting wall towards the sea, lamps
    const [x, z] = ROUND, P = Array.from({ length: 28 }, (_, i) => [x + Math.cos(i / 28 * TAU) * 20, z + Math.sin(i / 28 * TAU) * 20]), h = plaza(K, ground, P, 0xa79f92);
    for (const [r, c, d] of [[17.2, 0x8c7566, .012], [15.4, 0xaaa396, .024], [9, 0x8c7566, .036], [7.6, 0xb0aa9e, .048]]) K.lathe(x, z, [[r, h - .1], [r, h + d], [0, h + d]], c, { n: 28 });
    K.at(x, h + .06, z, 0, () => { for (let i = 0; i < 8; i++) { const a = i * TAU / 8, r = i % 2 ? 4 : 6.6, b = .28, f = (q, t) => [Math.cos(t) * q, 0, Math.sin(t) * q]; up(K, f(0, 0), f(1.5, a + b * 1.4), f(r, a), 0x6b5b50); up(K, f(0, 0), f(r, a), f(1.5, a - b * 1.4), 0xc9c2b4); } });
    for (let i = 0; i < 17; i++) { if (i % 6 === 5) continue; const a = -.35 + i * .16, b = a + .155, f = (q, t) => [x + Math.cos(t) * q, z + Math.sin(t) * q], Q = [f(19.7, b), f(19.7, a), f(19.1, a), f(19.1, b)]; for (let k = 0; k < 4; k++) { const p = Q[k], q = Q[(k + 1) % 4]; K.quad([p[0], h - .1, p[1]], [q[0], h - .1, q[1]], [q[0], h + .45, q[1]], [p[0], h + .45, p[1]], 0x9c958a); } K.quad(...Q.map(p => [p[0], h + .45, p[1]]), 0xb1aa9e); floor(K, Q, h + .45); }
    for (let i = 0; i < 6; i++) { const a = .5 + i * TAU / 6; lamp(K, x + Math.cos(a) * 18.2, h, z + Math.sin(a) * 18.2); }
  },
};
