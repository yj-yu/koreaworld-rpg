// Bitgaram Observatory, Naju, on Baemesan hill in the lake park of the innovation city (2016, 20.7 m high).
// Seen on the listing photograph and the satellite picture: a leaning-out white oval ring on columns, a two
// storey ribbon of glass that ends in a curved sill, a rounded terrace opening beside it, a white roof that
// sinks to an off-centre oval court. Core, ramp, back wall, column places and inner storeys are estimates.
// Hilltop ground is y = 5 at the pivot.
import { ShapeUtils, Vector2 } from 'three';
import { GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(207, [.6, .66, .7]), id = 'tech-naju-bitgaram', G = 5, F = G + .15, TOP = G + 20.7, YB = G + 12.4;
const white = 0xc3c5c6, soffit = 0x55595c, steel = 0x8b959c, dark = 0x2c3438, glass = 0x3a5d7a, litHex = 0xa39a7c, stone = 0x958e82;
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

// Oval plan: long axis rises to the east-north-east. t = 0 faces south, growing to the east.
const M = 88, A = 20.8, B = 16.5, TILT = -.576, C = [.4, -.6], HC = [4.6, -2.9], ca = Math.cos(TILT), sa = Math.sin(TILT);
const el = (a, r, s, c) => { // point of the oval seen from its centre in direction a
  const x = Math.sin(a), z = Math.cos(a), u = x * ca + z * sa, v = -x * sa + z * ca, k = s / Math.hypot(u / r[0], v / r[1]); return [c[0] + x * k, c[1] + z * k]; };
const O = (a, s) => el(a, [A, B], s, C), H = (a, s = 1) => el(a, [6.6, 5.3], s, HC), ang = i => i / M * 2 * Math.PI;
const S = v => .915 + .085 * (1 - (1 - Math.min(1, v * 1.25)) ** 2.4) + .012 * v, HT = TOP - YB, pt = (a, v, k = 1) => { const [x, z] = O(a, S(v) * k); return [x, YB + HT * v, z]; };
const D = Math.PI / 180, sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, near = (a, c) => { let d = (a - c) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
// Glass ribbon from the north-west round to the south, terrace opening on the south-east.
const ribbon = a => { const d = near(a, -45 * D) / D; if (d < -72 || d > 74) return null; const e = sm((d - 34) / 40), w = sm((d + 72) / 10); return [.22 + .6 * e ** 1.6 + .3 * (1 - w), .86 - .015 * e]; };
const terrace = a => { const d = near(a, 72 * D) / D; if (Math.abs(d) > 40) return null; const q = Math.sqrt(1 - (d / 40) ** 4); return [.6 - .17 * q, .6 + .2 * q]; };
for (let i = 0; i < M; i++) { const a = ang(i), c = ang(i + 1), m = (a + c) / 2, hole = ribbon(m) ? ribbon : terrace(m) ? terrace : null, rows = [0, .05, .12, .24, .42, .68, 1];
  const strip = (lo0, hi0, lo1, hi1, k, hex, bucket = 0) => addQuad(b, pt(a, lo0, k), pt(c, lo1, k), pt(c, hi1, k), pt(a, hi0, k), hex, bucket), tone = jitter(b, white, .012);
  if (!hole) { rows.slice(1).forEach((v, j) => strip(rows[j], v, rows[j], v, 1, tone)); continue; }
  const h0 = hole(a) || [(hole(m)[0] + hole(m)[1]) / 2, (hole(m)[0] + hole(m)[1]) / 2], h1 = hole(c) || [(hole(m)[0] + hole(m)[1]) / 2, (hole(m)[0] + hole(m)[1]) / 2];
  const low = rows.filter(v => v < Math.min(h0[0], h1[0]) - .03); for (let j = 0; j < low.length; j++) j + 1 < low.length ? strip(low[j], low[j + 1], low[j], low[j + 1], 1, tone) : strip(low[j], h0[0], low[j], h1[0], 1, tone); strip(h0[1], 1, h1[1], 1, 1, tone);
  const inn = hole === ribbon ? .985 : .955; for (const [e, s] of [[0, 1], [1, -1]]) { const q = [pt(a, h0[e]), pt(c, h1[e]), pt(c, h1[e], inn), pt(a, h0[e], inn)]; addQuad(b, ...(s > 0 ? q : q.reverse()), s > 0 ? white : shade(white, .6)); }
  if (hole === ribbon) { const mid = .5, y = [h0, h1].map(h => [h[0], Math.max(h[0], Math.min(h[1], mid - .025)), Math.max(h[0], Math.min(h[1], mid + .035)), h[1]]), on = i % 9 === 4 || i % 13 === 6;
    strip(y[0][0], y[0][1], y[1][0], y[1][1], inn, on ? litHex : jitter(b, glass, .14), on ? GLOW : 0); strip(y[0][1], y[0][2], y[1][1], y[1][2], inn, 0x6b9dbb); strip(y[0][2], y[0][3], y[1][2], y[1][3], inn, i % 7 === 3 ? litHex : jitter(b, 0x2c4964, .14), i % 7 === 3 ? GLOW : 0);
    if (hole(a)) { const p = pt(a, h0[0], inn + .004), q = pt(a, h0[1], inn + .004); addStrut(b, p, q, .05, 0xa8adb0); } }
}
// Terrace behind the opening: floor, glazed back wall and rail.
for (let i = 0; i < M; i++) { const a = ang(i), c = ang(i + 1), m = (a + c) / 2; if (!terrace(m)) continue; const P = (x, k, y) => { const [u, w] = O(x, k); return [u, y, w]; }, y0 = YB + HT * .4, y1 = YB + HT * .86; addQuad(b, P(a, .98, y0), P(c, .98, y0), P(c, .78, y0), P(a, .78, y0), 0x8f8674); addQuad(b, P(a, .78, y0), P(c, .78, y0), P(c, .78, y1), P(a, .78, y1), i % 4 === 1 ? litHex : jitter(b, glass, .1), i % 4 === 1 ? GLOW : 0); addQuad(b, P(a, .78, y1), P(c, .78, y1), P(c, .98, y1), P(a, .98, y1), 0x9b9d9c); if (i % 2) addStrut(b, P(a, .785, y0), P(a, .785, y1), .05, 0xa8adb0); }
// Roof: rim, gently falling white field, a steeper inner bowl and the court wall. Underside with rings.
const ring = (f0, y0, f1, y1, hex, flip = false, bucket = 0) => { for (let i = 0; i < M; i++) { const a = ang(i), c = ang(i + 1), P = (f, x, y) => { const [u, w] = f(x); return [u, y, w]; }, q = [P(f0, a, y0), P(f0, c, y0), P(f1, c, y1), P(f1, a, y1)]; addQuad(b, ...(flip ? q.reverse() : q), typeof hex === 'function' ? hex(i) : hex, bucket); } };
const R0 = S(1), IN = a => el(a, [12.2, 10.6], 1, [3.7, -2.3]), MID = a => el(a, [16.4, 13.4], 1, [2.1, -1.5]);
ring(a => O(a, R0), TOP, a => O(a, R0 - .035), TOP, 0xced0d0); ring(a => O(a, R0 - .035), TOP, MID, TOP - .45, i => jitter(b, 0xb4b6b5, .01)); ring(MID, TOP - .45, IN, TOP - .8, i => jitter(b, 0xb9bbba, .01)); ring(IN, TOP - .8, a => H(a, 1.32), TOP - 1.7, 0xcfd1d1); ring(a => H(a, 1.32), TOP - 1.7, H, TOP - 3.1, 0xc9cbcb);
ring(H, TOP - 3.1, H, TOP - 3.7, white); ring(H, TOP - 3.7, H, YB + 4.2, i => i % 5 === 2 ? litHex : jitter(b, glass, .1), false); ring(H, YB + 4.2, H, YB + 3.7, white); ring(H, YB + 3.7, H, YB + 1, i => i % 4 === 1 ? litHex : jitter(b, 0x31506a, .1)); ring(H, YB + 1, H, YB + .25, white);
for (let i = 0; i < M; i += 4) { const [x, z] = H(ang(i), .99); addStrut(b, [x, YB + 1, z], [x, TOP - 3.5, z], .06, steel); }
ring(a => O(a, S(0)), YB, a => O(a, .8), YB + .25, shade(white, .8), true); ring(a => O(a, .8), YB + .25, a => el(a, [9.2, 7.8], 1, [3.2, -2]), YB + .25, i => jitter(b, soffit, .04), true); ring(a => el(a, [9.2, 7.8], 1, [3.2, -2]), YB + .25, H, YB + .25, 0x6c7174, true);
for (let i = 0; i < 26; i++) { const [x, z] = O(i / 26 * 6.283, .72); addBox(b, x - .16, x + .16, YB + .17, YB + .24, z - .16, z + .16, 0xffe9bd, GLOW, { bottom: true, top: false }); }

// Hill terrace under the ring, with the forecourt on the south side; low stone edges down the slope.
const plan = []; for (let i = 0; i < 36; i++) { const a = -i / 36 * 2 * Math.PI; plan.push(O(a, .84)); } const yard = [[17, 9], [15.4, 21], [3, 20.4], [-11.5, 19.8], [-15, 12.5]];
for (const pl of [plan, yard]) { const y = pl === plan ? F : F - .04, up = area(pl) > 0 ? pl : pl.slice().reverse(); up.forEach((p, i) => { const f = wall(up[(i + 1) % up.length], p); for (let c = 0; c < 3; c++) panel(b, f, 0, f.L, y - 5.1 * (c + 1) / 3 < .2 ? 0 : y - 5.1 * (c + 1) / 3, y - 5.1 * c / 3, 0, jitter(b, stone, .1)); }); flat(pl, y, pl === plan ? 0x89847a : 0xa3937b); }
for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const x = -11 + i * 2.8, z = 14.2 + j * 1.9; addQuad(b, [x + .04, F, z + 1.82], [x + 2.76, F, z + 1.82], [x + 2.76, F, z], [x + .04, F, z], jitter(b, 0xab9a80, .07)); }
// Round columns, glazed core and entrance.
for (let i = 0; i < 10; i++) { const [x, z] = O((i * 36 - 4) * D, .74); addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: YB + .3, r0: .36, r1: .36, sides: 12, hex: steel, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: F + .25, r0: .55, r1: .5, sides: 12, hex: 0x6f7476 }); }
const core = Array.from({ length: 24 }, (_, i) => el(-i / 24 * 6.2832, [7.2, 5.6], 1, [-6.6, 1.4])); core.forEach((p, i) => { const f = wall(core[(i + 1) % 24], p), L = f.L, front = p[1] > 2.5; for (const [y0, y1, hex] of [[F, F + .3, 0x6d6a62], [F + .3, F + 3.4, 0], [F + 3.4, F + 4.1, white], [F + 4.1, YB + .3, 0x4a5054]]) { const on = !hex && front && i % 3 === 0; panel(b, f, 0, L, y0, y1, hex === white ? .12 : 0, hex ? jitter(b, hex, .03) : on ? litHex : jitter(b, glass, .1), on ? GLOW : 0); } if (i % 2) addStrut(b, f(0, F + .3, .03), f(0, YB + .2, .03), .06, steel); });
{ const f = wall([-9.6, 8.6], [-3.6, 8.6]); addBox(b, -9.8, -3.4, F + 3.05, F + 3.35, 5.6, 10.6, white, 0, { bottom: true }); for (const x of [-9.4, -3.8]) addPolyFrustum(b, { cx: x, cz: 10.2, y0: F, y1: F + 3.05, r0: .1, r1: .1, sides: 8, hex: steel }); bar(b, f, .6, 5.4, F, F + 3.05, -2.6, -1.4, dark); for (let i = 0; i < 4; i++) panel(b, f, .75 + i * 1.14, 1.8 + i * 1.14, F + .06, F + 2.6, -1.38, i % 3 ? litHex : glass, i % 3 ? GLOW : 0); signText(b, f, '빛가람 전망대', 3, F + 3.42, .62, { d: 1.95, hex: 0x3b6ba0, gap: .18 }); }
// Spiral ramp in the court: white edges, about one and a half turns up to the ring.
{ const m = 48, a0 = 1.5, a1 = a0 + Math.PI * 3.05, P = (t, s, y = 0) => { const [x, z] = H(a0 + (a1 - a0) * t, s); return [x, F + (YB - F + .9) * t + y, z]; };
  for (let i = 0; i < m; i++) { const t = i / m, q = (i + 1) / m; addQuad(b, P(t, .92), P(q, .92), P(q, .6), P(t, .6), jitter(b, 0x9d9889, .04)); addQuad(b, P(t, .6, -.35), P(q, .6, -.35), P(q, .92, -.35), P(t, .92, -.35), 0xb3b5b4); for (const [s, o] of [[.92, 1], [.6, -1]]) { const e = [P(t, s, -.35), P(q, s, -.35), P(q, s, .95), P(t, s, .95)]; addQuad(b, ...(o > 0 ? e : e.slice().reverse()), white); addQuad(b, ...(o > 0 ? e.slice().reverse() : e), 0xb0b3b3); } }
  for (let i = 0; i < 5; i++) { const [x, , z] = P(.32 + i * .15, .76), y = P(.32 + i * .15, .76)[1]; addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: y - .3, r0: .2, r1: .2, sides: 9, hex: steel, capTop: false }); } }
// White rounded shelter at the head of the slide and the dark shed of the monorail stop.
{ const c = [8.7, 17.6], P = Array.from({ length: 22 }, (_, i) => { const a = -i / 22 * 6.2832, k = 1 / (Math.abs(Math.cos(a)) ** 3 + Math.abs(Math.sin(a)) ** 3) ** (1 / 3), u = Math.cos(a) * 5.6 * k, v = Math.sin(a) * 3.1 * k; return [c[0] + u * .97 + v * .24, c[1] - u * .24 + v * .97]; }); P.forEach((p, i) => { const f = wall(P[(i + 1) % 22], p); panel(b, f, 0, f.L, F + 2.7, F + 3.15, 0, white); }); flat(P, F + 3.15, 0xcfd1d1); flat(P, F + 2.7, 0x9a9d9d, false); for (const [u, v] of [[-4, -1.6], [4, -1.6], [-4, 1.6], [4, 1.6]]) addPolyFrustum(b, { cx: c[0] + u * .97 + v * .24, cz: c[1] - u * .24 + v * .97, y0: F - .04, y1: F + 2.7, r0: .09, r1: .09, sides: 8, hex: steel }); }
{ const p = [-17.4, 12.2], q = [-13, 19.4], f = wall(q, p), L = f.L; bar(b, f, 0, L, F + 2.6, F + 2.85, -1.7, 1.7, 0x3d4144); addQuad(b, f(0, F + 2.6, 1.7), f(0, F + 2.6, -1.7), f(L, F + 2.6, -1.7), f(L, F + 2.6, 1.7), 0x55595b); bar(b, f, 0, L, 0, F - .05, -1.7, 1.7, stone); for (const u of [.3, L / 2, L - .3]) for (const d of [-1.5, 1.5]) addStrut(b, f(u, F - .1, d), f(u, F + 2.6, d), .07, steel); bar(b, f, .2, L - .2, F, F + 1.1, -1.55, -1.48, 0x71858c); const g = wall(p, q); panel(b, g, .2, L - .2, F, F + 1.1, 1.56, 0x71858c); }
handrail(b, [[15.2, F, 20.7], [3, F, 20.2], [-11.2, F, 19.6]], { h: 1.1, rails: 3, step: 2.2, r: .022 }); for (const x of [-1.5, 2.2]) addBox(b, x - .9, x + .9, F + .36, F + .46, 18.4, 18.9, 0x7d6549, 0, { bottom: true }), addBox(b, x - .7, x + .7, F, F + .36, 18.5, 18.8, 0x6a6d6d);
await finishModel(b, id, { indoors: 3, fine: 1 });
