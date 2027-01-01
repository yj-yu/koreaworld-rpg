// Yongdam Dam Water Culture Centre, 747 Anyong-ro, Jinan. A press report gives two floors: gardens, atelier
// and film room below, book cafe, lounge and lookout deck above. The satellite picture gives the mapped bar
// with a cream flat roof, a dark green sunken deck cut into its lake side, a round outside stair, a white and
// a brown roof light, a green glass road front, a lobby with ramps and a black covered walk to the next
// house. Storey heights, wall stone, windows and lettering are estimates. Pivot ground is y = 3.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(2001, [.62, .52, .34]), id = 'dam-yongdam', G = 3, F = G + 1.6, F2 = F + 4.1, R = F2 + 3.7, T = R + .5;
const stone = 0xa1968a, base = 0x7a7368, white = 0xc2bfb6, cream = 0xb3a184, steel = 0x828a8b, dark = 0x2d3335, glass = 0x4b655f, litHex = 0x84826a, green = 0x35483a;
const X0 = -17.8, X1 = 17.9, Z0 = -7.7, Z1 = 7.8, C0 = -8.6, C1 = 9, CZ = -.6;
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

const row = (u0, u1, n, w, y0, y1) => Array.from({ length: n }, (_, i) => { const m = u0 + (u1 - u0) * (i + .5) / n; return [m - w / 2, m + w / 2, y0, y1]; });
// Stone in flush courses of slightly different tone.
const courses = (f, u0, u1, y0, y1, holes = []) => { const n = Math.max(1, Math.round((y1 - y0) / .62)); for (let i = 0; i < n; i++) { const a = y0 + (y1 - y0) * i / n, c = y0 + (y1 - y0) * (i + 1) / n; skin(f, u0, u1, a, c, stone, holes.filter(o => o[2] < c - .02 && o[3] > a + .02), { w: 2.4, tone: .06 }); } };
const [N, W, S, E] = [[[X1, Z0], [X0, Z0]], [[X0, Z0], [X0, Z1]], [[X0, Z1], [X1, Z1]], [[X1, Z1], [X1, Z0]]].map(p => wall(...p));
// Road front: green glass over the full upper floor and most of the lower, stone piers at the ends.
{ const f = S, L = f.L, up = [1.2, L - 1.2, F2 + .15, R - .35], lo = [[1.2, 12.4, F + .25, F2 - .5], [21.2, L - 1.2, F + .25, F2 - .5]]; courses(f, 0, L, F, T, [up, ...lo]); win(f, up, { cols: 25, rows: 2, lit: .16, deep: .25, tone: white, frame: 0xa9aca6 }); lo.forEach(o => win(f, o, { cols: Math.round((o[1] - o[0]) / 1.34), rows: 2, lit: .22, deep: .25, tone: white, frame: 0xa9aca6 }));
  for (const y of [F2 - .3, R - .2]) bar(b, f, -.1, L + .1, y, y + .3, 0, .35, white); for (let i = 0; i <= 5; i++) bar(b, f, 1.2 + i * 6.66 - .09, 1.2 + i * 6.66 + .09, F2 + .15, R - .2, -.2, .22, white); }
for (const [f, hs] of [[N, [...row(1, 8, 2, 2, F2 + .9, F2 + 2.8), ...row(27.6, 34.6, 2, 2, F2 + .9, F2 + 2.8), ...row(1, 34.7, 8, 2.4, F + .9, F + 3)]], [W, [...row(1.4, 7, 2, 1.7, F + .9, F + 3), [2, 9.4, F2 + .1, F2 + 2.9], [11.4, 12.6, F2 + .1, F2 + 2.4]]], [E, [...row(1, 14.5, 3, 2.6, F2 + .7, F2 + 2.9), [1.2, 5.6, F + .9, F + 3], [6.2, 8.2, F + .02, F + 2.7]]]]) {
  courses(f, 0, f.L, F, F2, hs.filter(o => o[2] < F2 - .2)); if (f === N) { courses(f, 0, 8.9, F2, T, hs); courses(f, 26.5, f.L, F2, T, hs); courses(f, 8.9, 26.5, F2, F2 + 1.05); } else courses(f, 0, f.L, F2, T, hs); hs.forEach(o => win(f, o, { cols: Math.max(1, Math.round((o[1] - o[0]) / 1.2)), rows: o[3] - o[2] > 2.5 ? 2 : 1, lit: .25 })); bar(b, f, 0, f.L, F2 - .3, F2, 0, .1, white); }
for (const f of [N, W, S, E]) { for (let k = 0; k < 2; k++) panel(b, f, 0, f.L, F * k / 2, F * (k + 1) / 2, .06, jitter(b, base, .06)); bar(b, f, -.06, f.L + .06, F - .12, F + .04, 0, .1, 0x8f887c); }
// Sunken deck: dark green floor, white upstand and glazed walls on three sides.
flat([[C1, Z0], [C0, Z0], [C0, CZ], [C1, CZ]], F2 + .02, green); addBox(b, C0 + .3, 1, F2, F2 + .42, Z0 + .5, Z0 + 1.7, white); coping(wall([C1, Z0], [C0, Z0]), F2, F2 + 1.05, 0xcfccc3, white);
for (const [p, q, o] of [[[C1, CZ], [C1, Z0], [.6, 6.4]], [[C0, CZ], [C1, CZ], [.5, 17.1]], [[C0, Z0], [C0, CZ], [.7, 6.5]]]) { const g = wall(p, q), h = [o[0], o[1], F2 + .1, F2 + 2.95]; skin(g, 0, g.L, F2, T, 0xaaa294, [h], { w: 2, tone: .03 }); win(g, h, { cols: Math.round((o[1] - o[0]) / 1.4), lit: .35 }); coping(g, R, T, 0xcfccc3, white); }
for (const [x, z] of [[-5, -3], [4.4, -3.2]]) { addPolyFrustum(b, { cx: x, cz: z, y0: F2 + .68, y1: F2 + .74, r0: .6, r1: .6, sides: 12, hex: 0x8a6c4c, capBot: true }); addPolyFrustum(b, { cx: x, cz: z, y0: F2, y1: F2 + .68, r0: .06, r1: .06, sides: 6, hex: dark }); for (const s of BOTH) addBox(b, x + s * 1.05 - .22, x + s * 1.05 + .22, F2 + .4, F2 + .46, z - .22, z + .22, 0x8a6c4c, 0, { bottom: true }), addBox(b, x + s * 1.05 - .18, x + s * 1.05 + .18, F2, F2 + .4, z - .18, z + .18, dark); }
// Cream roof with copings, a white and a brown roof light, plant.
flat([[X1, Z0], [C1, Z0], [C1, CZ], [C0, CZ], [C0, Z0], [X0, Z0], [X0, Z1], [X1, Z1]], R, cream); for (const [f, a, c] of [[N, 0, 8.9], [N, 26.4, 35.7], [W, 0, W.L], [S, 0, S.L], [E, 0, E.L]]) coping(f, R, T, 0xcfccc3, 0x9d9585, { u0: a, u1: c });
for (let i = 0; i < 17; i++) for (let j = 0; j < 4; j++) { const x = X0 + .5 + i * 2.05, z = CZ + .3 + j * 1.95; addQuad(b, [x, R + .02, z + 1.9], [x + 2, R + .02, z + 1.9], [x + 2, R + .02, z], [x, R + .02, z], jitter(b, cream, .035)); }
addBox(b, 10.4, 13.6, R, R + .45, -2.7, .5, 0xd0cec6); addPolyFrustum(b, { cx: 12, cz: -1.1, y0: R + .45, y1: R + 1.35, r0: 2, r1: .35, sides: 8, hex: 0xcdd2d0 }); addBox(b, -2, 1.3, R, R + .4, 1.7, 5.9, white); addBox(b, -1.85, 1.15, R + .4, R + .46, 1.85, 5.75, 0x4b3934); for (let i = 1; i < 4; i++) addBox(b, -1.85, 1.15, R + .46, R + .5, 1.85 + i * .97, 1.92 + i * .97, 0x6b5a52); for (const x of [-14.5, -12.2]) { addBox(b, x - .8, x + .8, R, R + 1, -6, -4.8, 0x9a9d9a); addPolyFrustum(b, { cx: x, cz: -5.4, y0: R + 1, y1: R + 1.1, r0: .5, r1: .5, sides: 9, hex: 0x555c5d }); }
// Round outside stair from the slope up to the deck.
{ const c = [0, -9.75], r = 1.95, y0 = G - 1.3, m = 40, turns = 2.05, P = (t, q, y = 0) => { const a = Math.PI / 2 - turns * 2 * Math.PI * (1 - t); return [c[0] + Math.cos(a) * q, y0 + (F2 - y0) * t + y, c[1] + Math.sin(a) * q]; };
  addPolyFrustum(b, { cx: c[0], cz: c[1], y0: 0, y1: F2 + 1.1, r0: .16, r1: .16, sides: 10, hex: white }); addPolyFrustum(b, { cx: c[0], cz: c[1], y0: 0, y1: y0 + .05, r0: 2.3, r1: 2.3, sides: 16, hex: base });
  for (let i = 0; i < m; i++) { const t = i / m, q = (i + 1) / m, y = P(q, 1)[1], v = [P(t, .15), P(q, .15), P(q, r), P(t, r)].map(p => [p[0], y, p[2]]); addQuad(b, ...v, 0x4c5353); addQuad(b, ...v.map(p => [p[0], y - .06, p[2]]).reverse(), 0x5b6262); const e = [P(t, r, -.12), P(q, r, -.12), P(q, r, .16), P(t, r, .16)]; addQuad(b, ...e, white); addQuad(b, ...e.slice().reverse(), white); addStrut(b, P(t, r, 1.05), P(q, r, 1.05), .035, white); if (i % 2) addStrut(b, P(q, r), P(q, r, 1.05), .02, white); } }
// Lobby: grey flat roof, glass on three sides, white frame, name over the doors; pale ramps on both sides.
{ const L0 = -4.7, L1 = 2.6, Z = 17.6, H = F + 3.7, f = wall([L0, Z], [L1, Z]), e = wall([L1, Z], [L1, Z1]), w = wall([L0, Z1], [L0, Z]); addBox(b, L0 - .35, L1 + .35, H, H + .75, Z1, Z + 1.5, white, 0, { bottom: true }); addQuad(b, [L0, H + .77, Z + 1.2], [L1, H + .77, Z + 1.2], [L1, H + .77, Z1 + .3], [L0, H + .77, Z1 + .3], 0x8f8f89); addBox(b, L0, L1, 0, F, Z1, Z, base);
  for (const g of [e, w]) win(g, [0, g.L, F + .02, H], { cols: 7, rows: 2, lit: .3, deep: 0, frame: 0xa9aca6 }); win(f, [0, f.L, F + .02, H], { cols: 6, rows: 2, lit: .4, deep: 0, frame: 0xa9aca6 }); for (const u of [.15, 7.15]) bar(b, f, u - .2, u + .2, F, H, 0, 1.3, white); bar(b, f, 2, 5.3, F, F + 2.75, 0, .3, dark); for (let i = 0; i < 4; i++) panel(b, f, 2.1 + i * .79, 2.82 + i * .79, F + .08, F + 2.6, .31, i % 3 ? litHex : glass, i % 3 ? GLOW : 0);
  signText(b, f, '용담댐 물문화관', 3.65, H + .1, .56, { d: 1.53, hex: 0x2c5a63, gap: .16 }); for (const u of [2.2, 5.1]) panel(b, (p, y, d) => f(p, H - .02, y), u - .4, u + .4, .9, .7, 0, 0xffe9c6, GLOW);
  addBox(b, L0 - .3, L1 + .3, 0, F - .02, Z, Z + 3, 0x9d978b); for (let k = 0; k < 4; k++) addBox(b, L0 - .3, L1 + .3, 0, F - .14 - k * .15, Z + 3 + k * .34, Z + 3.34 + k * .34, k % 2 ? 0xa59f93 : 0x948d81);
  const ramp = (x0, x1, y0, y1, z0, z1) => { const P = [[x0, y0], [x1, y1]]; addQuad(b, [x0, y0, z1], [x1, y1, z1], [x1, y1, z0], [x0, y0, z0], 0xaba596); for (const [z, s] of [[z1, 1], [z0, -1]]) { const q = [[x0, 0, z], [x1, 0, z], [x1, y1, z], [x0, y0, z]]; addQuad(b, ...(s > 0 ? q : q.reverse()), 0x8e877a); } handrail(b, [[x0, y0, z1 - .1], [x1, y1, z1 - .1]], { h: .95, rails: 2, step: 1.6, hex: steel }); }; ramp(-11.6, L0 - .3, G + .55, F - .02, 15.4, 18.6); ramp(L1 + .3, 9.4, F - .02, G + 1.75, 13.4, 16.6); addBox(b, L0 - .3, L0, 0, F - .02, 15.4, Z, 0x9d978b); }
// Black covered walk from the east door to the neighbouring house.
{ const Y = G + .9, H = Y + 2.7, col = (x, z) => addStrut(b, [x, 0, z], [x, H, z], .07, dark); addBox(b, X1, 28.6, H, H + .16, -.1, 2.2, dark, 0, { bottom: true }); addBox(b, 26.3, 28.6, H, H + .16, 2.2, 12.6, 0x4a3b36, 0, { bottom: true }); addBox(b, X1 + .4, 28.4, H + .16, H + .2, .1, .4, 0xb9bcbb); for (const x of [19.4, 22.4, 25.4, 28.3]) for (const z of [.1, 2]) col(x, z); for (const z of [5.4, 8.8, 12.3]) for (const x of [26.5, 28.4]) col(x, z); addBox(b, X1, 28.6, 0, Y, -.1, 2.2, 0x948d81); addBox(b, 26.3, 28.6, 0, Y, 2.2, 12.6, 0x948d81); addBox(b, X1, X1 + 1.6, Y, Y + (F - Y) / 2, .2, 2, 0x9d978b); }
// Planting under the glass front.
let s = 5; for (let i = 0; i < 18; i++) { const x = i < 9 ? -16.8 + i * 1.25 : 4.4 + (i - 9) * 1.5, y = G + (x > 2 ? 1.5 : .2); addBlob(b, { x, y: y + .3, z: 9.3 + i % 2 * .5, rx: .65, ry: .5, rz: .55, midHex: i % 3 ? 0x465039 : 0x5a5940, jit: .3, seed: s += 3 }); }
await finishModel(b, id, { fine: 1 });
