// Wolchulsan National Park, the Cheonhwang park office and visitor center at 280-43
// Cheonhwangsa-ro, as an aerial view shows it: two long houses with brown metal
// roofs set at a right angle round a pale sloping yard with parked cars, a green
// roof at the east end of the north house, a white car shelter and a narrow store
// with an orange roof. Model axes: +X is south, +Z is west (the yard).
// Storeys, walls, doors, windows and colours below the roofs are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addTri, bar, curtainWall, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(809, [.62, .49, .3]), id = 'npark-wolchulsan-cheonhwang', G = 5;
const brown = 0x614a44, orange = 0xa04f3b, greenR = 0x5f8a6b, granite = 0xaaa396, deep = 0x857f75, cream = 0xc4b79f, brick = 0x8c5f4b, wood = 0x8a6c4e, woodD = 0x4d3b2d, glass = 0x475d66, frame = 0x3c4346;
const yard = (x, z) => G + .5 + .097 * x + .17 * z;   // the yard follows the slope of the hill
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; return Object.assign((u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[1] + uz * u + ux * d], { l }); };
const sides = (x0, x1, z0, z1) => [edge([x0, z1], [x1, z1]), edge([x1, z1], [x1, z0]), edge([x1, z0], [x0, z0]), edge([x0, z0], [x0, z1])]; // west, south, east, north
const win = (f, u0, u1, y0, y1, cols, o = {}) => { curtainWall(b, f, u0, u1, y0, y1, { cols, rows: 1, glass, frame, lit: .45, d: .03, bar: .07, depth: .09, ...o }); bar(b, f, u0 - .1, u1 + .1, y0 - .13, y0, 0, .2, shade(granite, 1.08)); };
// Walls: granite foot to the floor, a brick band, plaster above.
function walls(x0, x1, z0, z1, F, T, { sill = .9, hex = cream } = {}) {
  const S = sides(x0, x1, z0, z1); for (const f of S) {
    panel(b, f, 0, f.l, 0, F, .06, deep); for (const y of [F - .8]) panel(b, f, 0, f.l, y, y + .03, .07, shade(deep, .72)); bar(b, f, 0, f.l, F - .12, F, 0, .14, shade(granite, 1.1));
    panel(b, f, 0, f.l, F, F + sill, .02, brick); panel(b, f, 0, f.l, F + sill * .5, F + sill * .5 + .03, .03, shade(brick, .65));
    panel(b, f, 0, f.l, F + sill, T, 0, hex); bar(b, f, 0, f.l, F + sill, F + sill + .08, 0, .07, granite);
    for (const u of [0, f.l - .32]) bar(b, f, u, u + .32, F, T, 0, .09, shade(granite, .95)); }
  return S;
}
// Low gable with the ridge along Z and standing seams down both slopes.
function gable(x0, x1, z0, z1, eave, rise, hex, { o = .7, step = 2.1, wall = cream } = {}) {
  const c = (x0 + x1) / 2, X = (x1 - x0) / 2, y = d => eave + rise * (1 - d / X), n = Math.round((z1 - z0 + 2 * o) / step), Z0 = z0 - o, w = (z1 - z0 + 2 * o) / n;
  for (const s of BOTH) { const P = (d, z, h = 0) => [c + s * d, y(d) + h, z], q = (...v) => s > 0 ? v : v.reverse(), D = X + o;
    for (let i = 0; i < n; i++) { const a = Z0 + i * w, e = a + w; addQuad(b, ...q(P(0, e), P(D, e), P(D, a), P(0, a)), shade(hex, (s > 0 ? 1.06 : .95) * (.97 + b.rng() * .06)));
      if (i) for (const k of BOTH) addQuad(b, ...(k * s > 0 ? [P(0, a + k * .035), P(D, a + k * .035), P(D, a, .09), P(0, a, .09)] : [P(0, a, .09), P(D, a, .09), P(D, a + k * .035), P(0, a + k * .035)]), shade(hex, k > 0 ? 1.2 : .72)); }
    addQuad(b, ...q(P(D, Z0 + n * w), P(D, Z0 + n * w, -.24), P(D, Z0, -.24), P(D, Z0)), shade(hex, .75)); addQuad(b, ...q(P(X, Z0, -.24), P(D, Z0, -.24), P(D, Z0 + n * w, -.24), P(X, Z0 + n * w, -.24)).reverse(), wood);
    for (const [z, k] of [[Z0, -1], [Z0 + n * w, 1]]) { const v = [P(0, z, .02), P(0, z, -.26), P(D, z, -.26), P(D, z, .02)]; addQuad(b, ...(k * s > 0 ? v : v.reverse()), shade(hex, .8)); const t = [P(0, z, -.26), P(0, z - k * o, -.26), P(D, z - k * o, -.26), P(D, z, -.26)]; addQuad(b, ...(k * s > 0 ? t : t.reverse()), wood); } }
  for (const [z, k] of [[z0, -1], [z1, 1]]) { const v = [[c - X, eave - .02, z], [c + X, eave - .02, z], [c, eave + rise - .1, z]]; addTri(b, ...(k > 0 ? v : v.reverse()), wall); }
  addBox(b, c - .16, c + .16, eave + rise - .04, eave + rise + .1, Z0, Z0 + n * w, shade(hex, .8));
}
const door = (f, u, F, w = 2.4, sign = null) => { bar(b, f, u - w / 2 - .1, u + w / 2 + .1, F, F + 2.55, .02, .1, frame); for (const s of BOTH) panel(b, f, u + s * w / 4 - w / 4 + .06, u + s * w / 4 + w / 4 - .06, F + .08, F + 2.45, .11, 0x87989a, GLOW);
  bar(b, f, u - w / 2 - .8, u + w / 2 + .8, F + 2.75, F + 2.98, 0, 1.9, brown); for (const s of BOTH) { const p = f(u + s * (w / 2 + .6), 0, 1.7); addBox(b, p[0] - .09, p[0] + .09, F - 1.6, F + 2.75, p[2] - .09, p[2] + .09, woodD); } if (sign) { const l = sign.length * .29 + .25; bar(b, f, u - l, u + l, F + 3.02, F + 3.7, 1.55, 1.7, 0x3a332c); signText(b, f, sign, u, F + 3.14, .46, { d: 1.72, bucket: GLOW, hex: 0xe6e1d2, gap: .18 }); } };
// North house: long side to the yard; the east end stands on a full lower storey.
{ const F = G + 1.1, T = F + 3.6, [w, s, e, n] = walls(-23.5, -12.6, -3.2, 10.8, F, T);
  gable(-23.5, -12.6, -3.2, 10.8, T, 1.7, brown); door(s, 5.2, F, 2.8, '월출산국립공원'); for (const [a, c] of [[.9, 2.8], [8, 10.4], [11, 13.2]]) win(s, a, c, F + 1.05, F + 2.6, 3);
  for (const u of [1.4, 5.4, 9.6]) win(n, u, u + 2.8, F + 1.1, F + 2.6, 2); win(w, 7.4, 10, F + 1.1, F + 2.6, 3);
  // Lower west annex with a flat deck, and the green-roofed east end.
  const A = walls(-21.6, -13.2, 10.8, 16.9, F + .5, F + 2.9, { hex: brick }); addBox(b, -21.9, -12.9, F + 2.9, F + 3.15, 10.7, 17.2, 0x7a5f52); win(A[1], 1.4, 4.6, F + 1.5, F + 2.6, 3); for (let i = 0; i < 4; i++) addBox(b, -20.8 + i * 1.9, -19.6 + i * 1.9, F + 3.15, F + 3.5, 12.2, 15.6, jitter(b, 0xa88a70, .1));
  const E = walls(-21.8, -11.9, -9, -3.2, F, T - .5); gable(-21.8, -11.9, -9, -3.2, T - .5, .9, greenR, { o: .4 }); win(E[1], 1, 4.6, F + 1.05, F + 2.5, 4); win(E[2], 1.6, 8.2, F + 1.05, F + 2.5, 6); win(E[2], 2, 7.8, F - 2.4, F - 1, 5, { d: .09 }); win(E[1], 1.2, 3.6, F - 2.1, F - .9, 2, { d: .09 }); }
// East house: the visitor center, its long side and porch to the yard.
{ const F = G + 1.4, T = F + 3.7, [w, s, e, n] = walls(-10.3, 8.4, -13, 0, F, T);
  gable(-10.3, 8.4, -13, 0, T, 2.1, brown); door(w, 9.3, F, 3, '탐방안내소'); for (const [a, c, k] of [[1.2, 5.6, 5], [12.9, 17.4, 5]]) win(w, a, c, F + 1.05, F + 2.75, k, { lit: .6 });
  for (const u of [1.4, 5.4, 9.4]) win(s, u, u + 2.4, F + 1.1, F + 2.6, 2); for (const u of [1.2, 5.6, 10, 14.4]) { win(e, u, u + 3, F + 1.1, F + 2.6, 2); win(e, u, u + 3, F - 2.6, F - 1.2, 2, { lit: .2, d: .09 }); }
  // Notice boards and a bench beside the porch.
  const g = (u, y, d = 0) => w(u, y, d); for (const u of [6.3, 12]) panel(b, g, u - .5, u + .5, F + 1.1, F + 2.4, .05, 0x5f7f66);
  for (const [p, m] of [[w, 9.3]]) for (let i = 0; i < 6; i++) { const q = p(m - 2.2, 0), r = p(m + 2.2, 0); addBox(b, q[0], r[0], G - 2, F - i * .17 - .02, 0, 2.1 + i * .34, shade(granite, .94 + i * .05)); } }
{ const f = sides(-23.5, -12.6, -3.2, 10.8)[1], F = G + 1.1; for (let i = 0; i < 5; i++) { const q = f(3, 0, 0), r = f(7.4, 0, 2.1 + i * .34); addBox(b, q[0], r[0], G - 3, F - i * .17 - .02, r[2], q[2], shade(granite, .94 + i * .05)); } }
// White car shelter with two cars under it, and the narrow store with the orange roof.
{ const x0 = 9, x1 = 16.6, z0 = -1.6, z1 = 5, y = yard(12, 2) + 3; for (let i = 0; i < 3; i++) { const a = x0 + i * (x1 - x0) / 3, c = a + (x1 - x0) / 3; addQuad(b, [a, y + .3, z1], [c, y + .3, z1], [c, y, z0], [a, y, z0], jitter(b, 0xd3d6d8, .03)); addQuad(b, [a, y - .1, z0], [c, y - .1, z0], [c, y + .2, z1], [a, y + .2, z1], 0x9a9ea0); } bar(b, edge([x0, z1], [x1, z1]), 0, x1 - x0, y + .1, y + .34, 0, .06, 0xaeb2b4); panel(b, edge([x1, z1], [x1, z0]), 0, z1 - z0, y - .1, y + .1, 0, 0xaeb2b4);
  for (const x of [x0 + .3, (x0 + x1) / 2, x1 - .3]) for (const z of [z0 + .3, z1 - .3]) addBox(b, x - .06, x + .06, yard(x, z) - .5, y + .1, z - .06, z + .06, 0x9ca1a3); }
for (const [X0, X1, F] of [[10.4, 18.9, G + 1.5], [18.9, 27.4, G + 2.35]]) { const T = F + 2.7, [w, s, e] = walls(X0, X1, -10.9, -4.2, F, T, { sill: .5, hex: 0xb7ab96 }), n = 4, L = X1 - X0 + .6, x = i => X0 - .3 + i * L / n;
  for (let i = 0; i < n; i++) { addQuad(b, [x(i), T + 1.05, -3.7], [x(i + 1), T + 1.05, -3.7], [x(i + 1), T + .1, -11.4], [x(i), T + .1, -11.4], jitter(b, orange, .05)); if (i) { const k = .05, y = .03; addQuad(b, [x(i) - k, T + 1.05 + y, -3.7], [x(i) + k, T + 1.05 + y, -3.7], [x(i) + k, T + .1 + y, -11.4], [x(i) - k, T + .1 + y, -11.4], shade(orange, .7)); } }
  panel(b, edge([x(0), -3.7], [x(n), -3.7]), 0, L, T - .02, T + 1.05, 0, shade(orange, .7)); panel(b, edge([x(n), -11.4], [x(0), -11.4]), 0, L, T - .15, T + .1, 0, shade(orange, .7)); for (const [p, k] of [[x(n), 1], [x(0), -1]]) { const v = [[p, T - .1, -3.7], [p, T - .1, -11.4], [p, T + .1, -11.4], [p, T + 1.05, -3.7]]; addQuad(b, ...(k > 0 ? v : v.reverse()), 0xb7ab96); }
  for (const u of [.9, 4.8]) { bar(b, w, u, u + 2.8, F + .02, F + 2.35, .02, .08, 0x767b7c); for (let j = 1; j < 4; j++) panel(b, w, u + .05, u + 2.75, F + j * .58, F + j * .58 + .04, .09, 0x5a5f61); } win(e, 3, 5.4, F + 1.2, F + 2.2, 2); }
// The yard: pale concrete in bays, a drive up past the annex, a kerb wall on the hill side.
{ const Q = (p, hex) => { const v = p.map(([x, z]) => [x, yard(x, z), z]); addQuad(b, ...v, hex); }, c = () => jitter(b, 0xa49a88, .05), row = [[-12.6, .1, 17.6], [-6.5, .1, 17.4], [-.5, .1, 17], [5.5, .1, 16.6], [10.5, .1, 15.6], [16, -4, 13.2], [21, -4, 9.8], [25.5, -4, 5.2]];
  for (let i = 1; i < row.length; i++) { const [xa, a0, a1] = row[i - 1], [xe, e0, e1] = row[i]; for (let k = 0; k < 2; k++) { const m = (p, q, t) => p + (q - p) * t; Q([[xa, m(a0, a1, (k + 1) / 2)], [xe, m(e0, e1, (k + 1) / 2)], [xe, m(e0, e1, k / 2)], [xa, m(a0, a1, k / 2)]], c()); }
    const f = edge([xa, a1], [xe, e1]), y0 = yard(xa, a1), y1 = yard(xe, e1); for (const [d, k] of [[0, -1], [.3, 1]]) { const v = [f(0, y0 - 1.2, d), f(f.l, y1 - 1.2, d), f(f.l, y1 + .45, d), f(0, y0 + .45, d)]; addQuad(b, ...(k > 0 ? v : v.reverse()), deep); } addQuad(b, f(0, y0 + .45, .3), f(f.l, y1 + .45, .3), f(f.l, y1 + .45, 0), f(0, y0 + .45, 0), granite); }
  for (let i = 0; i < 3; i++) Q([[-26 + i * 4.5, 21], [-21.5 + i * 4.5, 21 - (i > 1 ? 3 : 0)], [-21.5 + i * 4.5, 17.2], [-26 + i * 4.5, 17.2]], c()); { const x = 25.5, v = [[x, yard(x, 5.2) - 1.5, 5.2], [x, yard(x, -4) - 1.5, -4], [x, yard(x, -4), -4], [x, yard(x, 5.2), 5.2]]; addQuad(b, ...v, deep); }
  for (let i = 0; i < 6; i++) { const x = -8.5 + i * 2.6; addQuad(b, [x, yard(x, 16.4) + .02, 16.4], [x + .11, yard(x, 16.4) + .02, 16.4], [x + .11, yard(x, 11.8) + .02, 11.8], [x, yard(x, 11.8) + .02, 11.8], 0xc9c7bd); } }
// Park boulder with the name where the drive meets the yard.
{ const x = -10.6, z = 14.6, y = yard(x, z), f = (u, v, d) => [x + u, v, z + d]; addPolyFrustum(b, { cx: x, cz: z, y0: y - .5, y1: y + 1, r0: 1.15, r1: 1.05, sides: 7, hex: 0x99917f, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y + 1, y1: y + 1.9, r0: 1.05, r1: .5, sides: 7, hex: 0xa49c8b }); }
await finishModel(b, id, { fine: .8 });
