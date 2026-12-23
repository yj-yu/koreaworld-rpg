// Lower station of the Daedunsan cable car, Sanbuk-ri, Unju-myeon, Wanju.
// Published: 927 m line, five to six minutes. It stands on the mapped 25 x 28 m
// building at the top of the street of shops; the ropes leave at -Z, square to
// the mapped upper station within one degree. From the air it is a ten sided
// house with a low grey brown roof and white railings round its edge, and a green
// roofed hall on the rope side that runs into it, with a small pale roof house on
// the green. Storeys, heights, facades, colours of the walls, berths, cabins and
// forecourt are estimated. Ground is y = 4 at the pivot.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(927), id = 'cablecar-daedunsan', G = 4;
const F1 = G - .85, F2 = F1 + 4.4, F3 = F2 + 4, ZB = -13.2;   // floors, rope side
const PALE = 0xbdb8ab, STONE = 0x8d867a, DARK = 0x353c40, STEEL = 0x858d90, TRIM = 0x8a4a33, WOOD = 0x86613f, CONC = 0x99958b, GREEN = 0x5f8f6b, GREEND = 0x4b775b, CAP = 0x77706a, WHITE = 0xc9c8c1;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
// Polygons run left to right along the front, then round: frames point outwards.
const run = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [l, (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d]]; };
const turn = (a, p, c) => (p[0] - a[0]) * (c[1] - a[1]) - (p[1] - a[1]) * (c[0] - a[0]);
const inside = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
// Any flat or sloping roof over a polygon, y a number or y(x, z).
function lid(P, y, hex) {
  const Y = typeof y === 'function' ? y : () => y, v = [...P];
  while (v.length > 2) {
    let k = v.findIndex((p, i) => { const a = v[(i + v.length - 1) % v.length], c = v[(i + 1) % v.length]; return turn(a, p, c) < -1e-6 && !v.some(q => q !== a && q !== p && q !== c && turn(a, p, q) < 0 && turn(p, c, q) < 0 && turn(c, a, q) < 0); }); if (k < 0) k = 0;
    const [a, p, c] = [v[(k + v.length - 1) % v.length], v[k], v[(k + 1) % v.length]]; addTri(b, [a[0], Y(...a), a[1]], [p[0], Y(...p), p[1]], [c[0], Y(...c), c[1]], hex); v.splice(k, 1);
  }
}
const inset = (P, w) => P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length], n = (s, e) => { const l = Math.hypot(e[0] - s[0], e[1] - s[1]); return [(e[1] - s[1]) / l, -(e[0] - s[0]) / l]; }, u = n(a, p), v = n(p, c), k = w / Math.max(.3, 1 + u[0] * v[0] + u[1] * v[1]); return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k]; });
// Roof edge: coping on the wall line and the inner face down to the roof.
function rim(P, y0, y1, w, hex, open = []) { const Q = inset(P, w); P.forEach((p, i) => { if (open.includes(i)) return; const j = (i + 1) % P.length, q = P[j], r = Q[j], s = Q[i]; addQuad(b, [p[0], y1, p[1]], [q[0], y1, q[1]], [r[0], y1, r[1]], [s[0], y1, s[1]], hex); addQuad(b, [r[0], y0, r[1]], [s[0], y0, s[1]], [s[0], y1, s[1]], [r[0], y1, r[1]], shade(hex, .8)); }); }
function patches(P, y, s, hex, a = .1) { const X = P.map(p => p[0]), Z = P.map(p => p[1]); for (let x = Math.min(...X); x < Math.max(...X); x += s) for (let z = Math.min(...Z); z < Math.max(...Z); z += s) if ([[0, 0], [s, 0], [0, s], [s, s]].every(c => inside(P, x + c[0], z + c[1]))) addQuad(b, [x, y, z + s], [x + s, y, z + s], [x + s, y, z], [x, y, z], jitter(b, hex, a)); }
// Random granite facing with raised blocks.
function stone(f, u0, u1, y0, y1, w = 1.5, h = .62) {
  panel(b, f, u0, u1, y0, y1, .005, shade(STONE, .6));
  const m = Math.max(1, Math.round((y1 - y0) / h)), n = Math.max(1, Math.round((u1 - u0) / w)), H = (y1 - y0) / m, W = (u1 - u0) / n;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = j % 2 ? W * .3 : 0; panel(b, f, u0 + i * W + (i ? o : 0) + .015, u0 + (i + 1) * W + (i < n - 1 ? o : 0) - .015, y0 + j * H + .015, y0 + (j + 1) * H - .015, .03, jitter(b, STONE, .16)); }
}
const win = (f, u0, u1, y0, y1, cols, rows = 1, lit = .4, d = .03) => { curtainWall(b, f, u0, u1, y0, y1, { cols, rows, lit, frame: DARK, glass: 0x435b64, d, bar: .06, depth: .1 }); bar(b, f, u0 - .12, u1 + .12, y0 - .16, y0 - .03, 0, d + .17, CONC); };


// Ten sided house, corners read clockwise from the west front.
const P = [[-10.4, 2], [-8.6, 7.8], [-4.8, 12.4], [.4, 14.6], [6.2, 14.4], [11, 11.6], [14.4, 6.6], [14.8, -1.2], [11.6, -8.6], [-3, -10.8], [-9.6, -4.6]], N = P.length, C = [2.4, 1.6];
const ringY = F3 + .5, apex = F3 + 1.5;
P.forEach((p, i) => { const q = P[(i + 1) % N], [l, f] = run(p, q), rear = i > 7, side = i === 7 || i === 10, m = 3, w = l / m;
  stone(f, 0, l, 0, F1 + (rear ? 4.05 : .55), 2.1, .8); panel(b, f, 0, l, F1 + .55, F3, 0, PALE);
  if (!rear) for (let k = 0; k < m; k++) { const a = k * w + .28, e = (k + 1) * w - .28;   // street floor: shop fronts between stone piers
    if (i > 1 && i < 5) { win(f, a, e, F1 + (i === 3 && k === 1 ? .05 : .55), F1 + 3.3, 2, 1, .7); } else if (!side || k === 1) win(f, a, e, F1 + 1.1, F1 + 3.1, 2, 1, .4); else stone(f, a, e, F1 + .55, F1 + 3.3, 1.2, .62); }
  bar(b, f, -.1, l + .1, F2 - .55, F2 - .1, 0, .42, CONC); bar(b, f, 0, l, F2 - .1, F2 + .04, 0, .3, TRIM);
  if (!rear) win(f, .5, l - .5, F2 + .85, F2 + 2.9, Math.round(l / 1.15), 1, .5, .04);
  for (const u of [0, l - .3]) bar(b, f, u, u + .3, F1 + .5, F3 - .3, 0, .18, 0xada798); bar(b, f, -.1, l + .1, F3 - .35, F3 + .5, 0, .5, 0xaaa395); bar(b, f, -.12, l + .12, F3 + .5, F3 + .6, -.12, .56, WHITE);
 });
// Low folded roof inside the edge, each facet its own tone; white rails round it.
const RP = inset(P, -.1), at = (p, y) => [p[0], y, p[1]];
P.forEach((p, i) => { const j = (i + 1) % N, a = RP[i], c = RP[j], tone = .92 + (i % 3) * .07, m = (v, t) => [v[0] + (C[0] - v[0]) * t, v[1] + (C[1] - v[1]) * t], y = t => ringY + (apex - ringY) * t;
  for (let k = 0; k < 3; k++) { const s = k / 3, t = (k + 1) / 3; if (t < 1) addQuad(b, at(m(a, s), y(s)), at(m(c, s), y(s)), at(m(c, t), y(t)), at(m(a, t), y(t)), shade(CAP, tone * (.97 + b.rng() * .06))); else addTri(b, at(m(a, s), y(s)), at(m(c, s), y(s)), at(C, y(1)), shade(CAP, tone)); }
  if (i < 9 && i !== 8 || i === 10) { const e = inset(P, .1); handrail(b, [[e[i][0], F3 + .55, e[i][1]], [e[j][0], F3 + .55, e[j][1]]], { hex: WHITE, h: 1, step: 3.2, rails: 2, r: .03 }); } });

// Green roofed hall over the berths: ribbed walls, open to the mountain.
const HX0 = -2.2, HX1 = 10.4, CX = 4.1, HF = -.6, EV = F2 + 6.7, TR = 2.95, RY = F2 + 5.25;
{ const P4 = [[HX0, HF], [HX1, HF], [HX1, ZB], [HX0, ZB]];
  for (const i of [0, 1, 3]) { const [l, f] = run(P4[i], P4[(i + 1) % 4]), y0 = i ? F2 - .2 : F3; panel(b, f, 0, l, y0, EV, 0, PALE); const n = Math.round(l / .9); for (let k = 0; k < n; k++) bar(b, f, k * l / n, k * l / n + .1, y0, EV, 0, .05, shade(PALE, .85)); if (i) win(f, 1.4, l - 1.4, F2 + 4.3, F2 + 5.7, 8, 1, .3, .06); else win(f, 1.2, l - 1.2, F3 + 1.7, F3 + 2.35, 8, 1, .5, .06); if (i) stone(f, 0, l, 0, F2 - .2, 2.1, .8); }
  const x0 = HX0 - .5, x1 = HX1 + .5, z0 = ZB - 2.6, z1 = HF + .4, y = EV + .1; slab(x0, x1, EV - .15, y, z0, z1, 0x55705f); const n = 11, m = 3; for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = x0 + .25 + i * (x1 - x0 - .5) / n, c = a + (x1 - x0 - .5) / n - .03, d = z0 + .3 + k * (z1 - z0 - .55) / m, e = d + (z1 - z0 - .55) / m - .03; addQuad(b, [a, y + .04, e], [c, y + .04, e], [c, y + .04, d], [a, y + .04, d], jitter(b, GREEN, .06)); }
  for (const [a, c, d, e] of [[x0, x1, z1 - .2, z1 + .02], [x0, x0 + .2, z0, z1], [x1 - .2, x1, z0, z1]]) addBox(b, a, c, y, y + .28, d, e, 0x7d9b84); addBox(b, x0, x1, EV - .5, y + .45, z0 - .25, z0 + .1, WHITE, 0, { bottom: true });   // pale beam over the opening
  for (const x of [HX0 + .1, HX1 - .1]) addPolyFrustum(b, { cx: x, cz: z0 + .5, y0: Math.max(0, F2 - 2), y1: EV - .15, r0: .16, r1: .16, sides: 8, hex: DARK, capTop: false }); }
// The lower green apron steps out over the grey roof, with a pale roof house on it.
{ const A = [[-.4, 7], [8, 7], [10.9, -.5], [-2.7, -.5]], y0 = F3 + .9, y1 = F3 + 2.05; const v = (p, y) => [p[0], y, p[1]];
  addQuad(b, v(A[0], y0 + .35), v(A[1], y0 + .35), v(A[2], y1), v(A[3], y1), GREEND); for (let i = 1; i < 9; i++) { const t = i / 9, p = [A[0][0] + (A[1][0] - A[0][0]) * t, A[0][1]], q = [A[3][0] + (A[2][0] - A[3][0]) * t, A[3][1]]; addQuad(b, [p[0] - .05, y0 + .42, p[1]], [p[0] + .05, y0 + .42, p[1]], [q[0] + .05, y1 + .07, q[1]], [q[0] - .05, y1 + .07, q[1]], shade(GREEND, 1.25)); }
  for (const [i, j, ya, yc] of [[0, 1, y0 + .35, y0 + .35], [1, 2, y0 + .35, y1], [3, 0, y1, y0 + .35]]) addQuad(b, v(A[i], F3 + .4), v(A[j], F3 + .4), v(A[j], yc), v(A[i], ya), shade(PALE, .9));
  const [x0, x1, z0, z1, top] = [2.6, 6.6, .4, 4.4, F3 + 3.6]; addBox(b, x0, x1, F3 + .8, top, z0, z1, 0xaea692); addBox(b, x0 - .25, x1 + .25, top, top + .2, z0 - .25, z1 + .25, 0x938a78, 0, { bottom: true }); const f = wallFrame('front', z1); win(f, x0 + .5, x1 - 1.7, F3 + 2.05, F3 + 3.2, 2, 1, .4); bar(b, f, x1 - 1.3, x1 - .4, F3 + 1.3, F3 + 3.3, 0, .08, DARK); }
// Name in free standing letters above the front edge.
{ const [l, f] = run(P[3], P[4]), g = (u, y, d = 0) => { const p = f(u, y, 0); return [p[0], y, p[2] + d + .1]; }, c = l / 2, y = F3 + .95; for (const v of [y, y + 1.05]) bar(b, g, c - 5.6, c + 5.6, v, v + .07, -.1, -.02, STEEL); for (let i = 0; i < 7; i++) addStrut(b, g(c - 5.4 + i * 1.8, F3 + .5, i % 6 ? -.4 : -2.2), g(c - 5.4 + i * 1.8, y + 1.1, -.08), .045, STEEL); signText(b, g, '대둔산 케이블카', c, y + .05, 1.16, { d: .04, hex: 0xb9542f, bucket: GLOW, w: .16, gap: .16 }); }
// Entrance canopy, ticket and shop signs on the street floor.
{ const [l, f] = run(P[3], P[4]); bar(b, f, -.8, l + .8, F1 + 3.4, F1 + 3.62, 0, 2.6, TRIM); for (const u of [-.3, l + .3]) { const p = f(u, 0, 2.3); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: F1 - .3, y1: F1 + 3.4, r0: .13, r1: .13, sides: 8, hex: DARK, capTop: false }); }
  bar(b, f, l / 2 - 1.9, l / 2 + 1.9, F1 + 2.72, F1 + 3.32, .16, .26, 0x31504e); signText(b, f, '타는 곳', l / 2, F1 + 2.82, .42, { d: .28, hex: 0xe2ddcf, bucket: GLOW, gap: .3 });
  for (const [i, t, c] of [[2, '매표소', 0x31504e], [4, '매점', 0x5b6b3c]]) { const [m, g] = run(P[i], P[i + 1]); bar(b, g, m / 2 - 1.9, m / 2 + 1.9, F1 + 3.02, F1 + 3.66, .1, .24, c); signText(b, g, t, m / 2, F1 + 3.13, .44, { d: .26, hex: 0xe2ddcf, bucket: GLOW, gap: .4 }); } }

// Berths, saddle beams and the four rope lines.
const slope = .31, rope = z => RY + (z > -11 ? 0 : (-11 - z) * slope), O = -12.6;
addBox(b, HX0 + .2, HX1 - .2, F2, F2 + 6.4, -4.2, -4, 0x5b5d5a); addQuad(b, [HX0, F2 + .03, -4], [HX1, F2 + .03, -4], [HX1, F2 + .03, ZB], [HX0, F2 + .03, ZB], 0x6d6c66);
for (const [p, q] of [[HX0, CX - TR - 1.5], [CX - TR + 1.5, CX + TR - 1.5], [CX + TR + 1.5, HX1]]) { slab(p + .02, q, F2 - .35, F2 + .08, ZB - 2.2, ZB, 0x979289); handrail(b, [[p + .1, F2 + .08, ZB - 2.1], [q - .1, F2 + .08, ZB - 2.1]], { step: 1.3, r: .025, hex: 0xa88336 }); }
panel(b, wallFrame('back', -ZB), -HX1, -HX0, 0, F2 - .35, .16, CONC); slab(HX0 + .05, HX1 - .05, RY - .55, RY - .2, O - .25, O + .25, TRIM); for (const x of [HX0 + .35, CX, HX1 - .35]) slab(x - .22, x + .22, F2, RY - .2, O - .22, O + .22, PALE);
for (const s of BOTH) { const x = CX + s * TR; slab(x - .55, x + .55, RY - .2, RY - .04, O - 1.4, O + 1.4, STEEL);
  for (const e of BOTH) { addStrut(b, [x + e * .32, rope(-4), -4], [x + e * .32, rope(-11), -11], .035, 0x2d3032); addStrut(b, [x + e * .32, rope(-11), -11], [x + e * .32, rope(-64), -64], .035, 0x2d3032); }
  addStrut(b, [x, rope(-11) - .28, -11], [x, rope(-64) - .28, -64], .022, 0x2d3032); addPolyFrustum(b, { cx: x, cz: -4.7, y0: RY - 1.6, y1: RY - 1.4, r0: 1, r1: 1, sides: 16, hex: 0xb08a3a }); }

// Cabins: one in its berth, its twin already climbing out over the trees.
const cabin = (x, z, hex, y = rope(z) - 5.15) => { const h = 2.5, wx = 1.3, wz = 2, S = [[-wx, wz], [wx, wz], [wx, -wz], [-wx, -wz]];
  slab(x - wx, x + wx, y - .16, y + .02, z - wz, z + wz, DARK); addBox(b, x - wx, x + wx, y, y + h, z - wz, z + wz, hex); slab(x - wx - .05, x + wx + .05, y + h, y + h + .18, z - wz - .05, z + wz + .05, 0xbdb8ab);
  for (let i = 0; i < 4; i++) { const p = S[i], q = S[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, g = (u, v, d = 0) => [x + p[0] + ux * u - uz * d, v, z + p[1] + uz * u + ux * d];
    curtainWall(b, g, .1, l - .1, y + .95, y + 2.25, { cols: i % 2 ? 4 : 3, rows: 1, lit: .5, frame: DARK, glass: 0x4d656e, d: .02, bar: .05, depth: .04 }); bar(b, g, 0, l, y + .4, y + .62, 0, .04, 0xc6c1b3); if (i % 2) bar(b, g, l / 2 - .02, l / 2 + .02, y + .05, y + 2.25, .02, .05, DARK); }
  const r = rope(z); for (const s of BOTH) addStrut(b, [x, y + h + .1, z + s * .9], [x, r - .6, z], .08, STEEL); slab(x - .22, x + .22, r - .75, r - .45, z - 1.3, z + 1.3, STEEL); for (let i = 0; i < 4; i++) for (const e of BOTH) { const w = z - 1.05 + i * .7; slab(x + e * .32 - .05, x + e * .32 + .05, rope(w) - .02, rope(w) + .22, w - .13, w + .13, DARK); } };
cabin(CX + TR, -14.9, 0x9a3a2b, F2 + .05); cabin(CX - TR, -46, 0x35587a);

// Forecourt in front, edged by low rails, with benches, a trail map and shrubs.
const Y = F1 - .02; { const Q = [[-7.2, 15.8], [-2, 21.4], [4.6, 21.6], [11.6, 17.2], [11, 11.6], [6.2, 14.4], [.4, 14.6], [-4.8, 12.4]]; lid(Q, Y - .02, 0x7a756c); patches(Q, Y, 1.4, 0x98917f, .06); Q.slice(0, 5).forEach((p, i) => { if (i > 3) return; const [l, f] = run(p, Q[i + 1]); panel(b, f, 0, l, 0, Y, 0, shade(STONE, .85)); }); { const [l, f] = run(Q[7], Q[0]); panel(b, f, 0, l, 0, Y, 0, shade(STONE, .85)); }
  for (let i = 0; i < 6; i++) slab(-1.2, 3.8, Math.max(0, Y - .16 * (i + 1) - .5), Y - .16 * (i + 1), 21.5 + i * .34, 21.84 + i * .34, i % 2 ? 0x969085 : 0x8c867b);
  handrail(b, [[-7, Y, 16], [-2, Y, 21.2], [-1.3, Y, 21.25]], { hex: WHITE, h: 1, step: 2, rails: 2 }); handrail(b, [[3.9, Y, 21.3], [4.6, Y, 21.4], [11.4, Y, 17.1]], { hex: WHITE, h: 1, step: 2, rails: 2 }); }
for (const [x, z] of [[-2.6, 18.6], [7, 17.4]]) { slab(x - 1, x + 1, Y + .4, Y + .48, z, z + .45, WOOD); for (const s of BOTH) addBox(b, x + s * .7 - .06, x + s * .7 + .06, Y, Y + .4, z + .05, z + .4, DARK); }
{ const z = 16.4, f = wallFrame('front', z), c = -4.2; for (const s of BOTH) addBox(b, c + s * 1.35 - .07, c + s * 1.35 + .07, Y, Y + 2.6, z - .07, z + .07, 0x5b4330); slab(c - 1.7, c + 1.7, Y + 2.55, Y + 2.72, z - .3, z + .3, 0x5b4330); bar(b, f, c - 1.28, c + 1.28, Y + .8, Y + 2.4, -.04, .05, 0x455347); panel(b, f, c - 1.15, c + 1.15, Y + .95, Y + 1.95, .06, 0xa89f87); signText(b, f, '등산안내도', c, Y + 2.05, .25, { d: .06, hex: 0xddd7c6, gap: .3 });
  let p = [c - 1, Y + 1.05]; for (const q of [[c - .5, Y + 1.25], [c - .1, Y + 1.2], [c + .35, Y + 1.6], [c + .9, Y + 1.82]]) { addStrut(b, f(p[0], p[1], .075), f(q[0], q[1], .075), .02, TRIM); p = q; } }
for (const [x, z] of [[9.6, 15], [-3.6, 14.4]]) { addBox(b, x - .85, x + .85, Y, Y + .45, z - .6, z + .6, STONE); addBlob(b, { x, y: Y + .7, z, rx: .75, ry: .45, rz: .5, hex: 0x4c4b35, seed: 5 + x, sub: 1 }); }
await finishModel(b, id, { quantum: .002, fine: .8 });
