// Entrance houses of Jeolmul Natural Recreation Forest, Myeongnim-ro 584, Jeju.
// The building tile has three outlines on the wooded slope: 18 x 12 m by the road
// junction, 15.5 x 8 m in the middle and 19 x 10.5 m above. From the air they are
// three staggered dark pitched roofs along one bearing, with a pale path curling
// up on the uphill side into a small bright yard, a pale deck at the east end of
// the middle house and a white roofed shed. Walls, floors and stairs follow those
// outlines and that ground. Which house serves what, basalt and cedar walls,
// windows, the carved posts and every height are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { lavaFace } from './lib/jeju-kit.mjs';

const b = startModel(584, [.66, .5, .28]), id = 'forest-jeju-jeolmul', G = 6;
const lava = 0x62605c, cedar = 0x8c5f41, log = 0x9a7350, beam = 0x66462f, dark = 0x3e3630, shingle = 0x4e504f, glass = 0x47595c, stone = 0x8b867c, plank = 0x8a7259;
const GX = [-30, -24, -18, -12, -6, 0, 6, 12, 18, 24], GZ = [-18, -12, -6, 0, 6, 12, 18, 24];
const DEM = `-5.6 -5.2 -4.7 -4.3 -3.9 -3.7 -3.9 -4.3 -4.5 -4.7 -4.4 -4.1 -3.6 -3 -2.6 -2.4 -2.5 -2.9 -3.4 -3.6 -3.4 -3 -2.5 -1.9 -1.4 -1 -1.1 -1.5 -2.1 -2.5 -2.1 -1.9 -1.5 -.9 -.4 0 .1 -.3 -.8 -1.4
-.8 -.7 -.3 .2 .7 1.1 1.1 .8 .3 -.4 .7 .6 1 1.4 1.9 2.2 2.2 1.8 1.3 .7 2 2 2.2 2.6 3 3.2 3 2.6 2.2 1.7 2.9 2.9 3.1 3.4 3.8 3.8 3.7 3.3 2.9 2.6`.split(/\s+/).map(Number);
const ground = (x, z) => { const p = Math.max(0, Math.min(8.999, (x + 30) / 6)), q = Math.max(0, Math.min(6.999, (z + 18) / 6)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (m, n) => DEM[n * 10 + m]; return G + (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / l, tz = (q[1] - p[1]) / l; return [l, (u, y, d = 0) => [p[0] + tx * u - tz * d, y, p[1] + tz * u + tx * d]]; };
const post = (f, u0, u1, y0, y1, d0, d1, hex) => { panel(b, f, u0, u1, y0, y1, d1, hex); addQuad(b, f(u0, y0, d0), f(u0, y0, d1), f(u0, y1, d1), f(u0, y1, d0), shade(hex, .86)); addQuad(b, f(u1, y0, d1), f(u1, y0, d0), f(u1, y1, d0), f(u1, y1, d1), shade(hex, .86)); };
const sides = (x0, x1, z0, z1) => [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]].map(([p, q]) => edge(p, q));
const stones = (f, u0, u1, y0, y1, size = .95, course = .5) => y1 - y0 > .1 && lavaFace(b, f, u0, u1, y0, y1, 0, { size, course, hex: lava });
// Horizontal cedar boards.
const boards = (f, u0, u1, y0, y1, h = .3) => { if (u1 - u0 < .05 || y1 - y0 < .05) return; const n = Math.max(1, Math.round((y1 - y0) / h)); for (let i = 0; i < n; i++) { const a = y0 + i * (y1 - y0) / n, c = a + (y1 - y0) / n; addQuad(b, f(u0, a, .05), f(u1, a, .05), f(u1, c, .015), f(u0, c, .015), jitter(b, cedar, .1)); } };
function window(f, u0, u1, y0, y1, cols, lit = .5, d = .04) {
  const w = (u1 - u0) / cols; for (let i = 0; i < cols; i++) { const on = b.rng() < lit; panel(b, f, u0 + i * w, u0 + (i + 1) * w, y0, y1, d, on ? shade(0x7c8a80, .8 + b.rng() * .3) : jitter(b, glass, .16), on ? GLOW : 0); }
  for (let i = 0; i <= cols; i++) post(f, u0 + i * w - .045, u0 + i * w + .045, y0, y1, d, d + .09, beam); bar(b, f, u0 - .1, u1 + .1, y0 - .1, y0, 0, d + .14, beam); bar(b, f, u0 - .1, u1 + .1, y1, y1 + .1, 0, d + .1, beam);
}
const door = (f, u, y, w = 1.6, h = 2.25) => { window(f, u - w / 2, u + w / 2, y + .02, y + h, 2, 1); for (const s of BOTH) bar(b, f, u + s * .13 - .02, u + s * .13 + .02, y + .85, y + 1.5, .06, .15, 0x9a9c98); };

// Dark pitched roof along x: shingle courses, boarded underside, verge boards.
function gable(x0, x1, z0, z1, H, R, ov = .9, cols = 9, rows = 5) {
  const cz = (z0 + z1) / 2, hz = (z1 - z0) / 2, X0 = x0 - ov, X1 = x1 + ov, e = ov / hz, L = 1 + e;
  for (const s of BOTH) { const at = (x, t, up = 0) => [x, H + R - R * t + .2 + up, cz + s * hz * t], q = (hex, ...v) => addQuad(b, ...(s > 0 ? v : v.reverse()), hex);
    for (let r = 0; r < rows; r++) { for (let i = 0; i < cols; i++) { const a = X0 + (i + (r % 2) * .5) * (X1 - X0) / cols, c = Math.min(X1, a + (X1 - X0) / cols), A = i ? a : X0; q(jitter(b, shingle, .09), at(A, L * (r + 1) / rows, .06), at(c, L * (r + 1) / rows, .06), at(c, L * r / rows), at(A, L * r / rows)); } q(0x3a3d3c, at(X0, L * (r + 1) / rows, r === rows - 1 ? -.24 : 0), at(X1, L * (r + 1) / rows, r === rows - 1 ? -.24 : 0), at(X1, L * (r + 1) / rows, .06), at(X0, L * (r + 1) / rows, .06)); }
    q(0x8a6a4c, at(X1, L, -.24), at(X0, L, -.24), at(X0, 0, -.24), at(X1, 0, -.24));
    for (const [x, k] of [[X0, -1], [X1, 1]]) { const v = [at(x, L, -.26), at(x, 0, -.26), at(x, 0, .1), at(x, L, .1)]; addQuad(b, ...(k * s > 0 ? v : v.reverse()), beam); } }
  addBox(b, X0, X1, H + R + .12, H + R + .36, cz - .17, cz + .17, 0x3b3e3d);
  return u => H + R * (1 - Math.abs(u - hz) / hz);
}
// Boarded gable wall over a side of length l.
const gableEnd = (f, l, H, top) => { const n = 9; for (let i = 0; i < n; i++) { const a = i * l / n, c = (i + 1) * l / n; addQuad(b, f(a, H, .02), f(c, H, .02), f(c, top(c), .02), f(a, top(a), .02), jitter(b, cedar, .1)); } bar(b, f, l / 2 - .1, l / 2 + .1, H, top(l / 2) - .1, 0, .14, beam); bar(b, f, l * .18, l * .82, H + (top(l / 2) - H) * .36 - .1, H + (top(l / 2) - H) * .36 + .1, 0, .16, beam); };
const foot = (f, l) => Math.max(0, Math.min(ground(f(0, 0)[0], f(0, 0)[2]), ground(f(l, 0)[0], f(l, 0)[2])) - .7);
// Side: basalt to the sill, boards to the eaves, openings [u0, u1, sill, head, columns] between them.
function side([l, f], F, H, O = [], base = foot(f, l), sill = .95) {
  stones(f, 0, l, Math.min(base, F), F + .05, 1.3, .62); let u = 0;
  for (const o of [...O, null]) { const e = o ? o[0] : l; if (e - u > .1) { stones(f, u, e, F + .05, F + sill, 1.2, .5); boards(f, u, e, F + sill, H); } if (o) { const [a, c, lo, hi, n, k] = o; if (lo > .3) stones(f, a, c, F + .05, F + lo - .08, 1.2, .5); boards(f, a, c, F + hi + .06, H); panel(b, f, a, c, F + lo - .1, F + hi + .08, -.02, dark); window(f, a + .08, c - .08, F + lo, F + hi, n, k ?? .5); u = c; } }
  bar(b, f, -.04, l + .04, F + sill - .08, F + sill + .06, 0, .13, beam); for (const q of [.12, l - .12]) post(f, q - .13, q + .13, F + sill, H, 0, .11, beam);
}

// ---- House by the road junction: a lower storey opens at its west end.
const TA = G - .9, LA = G - 3.4;
{ const [x0, x1, z0, z1] = [-28.6, -10.5, -12.6, -.5], H = TA + 2.9, S = sides(x0, x1, z0, z1), top = gable(x0, x1, z0, z1, H, 2.7);
  side(S[0], TA, H, [[1.4, 5.4, .9, 2.3, 4], [7, 11, .9, 2.3, 4], [13.2, 15.6, .05, 2.4, 3, 1]]); side(S[1], TA, H, [[4.6, 7.4, .9, 2.3, 3]]); side(S[2], TA, H, [[1.6, 5.2, .8, 2.3, 4], [7.2, 10.8, .8, 2.3, 4], [12.8, 16.4, .8, 2.3, 4]]); side(S[3], TA, H, [[1.6, 4.6, .8, 2.3, 3], [7.4, 10.4, .8, 2.3, 3]]);
  for (const i of [1, 3]) gableEnd(S[i][1], S[i][0], H, top);
  { const [l, f] = S[2]; for (const u of [2.4, 8, 13.6]) { panel(b, f, u - .1, u + 2.3, LA + .7, LA + 2.2, .05, dark); window(f, u, u + 2.2, LA + .8, LA + 2.1, 2, .4, .08); } }
  { const [, f] = S[3], u = 5.2; panel(b, f, u - 1.7, u + 1.7, LA - .1, LA + 2.4, .05, dark); window(f, u - 1.6, u + 1.6, LA, LA + 2.3, 4, 1, .08); for (const s of BOTH) bar(b, f, u + s * .13 - .02, u + s * .13 + .02, LA + .85, LA + 1.5, .1, .2, 0x9a9c98);   // west door under a white canopy
    bar(b, f, u - 3.3, u + 3.3, LA + 2.45, LA + 2.62, 0, 2.1, 0xc4c2b8); for (const s of BOTH) { const p = f(u + s * 3, 0, 1.85); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: 0, y1: LA + 2.45, r0: .13, r1: .11, sides: 8, hex: log, capTop: false }); }
    bar(b, f, u - 3.4, u + 3.4, 0, LA - .02, 0, 2.6, stone); bar(b, f, u - 2.9, u + 2.9, LA + 2.62, LA + 3.2, 1.9, 2.04, 0x4d3828); panel(b, (a, y, d) => f(2 * u - a, y, -d), u - 2.9, u + 2.9, LA + 2.62, LA + 3.2, -1.9, 0x4d3828); signText(b, f, '절물자연휴양림', u, LA + 2.71, .4, { d: 2.06, hex: 0xe6dabb, gap: .16 }); }
  { const f = (u, y, d = 0) => [-14.2 + u, y, z1 + d]; bar(b, f, -1.9, 1.9, TA + 2.52, TA + 2.66, 0, 1.3, beam); addBox(b, -16.2, -12.2, Math.max(0, TA - 1.6), TA, z1, z1 + 1.5, stone); } }

// ---- Glazed link and the middle house with the porch on the yard.
const TB = G + .35;
{ const [x0, x1, z0, z1] = [-4.2, 11.4, -7.2, .9], H = TB + 2.8, S = sides(x0, x1, z0, z1), top = gable(x0, x1, z0, z1, H, 2.1, .8, 8, 4);
  side(S[0], TB, H, [[1.2, 4.2, .9, 2.2, 3], [5.6, 8.4, .05, 2.4, 4, 1], [10.6, 14.2, .9, 2.2, 4]]); side(S[1], TB, H, [[3.2, 5, .05, 2.3, 2, .6]]); side(S[2], TB, H, [[1.4, 4, .8, 2.2, 3], [6.4, 9, .8, 2.2, 3], [11.4, 14, .8, 2.2, 3]]); side(S[3], TB, H, [[5.2, 7.2, .9, 2.2, 2]]);
  for (const i of [1, 3]) gableEnd(S[i][1], S[i][0], H, top);
  const px = 2.8, zf = z1 + 2.3; addBox(b, px - 2.5, px + 2.5, Math.max(0, TB - 1.4), TB, z1, zf, stone); addBox(b, px - 2.5, px + 2.5, 0, TB - .17, zf, zf + .4, 0x8a8479);
  for (const s of BOTH) addPolyFrustum(b, { cx: px + s * 2.1, cz: zf - .35, y0: TB, y1: TB + 2.5, r0: .17, r1: .15, sides: 8, hex: log, capTop: false }); addBox(b, px - 2.5, px + 2.5, TB + 2.5, TB + 2.7, z1, zf, beam, 0, { bottom: true }); addQuad(b, [px - 2.7, TB + 2.72, zf + .2], [px + 2.7, TB + 2.72, zf + .2], [px + 2.7, TB + 2.95, z1], [px - 2.7, TB + 2.95, z1], shingle);
  const f = (u, y, d = 0) => [px + u, y, zf + .02 + d]; bar(b, f, -1.7, 1.7, TB + 2.3, TB + 2.95, 0, .09, 0x4d3828); panel(b, (u, y, d) => f(-u, y, -d), -1.7, 1.7, TB + 2.3, TB + 2.95, 0, 0x4d3828); signText(b, f, '방문자안내', 0, TB + 2.42, .4, { d: .105, hex: 0xe6dabb, gap: .15 });
  const [a, c, d, e] = [x0, -10.5, -4.6, -.6], y = TB + 2.3; addBox(b, c, a, y, y + .22, d - .3, e + .3, 0x9a9b95, 0, { bottom: true }); addQuad(b, [-8.8, y + .24, -1.6], [-6, y + .24, -1.6], [-6, y + .24, -3.6], [-8.8, y + .24, -3.6], 0x35424a); addBox(b, c, a, 0, TA + .02, d, e, stone); for (const z of [d, e]) { const E = z === e ? edge([c, z], [a, z]) : edge([a, z], [c, z]); window(E[1], .1, E[0] - .1, TA + .1, y, 5, .5); }
  for (let i = 0; i < 6; i++) addBox(b, a - 1.9 + i * .3, a, TA, TA + (i + 1) * .2, d + .3, e - .3, stone); }

// ---- Pale deck at the east end and the white roofed shed below it.
{ const [x0, x1, z0, z1] = [11.4, 20.6, -4.4, 4.8], y = TB; for (let i = 0; i < 10; i++) { const w = (x1 - x0) / 10; addQuad(b, [x0 + i * w + .02, y, z1], [x0 + (i + 1) * w - .02, y, z1], [x0 + (i + 1) * w - .02, y, z0], [x0 + i * w + .02, y, z0], jitter(b, 0x9b917e, .05)); }
  for (const [p, q, r] of [[[x0, z1], [x1, z1], 0], [[x1, z1], [x1, z0], 1], [[x1, z0], [x0, z0], 1]]) { const [l, f] = edge(p, q); bar(b, f, 0, l, y - .3, y + .02, -.02, .06, beam); if (r) { const n = 6, h = 1.05; for (let i = 0; i <= n; i++) bar(b, f, i * (l - .1) / n, i * (l - .1) / n + .1, y, y + h, -.1, 0, beam); for (const v of [.5, 1]) bar(b, f, 0, l, y + h * v - .04, y + h * v + .04, -.09, -.01, beam); } }
  addQuad(b, [x0, y - .3, z0], [x1, y - .3, z0], [x1, y - .3, z1], [x0, y - .3, z1], dark); for (const x of [12.4, 16, 20.2]) for (const z of [-4, 0]) addBox(b, x - .14, x + .14, 0, y - .3, z - .14, z + .14, beam); for (const z of [-1.4, 1.4]) { addBox(b, 15, 17.6, y + .7, y + .78, z - .4, z + .4, 0xa1805d, 0, { bottom: true }); for (const s of BOTH) { addBox(b, 16.3 + s - .06, 16.3 + s + .06, y, y + .7, z - .3, z + .3, beam); addBox(b, 15.1, 17.5, y + .4, y + .46, z + s * .8 - .15, z + s * .8 + .15, 0xa1805d, 0, { bottom: true }); } } }
{ const [x0, x1, z0, z1] = [13.9, 18.8, -10, -5.4], F = G - 2.3, H = F + 2.3, r = .8, m = (z0 + z1) / 2; sides(x0, x1, z0, z1).forEach(([l, f], i) => { panel(b, f, 0, l, 0, H, 0, jitter(b, 0xa39d90, .04)); if (i % 2) addTri(b, f(0, H), f(l, H), f(l / 2, H + r), 0xa39d90); if (i === 2) { bar(b, f, 1, 2.1, F, F + 2, 0, .06, 0x6b7672); window(f, 2.9, 4.2, F + 1, F + 1.9, 2, .3); } }); for (const s of BOTH) { const v = [[x0 - .3, H - .1, m + s * (z1 - m + .35)], [x1 + .3, H - .1, m + s * (z1 - m + .35)], [x1 + .3, H + r + .06, m], [x0 - .3, H + r + .06, m]]; addQuad(b, ...(s > 0 ? v : v.reverse()), 0xc9c8c0); addQuad(b, ...v.map(p => [p[0], p[1] - .06, p[2]]), dark); } }

// ---- Upper house: woodcraft hall, its door in the west gable on the yard.
{ const [x0, x1, z0, z1] = [1.9, 20.9, 5.6, 16.2], F = G + 1.75, H = F + 3, S = sides(x0, x1, z0, z1), top = gable(x0, x1, z0, z1, H, 2.5);
  side(S[0], F, H, [[2, 5.4, 1.35, 2.4, 4], [7.8, 11.2, 1.35, 2.4, 4], [13.6, 17, 1.35, 2.4, 4]]); side(S[1], F, H, [[3.4, 7.2, .9, 2.3, 4]]); side(S[2], F, H, [[1.4, 5.4, .8, 2.3, 4], [7.4, 11.6, .8, 2.3, 4], [13.6, 17.6, .8, 2.3, 4]]); side(S[3], F, H, [[1, 3, .9, 2.2, 2], [4, 7.4, .05, 2.5, 4, 1], [8.2, 9.8, .9, 2.2, 2]]);
  for (const i of [1, 3]) gableEnd(S[i][1], S[i][0], H, top);
  const [l, f] = S[3]; bar(b, f, 3, 8.4, H - .06, H + .1, 0, 1.6, beam); for (const u of [3.3, 8.1]) { const p = f(u, 0, 1.4); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: F - .5, y1: H - .06, r0: .15, r1: .13, sides: 8, hex: log, capTop: false }); } bar(b, f, 3.6, 7.8, H + .12, H + .72, 1.3, 1.42, 0x4d3828); panel(b, (u, y, d) => f(l - u, y, -d), l - 7.8, l - 3.6, H + .12, H + .72, -1.3, 0x4d3828); signText(b, f, '목공예체험장', 5.7, H + .22, .4, { d: 1.44, hex: 0xe6dabb, gap: .15 }); bar(b, f, 2.6, 8.8, 0, F - .02, 0, 1.8, stone); bar(b, f, 2.6, 8.8, 0, F - .19, 1.8, 2.2, 0x8a8479); }

// ---- The path along the uphill side and the bright yard between the houses.
const strip = (A, B, n, hex, up) => { const y = (x, z) => ground(x, z) + up; for (let i = 1; i < A.length; i++) for (let k = 0; k < n; k++) { const at = (P, Q, t) => { const x = P[0] + (Q[0] - P[0]) * t, z = P[1] + (Q[1] - P[1]) * t; return [x, y(x, z), z]; }; addQuad(b, at(A[i - 1], B[i - 1], (k + 1) / n), at(A[i], B[i], (k + 1) / n), at(A[i], B[i], k / n), at(A[i - 1], B[i - 1], k / n), jitter(b, hex, .05)); } };
strip([[-30, -.3], [-26, -.2], [-22, 0], [-18, .1], [-14, .3], [-11, .6], [-8, 2.4], [-5, 4.8], [-3.5, 7], [-3, 9.5], [-2.8, 12], [-1.4, 15], [1, 17], [4, 18], [8, 18.6]], [[-30, 3], [-26, 2.9], [-22, 2.9], [-18, 3.4], [-15, 4.2], [-12.6, 5.4], [-10.2, 7.3], [-8.2, 9.2], [-6.6, 11], [-6, 12.8], [-5.6, 15], [-4, 17.6], [-1.6, 19.4], [3, 20.6], [8, 20.9]], 2, 0x8b816c, .1);
strip([[-4.6, 1], [-2.6, 1], [-1, 1], [.2, 1], [.25, 3.4], [2.8, 3.4], [5.6, 3.4]], [[-5, 4.8], [-3.5, 6.8], [-2.8, 8.6], [-1, 8.4], [.4, 6.4], [1.6, 5.5], [5.8, 5.5]], 3, 0xb4b3ab, .14);
// ---- Carved cedar guardian posts below the terrace, each with its own face.
[[-11, 0, 8.4], [-9.6, 1, 10], [-8.4, 2, 11.8], [-7.5, 0, 13.8], [-7, 1, 15.8], [-6.3, 2, 17.8]].forEach(([x, k, z], i) => {
  const y = ground(x, z), h = 2.5 + (i * 7 % 4) * .22, r = .27, f = (u, v, d = 0) => [x + r * .92 + d, y + v, z - u], hex = jitter(b, 0x9b714d, .12);
  addPolyFrustum(b, { cx: x, cz: z, y0: y - .5, y1: y + h - .5, r0: r * 1.08, r1: r, sides: 8, hex, capTop: false, angleOff: Math.PI / 8 }); addPolyFrustum(b, { cx: x, cz: z, y0: y + h - .5, y1: y + h - .38, r0: r * 1.6, r1: r * 1.5, sides: 8, hex: dark }); addPolyFrustum(b, { cx: x, cz: z, y0: y + h - .38, y1: y + h, r0: r * .95, r1: r * (k ? .35 : .8), sides: 8, hex: k === 1 ? 0x6b4a34 : dark });
  for (const s of BOTH) { const e = h - .82; addTri(b, ...(s > 0 ? [f(.04, e + .16, .05), f(.24, e + .13, .02), f(.22, e + .25, .02)] : [f(-.24, e + .13, .02), f(-.04, e + .16, .05), f(-.22, e + .25, .02)]), dark); bar(b, f, s * .12 - .07, s * .12 + .07, e - .02, e + .1, 0, .07, 0xd9cdb0); panel(b, f, s * .12 - .032, s * .12 + .032, e + .005, e + .075, .075, dark); }
  const nz = h - 1.12; addTri(b, f(-.1, nz, .02), f(0, nz, .2), f(0, nz + .3, .04), 0xa97d56); addTri(b, f(0, nz, .2), f(.1, nz, .02), f(0, nz + .3, .04), 0x8a6242); addTri(b, f(.1, nz, .02), f(0, nz, .2), f(-.1, nz, .02), dark);
  bar(b, f, -.17, .17, nz - .2, nz - .07, 0, .05, [0x7a3a2c, dark, 0x7a3a2c][k]); if (k !== 1) for (let t = 0; t < 4; t++) panel(b, f, -.14 + t * .075, -.085 + t * .075, nz - .15, nz - .08, .056, 0xd9cdb0); else for (const s of BOTH) addTri(b, f(s * .02, nz - .05, .06), f(s * .2, nz - .1, .03), f(s * .1, nz + .01, .05), dark);
  ['숲', '물', '길', '삼', '나', '무'].slice(i, i + 1).forEach(c => signText(b, f, c, 0, h - 1.95, .32, { d: .02, hex: 0x3b2a1f, w: .13 }));
});
await finishModel(b, id, { fine: .8 });
