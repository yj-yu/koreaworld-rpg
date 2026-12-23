// Office building in the middle block of Jeju Science Park, Ara-dong, Jeju City. The operator lists rental
// floors from the basement to the fourth floor in buildings of this park. The satellite picture gives the
// parts: a stepped main block whose west third carries a dry planted roof with paths and whose rest has dark
// flat roofs, white framed stairheads, an oval roof light, and a low white roofed hall on the west joined by
// a narrow link. Elevations, storey heights, lobby and lettering are estimates. The model front (+z) looks
// north to the lane, so model x runs west. Pivot ground is y = 6 and falls 5 m to the north-east.
import { ShapeUtils, Vector2 } from 'three';
import { GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(213, [.6, .56, .42]), id = 'tech-jeju-science-park', G = 6, F = G + .35, S = 4, B = F - 4.2, R = F + 4 * S, T = R + 1;
const pale = 0xb3aea6, white = 0xcbcdcc, stone = 0x77716b, lava = 0x514f4d, roofDark = 0x5d5656, steel = 0x838b90, dark = 0x2e363a, glass = 0x43606e, litHex = 0x8f886c, seam = 0x837f79;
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
const M = [[14.3, -21.4], [-17.5, -21.4], [-17.5, -3], [-28.6, -3], [-28.6, 24.5], [14.3, 24.5]], W = M.map((p, i) => wall(p, M[(i + 1) % 6])), L = W.map(f => f.L);
// Long ribbons on the lower floors, a dark glazed band under the parapet, basalt base where the slope opens.
function face(f, parts, { base = [], from = 0 } = {}) { const hs = [...base]; for (const [u0, u1, kind] of parts) for (let k = from; k < 4; k++) { const y = F + k * S; if (k === 3) hs.push([u0, u1, y + .5, R - .15]); else if (kind === 'ribbon') hs.push([u0, u1, y + 1, y + 3.05]); else hs.push(...row(u0, u1, Math.round((u1 - u0) / 2.7), 1.5, y + .7, y + 3.2)); }
  panel(b, f, 0, f.L, 0, B, .05, shade(lava, .85)); for (let i = 0; i < 1; i++) skin(f, 0, f.L, B, F, lava, base, { w: 4.5, tone: .12 });
  skin(f, 0, f.L, F, T, pale, hs.filter(o => o[2] >= F), { w: 4.2, tone: .025, seam }); hs.forEach(o => win(f, o, { cols: Math.max(1, Math.round((o[1] - o[0]) / 1.9)), rows: o[3] - o[2] > 2.8 ? 2 : 1, lit: .2, deep: o[2] > R - S && o[3] > R - .3 ? .5 : .25, tone: 0x96938c }));
  bar(b, f, 0, f.L, F - .12, F + .14, 0, .14, 0xc4c1b9); for (let k = 1; k < 4; k++) bar(b, f, 0, f.L, F + k * S - .1, F + k * S + .1, 0, k === 3 ? .35 : .1, 0xc4c1b9); }
face(W[0], [[.8, 13.6, 'wins'], [15, 31, 'ribbon']], { from: 1 });
face(W[1], [[.8, 17.6, 'ribbon']], { from: 1, base: [] }); face(W[2], [[.7, 10.4, 'ribbon']], { from: 0 });
face(W[3], [[.8, 26.7, 'ribbon']], { base: row(1, 26.5, 7, 2.6, B + .7, F - .8) });
face(W[4], [[1, 23.4, 'ribbon'], [26.4, 42.2, 'wins']], { base: [...row(1, 23, 5, 3.4, B + .7, F - .8), [26, 29.4, B + .7, F - .8]] });
face(W[5], [[1, 45, 'wins']], { from: 1 });
// Upright dark joint of the stair between the two parts of the lane front.
{ const f = W[4]; for (const u of [24.1, 25.2]) bar(b, f, u, u + .35, F, T + .25, 0, .7, white); panel(b, f, 24.45, 25.2, F, T, .06, 0x3c5560); bar(b, f, 24.1, 25.55, T, T + .3, -.3, .7, white); signText(b, f, '제주첨단과학기술단지', 11.8, R + .1, .78, { d: .12, hex: 0x35505c, gap: .24, w: .13 }); }
for (const f of W) coping(f, R, T, 0xc9c6be, 0x9b978f, { t: .4 });
// Roofs: planted third with paths, dark membrane on the rest with upstand between them.
flat([[-4, -21.4], [-17.5, -21.4], [-17.5, -3], [-28.6, -3], [-28.6, 24.5], [-4, 24.5]], R, roofDark); flat([[14.3, -21.4], [-4, -21.4], [-4, 24.5], [14.3, 24.5]], R + .1, 0x8f8672); addBox(b, -4.2, -3.6, R, R + .55, -21, 24.1, 0xb5aea2); addBox(b, -28.2, -4.2, R, R + .22, -3.2, -2.8, 0xa59f96);
{ let s = 3; const hue = [0x958b76, 0x857d67, 0x9a917d, 0x7f7762, 0x6b6e50]; for (let i = 0; i < 5; i++) for (let j = 0; j < 13; j++) { if (b.rng() < .2) continue; const x = -1.2 + i * 3.1, z = -20.6 + j * 3.4; if (i === 0 || j === 6) continue; addQuad(b, [x + .1 * (j % 3), R + .14, z + 1.6 + b.rng() * 1.7], [x + 1.7 + b.rng() * 1.3, R + .14, z + 1.8 + b.rng() * 1.5], [x + 1.8 + b.rng() * 1.2, R + .14, z + .2], [x, R + .14, z], jitter(b, hue[(i * 2 + j) % 4], .1)); if ((i + j) % 3 === 0) addBlob(b, { x: x + 1.2, y: R + .35, z: z + 1.4, rx: .8, ry: .45, rz: .75, midHex: hue[4 - (j % 2) * 1], jit: .35, seed: s += 3 }); }
  for (const z of [-12, 4, 15]) { addBox(b, -2.6, -1.8, R + .5, R + .6, z - 1.3, z + 1.3, 0x4c423c, 0, { bottom: true }); addBox(b, -2.4, -2, R, R + .5, z - 1.1, z - .8, dark); addBox(b, -2.4, -2, R, R + .5, z + .8, z + 1.1, dark); } }
// White framed stairheads, oval light, plant and panels.
const head = (x0, x1, z0, z1, h) => { addBox(b, x0, x1, R, R + h, z0, z1, 0xbab8b2); for (const [a, c, d, e] of [[x0 - .15, x1 + .15, z0 - .15, z0 + .3], [x0 - .15, x1 + .15, z1 - .3, z1 + .15], [x0 - .15, x0 + .3, z0, z1], [x1 - .3, x1 + .15, z0, z1]]) addBox(b, a, c, R + h, R + h + .45, d, e, white); };
head(-7.6, -3.9, 19.2, 24.2, 2.9); head(-28.1, -18.4, -2.7, 1.6, 2.9); panel(b, wall([-24, 1.62], [-22.8, 1.62]), 0, 1.2, R + .05, R + 2.1, .03, dark);
{ const c = [-9.4, -3], n = 20, P = (r, k, y) => { const a = k / n * 6.2832; return [c[0] + Math.cos(a) * 4.6 * r, y, c[1] + Math.sin(a) * 2.2 * r]; }; for (let i = 0; i < n; i++) { addQuad(b, P(1, i + 1, R), P(1, i, R), P(1, i, R + .7), P(1, i + 1, R + .7), 0xb5b3ad); addQuad(b, P(1, i + 1, R + .7), P(1, i, R + .7), P(.85, i, R + .7), P(.85, i + 1, R + .7), white); addTri(b, P(.86, i + 1, R + .68), P(.86, i, R + .68), [c[0], R + 1.1, c[1]], jitter(b, 0x5b7682, .1)); } }
for (const x of [-14.5, -11.5]) for (const z of [-15, -11.8]) { addBox(b, x - 1, x + 1, R, R + 1.5, z - .8, z + .8, 0x8f9493); addPolyFrustum(b, { cx: x, cz: z, y0: R + 1.5, y1: R + 1.66, r0: .65, r1: .65, sides: 9, hex: 0x4c5355 }); } for (let i = 0; i < 4; i++) addQuad(b, [1 + i * 2.4, R + .5, -17.2], [3.3 + i * 2.4, R + .5, -17.2], [3.3 + i * 2.4, R + 1.3, -19.6], [1 + i * 2.4, R + 1.3, -19.6], 0x2c394a), addBox(b, 1.1 + i * 2.4, 3.2 + i * 2.4, R, R + .5, -19.4, -17.4, 0x8f9493);

// Low white roofed hall on the west, two storeys, and the glazed link that holds the lobby.
{ const Q = [[31.2, -.8], [20.5, -.8], [20.5, 24.5], [31.2, 24.5]], g = Q.map((p, i) => wall(p, Q[(i + 1) % 4])), H = F + 7.4; g.forEach((f, i) => { const hs = i === 0 ? row(1, 9.7, 3, 1.8, F + 3.9, F + 6) : i === 1 ? [[1, 24.4, F + 5.2, F + 6.7]] : i === 2 ? [[1.2, 9.5, F + .6, F + 6.4]] : [...row(1, 24.4, 6, 2.6, F + 4.2, F + 6.2), ...row(9, 24.4, 4, 2.6, F + .9, F + 2.9)]; panel(b, f, 0, f.L, 0, F, .04, lava); skin(f, 0, f.L, F, H, i === 2 ? 0xc2c0b9 : pale, hs, { w: 4.2, tone: .025, seam }); hs.forEach(o => win(f, o, { cols: Math.max(1, Math.round((o[1] - o[0]) / 1.4)), rows: o[3] - o[2] > 4 ? 4 : 1, lit: .25 })); bar(b, f, -.4, f.L + .4, H, H + .5, 0, .4, white); });
  const o = .4; flat([[31.2 + o, -.8 - o], [20.5 - o, -.8 - o], [20.5 - o, 24.5 + o], [31.2 + o, 24.5 + o]], H + .5, 0xd0d2d1); flat([[31.2 + o, -.8 - o], [20.5 - o, -.8 - o], [20.5 - o, 24.5 + o], [31.2 + o, 24.5 + o]], H, 0x9c9c98, false); for (let i = 1; i < 9; i++) addBox(b, 20.4, 31.3, H + .5, H + .56, -.8 + i * 2.8, -.72 + i * 2.8, 0xb9bcbb);
  for (let i = 0; i < 4; i++) addBox(b, 22 + i * 2.1, 23.4 + i * 2.1, 0, F + 1.4, -4.2, -1.6, i % 2 ? 0x8b8f8c : 0x7f8481);
  const f = wall([14.3, 19.6], [20.5, 19.6]), LH = F + 4.6; panel(b, f, 0, 6.2, 0, F, .02, lava); win(f, [0, 6.2, F + .02, LH], { cols: 5, rows: 3, lit: .5, deep: .05 }); addBox(b, 14.3, 20.5, LH, LH + .7, -2, 21.4, 0xa9a196, 0, { bottom: true }); bar(b, f, -.3, 6.5, LH - .1, LH + .8, 1.7, 5.2, white); for (const u of [.2, 6]) addBox(b, 14.3 + u - .14, 14.3 + u + .14, 0, LH, 24.1, 24.4, white); bar(b, f, 1.2, 5, F, F + 2.7, -.02, .3, dark); for (let i = 0; i < 4; i++) panel(b, f, 1.3 + i * .92, 2.14 + i * .92, F + .08, F + 2.55, .31, i % 3 ? litHex : glass, i % 3 ? GLOW : 0);
  signText(b, f, '첨단과학기술단지', 3.1, LH + .02, .6, { d: 5.23, hex: 0x35505c, gap: .12 }); const k = wall([20.5, -2], [14.3, -2]); panel(b, k, 0, 6.2, 0, LH, 0, pale); for (let i = 0; i < 6; i++) addBox(b, 15 + i % 2 * 2.8, 16.9 + i % 2 * 2.8, LH + .7, LH + 1.3, 1 + i * 2.6, 2.6 + i * 2.6, i % 2 ? 0x8d7a70 : 0x6f7474); }
// Lane side: lobby landing, steps, ramp, lamps, name stone and low planting.
addBox(b, 13.6, 21.2, 0, F - .02, 19.6, 27.6, 0x99938a); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) addQuad(b, [13.7 + i * 1.24, F, 21.5 + j * 1.5], [14.9 + i * 1.24, F, 21.5 + j * 1.5], [14.9 + i * 1.24, F, 20.04 + j * 1.5], [13.7 + i * 1.24, F, 20.04 + j * 1.5], jitter(b, 0xa09a90, .07)); for (let k = 0; k < 6; k++) addBox(b, 14.2, 20.6, 0, F - .17 - k * .16, 27.6 + k * .34, 27.94 + k * .34, k % 2 ? 0xa39d93 : 0x928c82);
for (const x of [14.2, 20.6]) handrail(b, [[x, F, 27.6], [x, F - .98, 29.6]], { h: .9, rails: 2, step: 1.9 }); addBox(b, 22.4, 28.4, 0, F + 1.15, 27.4, 28.1, 0x6b6762); { const f = wall([22.4, 28.1], [28.4, 28.1]); signText(b, f, '제주첨단과학기술단지', 3, F + .35, .44, { d: .02, hex: 0xd6d3c8, gap: .12 }); }
{ let s = 9; for (let i = 0; i < 14; i++) { const x = i < 9 ? 11.6 - i * 1.7 : 22.6 + (i - 9) * 1.4; addBlob(b, { x, y: G + (x > 12 ? .5 : -1.1 - (11.6 - x) * .11), z: 25.9 + i % 2 * .4, rx: .95, ry: .75, rz: .75, midHex: i % 3 ? 0x414f36 : 0x575c3e, jit: .3, seed: s += 3 }); } }
await finishModel(b, id, { fine: 1, quantum: .002 });
