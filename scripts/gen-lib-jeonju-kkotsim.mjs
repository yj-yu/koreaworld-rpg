// Jeonju Municipal Library Kkotsim (opened December 2019): one basement and four floors.
// Seen on the listing photograph: a pierced brick box at the north-east corner over two storeys of blue
// glass, white upright metal panels beyond it with a tall glazed hall over a dark entrance porch. Seen on
// the satellite picture: solar roof on the long arm, roof garden on the bent wing, staggered windows on
// the wing's court side. South, west and basement walls, storey heights and small parts are estimates.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(306, [.62, .5, .32]), id = 'lib-jeonju-kkotsim';
const G = 6.5, F = G + .9, H = 17, TOP = F + H, RF = TOP - 1.1, Y = t => F + H * t; // pivot ground is y = 6.5
const brick = 0x8d8272, white = 0xb4b2ad, seam = 0x7e7e7b, dark = 0x2f383c, conc = 0x8f8d87, glass = 0x345c76, litHex = 0x857f69;
const O1 = [35.2, -12.6], O2 = [-7.8, -12.4], O3 = [-24.3, 11.6], I3 = [-12.5, 20.3], I2 = [.8, 1.1], I1 = [35.2, .9], RING = [O1, O2, O3, I3, I2, I1];
const wall = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / l, z = (q[1] - p[1]) / l, f = (u, y, d = 0) => [p[0] + x * u - z * d, y, p[1] + z * u + x * d]; f.L = l; return f; };
// Wall face cut round its openings [u0, u1, y0, y1], in upright panels of about w metres with a thin joint.
function skin(f, u0, u1, y0, y1, hex, holes = [], { w = 0, d = 0, tone = .04, seam = 0, k = 0 } = {}) {
  const xs = [u0, u1, ...holes.flatMap(o => [o[0], o[1]])]; if (w) { const n = Math.round((u1 - u0) / w); for (let i = 1; i < n; i++) { const u = u0 + (u1 - u0) * i / n; if (!xs.some(x => Math.abs(x - u) < w * .3)) xs.push(u); } }
  const X = [...new Set(xs)].filter(x => x >= u0 && x <= u1).sort((p, q) => p - q);
  for (let i = 0; i + 1 < X.length; i++) { const m = (X[i] + X[i + 1]) / 2, c = jitter(b, hex, tone); let y = y0; const put = (lo, hi) => { if (hi - lo < .01) return; panel(b, f, X[i], X[i + 1], lo, hi, d, c, k); if (seam && i) panel(b, f, X[i] - .02, X[i] + .02, lo, hi, d + .012, seam); };
    for (const o of holes.filter(o => m > o[0] && m < o[1]).sort((p, q) => p[2] - q[2])) { put(y, Math.max(y, o[2])); y = Math.max(y, o[3]); } put(y, y1); }
}
// Set-back glazing with reveals and bars.
function win(f, [u0, u1, y0, y1], { cols = 1, rows = 1, lit = .3, deep = .22, tone = 0x8a8c8a, frame = 0x343b3e, d = 0 } = {}) {
  const i = d - deep, w = (u1 - u0) / cols, h = (y1 - y0) / rows;
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const on = b.rng() < lit; panel(b, f, u0 + c * w, u0 + (c + 1) * w, y0 + r * h, y0 + (r + 1) * h, i, on ? shade(litHex, .85 + b.rng() * .3) : jitter(b, glass, .13), on ? GLOW : 0); }
  addQuad(b, f(u0, y0, i), f(u0, y0, d), f(u0, y1, d), f(u0, y1, i), tone); addQuad(b, f(u1, y0, d), f(u1, y0, i), f(u1, y1, i), f(u1, y1, d), tone); addQuad(b, f(u0, y1, d), f(u1, y1, d), f(u1, y1, i), f(u0, y1, i), shade(tone, .7)); addQuad(b, f(u0, y0, i), f(u1, y0, i), f(u1, y0, d), f(u0, y0, d), tone);
  for (let c = 1; c < cols; c++) panel(b, f, u0 + c * w - .03, u0 + c * w + .03, y0, y1, i + .03, frame); for (let r = 1; r < rows; r++) panel(b, f, u0, u1, y0 + r * h - .03, y0 + r * h + .03, i + .034, frame);
}
const area = pl => pl.reduce((s, p, i) => { const q = pl[(i + 1) % pl.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
const flat = (pl, y, hex, up = true, holes = []) => { const all = [pl, ...holes].flat(); for (const t of ShapeUtils.triangulateShape(pl.map(p => new Vector2(...p)), holes.map(h => h.map(p => new Vector2(...p))))) { const q = t.map(i => [all[i][0], y, all[i][1]]), n = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]); addTri(b, ...((n > 0) === up ? q : q.reverse()), hex); } };
// Parapet: coping and inner face along a wall frame, the outer face belongs to the wall.
const coping = (f, roof, top, hex, inner, { u0 = 0, u1 = f.L, t = .3, over = .06 } = {}) => { bar(b, f, u0 - over, u1 + over, top, top + .1, -t, over, hex); addQuad(b, f(u1, roof, -t + .02), f(u0, roof, -t + .02), f(u0, top, -t + .02), f(u1, top, -t + .02), inner); };

const N = wall(O1, O2), E = wall(I1, O1), W = wall(O2, O3), S2 = wall(O3, I3), S3 = wall(I3, I2), S1 = wall(I2, I1), BW = 15;
// Brick courses as long flush strips of slightly different tone, cut round the openings.
const bricks = (f, u0, u1, y0, y1, holes) => { const n = Math.round((y1 - y0) / .44); for (let i = 0; i < n; i++) { const a = y0 + (y1 - y0) * i / n, c = y0 + (y1 - y0) * (i + 1) / n; skin(f, u0, u1, a, c, brick, holes.filter(o => o[2] < c - .02 && o[3] > a + .02), { w: 7, tone: .06 }); } };
// Pierced brickwork: dark gaps in every other header, staggered by course.
const pierced = (f, u0, u1, y0, y1, skip = []) => { bar(b, f, u0, u1, y0, y1, 0, .05, brick); const nx = Math.round((u1 - u0) / .62), ny = Math.round((y1 - y0) / .5), p = (u1 - u0) / nx, q = (y1 - y0) / ny; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = u0 + (i + .5) * p, y = y0 + (j + .5) * q; if (skip.some(o => u > o[0] - .2 && u < o[1] + .2 && y > o[2] - .2 && y < o[3] + .2)) continue; panel(b, f, u - .16, u + .16, y - .1, y + .1, .062, 0x3b3631); } };

// North front, brick part: corner glass, ribbon window, three tall slots and the glazed joint.
{ const f = N, slots = [[8.5, 9.3], [10.6, 11.4], [12.2, 13]].map(([a, c]) => [a, c, Y(.46), Y(.8)]), joint = [14.2, BW, Y(.03), Y(.94)], rib = [0, 4.8, Y(.465), Y(.535)], big = [0, 14.2, Y(.03), Y(.435)];
  bricks(f, 0, BW, 0, F + .5, []); bricks(f, 0, BW, F + .5, TOP, [big, rib, joint, ...slots]);
  win(f, big, { cols: 10, rows: 4, lit: .12, deep: .12 }); win(f, rib, { cols: 5, lit: 0, deep: .1 }); win(f, joint, { rows: 6, lit: .2 }); slots.forEach(o => win(f, o, { rows: 3, lit: .2, tone: brick }));
  pierced(f, 0, 7.8, Y(.54), Y(.82)); pierced(f, 4.85, 7.8, Y(.44), Y(.54)); pierced(f, 0, 4.8, Y(.44), Y(.46));
  signText(b, f, '전주시립도서관', 7.5, Y(.86), 1.15, { d: .12, hex: 0x5a3a2c, w: .15, gap: .24 }); for (const [x, y] of [[0, .3], [.2, 0], [0, -.3], [-.2, 0]]) panel(b, f, 12.95 + x - .17, 12.95 + x + .17, Y(.892) + y - .2, Y(.892) + y + .2, .12, 0xa52a2e); }
// East end: the glass and the pierced brick turn the corner. A frame running from the corner southwards.
{ const f = E, L = f.L, r = (a, c, lo, hi) => [L - c, L - a, lo, hi], big = r(0, 3.9, Y(.03), Y(.435)), rib = r(0, 2.1, Y(.465), Y(.535)), small = r(1.4, 2.05, Y(.695), Y(.77)), slot = r(12.2, 12.9, Y(.2), Y(.8));
  bricks(f, 0, L, 0, F + .5, []); bricks(f, 0, L, F + .5, TOP, [big, rib, small, slot]); win(f, big, { cols: 3, rows: 4, lit: .1, deep: .12 }); win(f, rib, { cols: 2, lit: 0, deep: .1 }); win(f, [small[0], small[1], small[2], small[3]], { lit: 0 }); win(f, slot, { rows: 4 });
  pierced(f, L - 5.4, L, Y(.54), Y(.82), [small]); pierced(f, L - 5.4, L - 2.15, Y(.44), Y(.54)); pierced(f, L - 5.4, L - 3.95, F + .3, Y(.44)); pierced(f, L - 11.4, L - 8.6, F + .3, Y(.78)); }
// White part of the north front: tall slot, glazed hall, dark porch, narrow slots.
{ const f = N, L = f.L, hall = [25, 34.1, Y(.03), Y(.85)], hs = [hall, [20.7, 21.7, Y(.08), Y(.85)], [37, 37.7, Y(.33), Y(.8)], [40.2, 40.9, Y(.33), Y(.8)]];
  skin(f, BW, L, 0, TOP, white, hs, { w: 1.15, tone: .03, seam }); win(f, hall, { cols: 5, rows: 9, lit: .2 }); hs.slice(1).forEach(o => win(f, o, { rows: 4 }));
  for (const [c, r] of [[1, 4], [3, 5], [2, 7], [4, 3]]) { const u = 25 + c * 1.82, y = hall[2] + r * (hall[3] - hall[2]) / 9; addQuad(b, f(u + .1, y, .45), f(u + 1.7, y, .45), f(u + 1.7, y + 1.4, 0), f(u + .1, y + 1.4, 0), 0x3f7ba6); }
  const P = [24.4, 37.6]; bar(b, f, P[0], P[1], F + 3.6, F + 4.5, 0, 2.6, dark); addQuad(b, f(P[0], F + 3.6, 2.6), f(P[0], F + 3.6, 0), f(P[1], F + 3.6, 0), f(P[1], F + 3.6, 2.6), 0x6a6f70); for (const u of [P[0], P[1] - 3]) bar(b, f, u, u + (u > 30 ? .5 : 1.7), F, F + 3.6, 0, 2.6, dark); addStrut(b, f(P[1] - .2, F, 2.4), f(P[1] - 2.2, F + 3.6, 2.4), .16, dark);
  for (let i = 0; i < 4; i++) panel(b, f, 27.4 + i * 1.5, 28.8 + i * 1.5, F + .06, F + 2.7, .06, i % 3 ? 0xa9a07e : glass, i % 3 ? GLOW : 0); bar(b, f, 27.3, 33.4, F + 2.7, F + 2.85, 0, .1, dark); signText(b, f, '꽃심', 31, F + 3.75, .6, { d: 2.64, hex: 0xd2ccba, gap: .2 }); for (const u of [28, 31, 34.5]) panel(b, (p, y, d) => f(p, F + 3.59, y), u - .5, u + .5, 1.4, 1.2, 0, 0xffe9c6, GLOW);
  bar(b, f, 0, L, 0, F - .04, 0, 3.4, conc); for (let i = 0; i < 27; i++) panel(b, (p, y, d) => f(p, F - .02, -y), i * L / 27 + .02, (i + 1) * L / 27 - .02, -3.35, -.02, 0, jitter(b, 0x86847e, .08)); }
// Court side of the wing: white wall with staggered upright windows on four floors, seen from above.
const T1 = Y(.03), st = 4.1, stag = (f, n, lo, hi, off) => { const L = f.L, w = L / n, out = []; for (let r = lo; r < hi; r++) for (let i = 0; i < n; i++) if ((i * 2 + r + off) % 3) out.push([(i + .5) * w - .5 + (r % 2 ? .35 : -.35), (i + .5) * w + .5 + (r % 2 ? .35 : -.35), T1 + r * st + .5, T1 + r * st + 3.6]); return out; };
for (const [f, n, off] of [[S3, 9, 0], [W, 10, 1], [S1, 12, 2], [S2, 5, 1]]) { const L = f.L, low = f === S1 ? [[12, 15.6], [17, 20.6], [22, 25.6], [27, 30.6]].map(([a, c]) => [a, c, F - 3.9, F - 1.1]) : f === S3 ? [[2, 21.4, F + .1, F + 3.4]] : [], hs = [...low, ...stag(f, n, f === S3 ? 1 : 0, 4, off)];
  skin(f, 0, L, 0, TOP, white, hs, { w: 1.6, tone: .03 }); hs.forEach(o => win(f, o, { cols: o[1] - o[0] > 5 ? 12 : o[1] - o[0] > 2 ? 3 : 1, rows: o[1] - o[0] > 5 ? 1 : 2, lit: .2 })); }
// Rear lobby in the elbow with a pale flat roof.
addBox(b, 1, 6.6, 0, G + 2.4, 1, 4.6, conc); addBox(b, .9, 7.2, G + 2.4, G + 2.75, .9, 5.2, 0xb9b5a8); { const f = wall([1, 4.6], [6.6, 4.6]); win(f, [.5, 5.1, G - .7, G + 2.1], { cols: 4, lit: .7, deep: -.03 }); }
// Roofs: solar field and grey roofing on the arm, roof garden with a curved path on the wing.
flat(RING, RF, 0x77766f); for (const f of [N, E, W, S2, S3, S1]) coping(f, RF, TOP, 0xaeaca5, 0x8d8b85);
addBox(b, -1.4, 34.6, RF, RF + .5, -12, -.0, 0x666f76); addBox(b, -1.5, -1.1, RF, RF + 1, -12.2, .6, 0xaeaca5); addBox(b, -1.1, 34.6, RF + .5, RF + .56, -12, -9.4, 0x7f8a94);
for (let i = 0; i < 17; i++) for (let j = 0; j < 4; j++) addQuad(b, [i * 2 + .06, RF + .62, -1.5 - j * 1.85], [i * 2 + 1.96, RF + .62, -1.5 - j * 1.85], [i * 2 + 1.96, RF + .82, -3.28 - j * 1.85], [i * 2 + .06, RF + .82, -3.28 - j * 1.85], jitter(b, 0x25303f, .1)); addQuad(b, [0, RF + .52, -1.2], [34.3, RF + .52, -1.2], [34.3, RF + .52, -9.2], [0, RF + .52, -9.2], 0x8d9396);
addBox(b, -14.6, -9, RF, RF + 2.9, -3.2, 1.2, 0xb0aea7); addBox(b, -14.75, -8.85, RF + 2.9, RF + 3.05, -3.35, 1.35, 0x85847e); for (const [x, z] of [[-5.8, -10], [-5.8, -7.2], [-3.2, -9]]) { addBox(b, x - 1, x + 1, RF, RF + 1.3, z - .9, z + .9, 0x878c8b); addPolyFrustum(b, { cx: x, cz: z, y0: RF + 1.3, y1: RF + 1.45, r0: .7, r1: .7, sides: 9, hex: 0x4e5557 }); }
{ const c = [-20.5, 9.8], arc = (r0, r1, a0, a1, y, hex) => { const n = 9; for (let i = 0; i < n; i++) { const P = (r, k) => { const a = a0 + (a1 - a0) * k / n; return [c[0] + Math.cos(a) * r, y, c[1] + Math.sin(a) * r]; }; addQuad(b, P(r1, i), P(r0, i), P(r0, i + 1), P(r1, i + 1), jitter(b, hex, .05)); } }; const A = -1.0, B = .9;
  flat([[-22.8, 10.8], [-12.9, 18.1], [-5, 6.6], [-14.4, -.6]].reverse(), RF + .03, 0x5d5647); for (const [r0, r1, h] of [[1.2, 2.4, 0x9b907d], [3.8, 5.2, 0xa69b86], [6.9, 8.1, 0x9b907d]]) arc(r0, r1, A, B, RF + .06, h); for (const [x, z] of [[-8.3, 3.6], [-6.8, 5.2]]) addBox(b, x - 1.4, x + 1.4, RF, RF + .5, z - .5, z + .5, 0x35477a); let s = 3; for (let i = 0; i < 9; i++) { const a = A + .15 + i * .2, r = i % 2 ? 3.1 : 6; addBlob(b, { x: c[0] + Math.cos(a) * r, y: RF + .35, z: c[1] + Math.sin(a) * r, rx: .55, ry: .45, rz: .5, midHex: i % 3 ? 0x525138 : 0x6d5f43, jit: .3, seed: s += 3 }); } }
for (let i = 0; i < 9; i++) { const [x, , z] = N(17 + i * 2.6 + (i > 3 ? 11 : 0), 0, 2.7 + i % 2 * .4); if (i < 7 && 17 + i * 2.6 + (i > 3 ? 11 : 0) < 42.6) addBlob(b, { x, y: F + .15, z, rx: .7, ry: .45, rz: .55, midHex: 0x77726a, jit: .35, seed: i + 40 }); }
await finishModel(b, id, { fine: 1, quantum: .002 });
