// Mokpo coastal passenger terminal, 182 Haean-ro, seen from the harbour as in
// the Korea Tourism Organization photo: a green-roofed arcade on the quay, a
// white sloping parapet, a long louvred glass hall and a white sloped roof edge
// with blue letters. The boomerang roof, the oval drum with a green roof and
// the lower rooms follow the satellite picture. Heights are read from the photo
// and the shadows; the land fronts and the drum wall are estimated.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const id = 'ferry-mokpo-coastal', b = startModel(182, [.62, .54, .4]);
// Straight wall from p to q; the outside is on the left of a walk towards q (z runs south).
const run = ([x0, z0], [x1, z1]) => { const l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l]; return [l, (u, y, d = 0) => [x0 + t[0] * u - t[1] * d, y, z0 + t[1] * u + t[0] * d]]; };
const turn = P => P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? [...P].reverse() : P;
const sides = P => turn(P).map((p, i, a) => [p, a[(i + 1) % a.length]]);
// Horizontal face; y may be a number or a height function of (x, z).
const cap = (P, y, hex, down = false) => { const v = P.map(p => new Vector2(p[0], p[1])), h = typeof y === 'function' ? y : () => y;
  for (const t of ShapeUtils.triangulateShape(v, [])) { const q = t.map(i => [P[i][0], h(...P[i]), P[i][1]]), up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0; if (up === down) q.reverse(); addTri(b, ...q, hex); } };
const prism = (P, y0, y1, hex, top = hex, soffit = false) => { for (const [p, q] of sides(P)) { const [l, f] = run(p, q); panel(b, f, 0, l, y0, y1, 0, hex); } cap(P, y1, top); if (soffit) cap(P, y0, shade(hex, .8), true); };
// Parapet along open lines: outer face, inner face, coping.
const parapet = (p, q, y0, y1, hex, w = .3) => { const [l, f] = run(p, q); panel(b, f, 0, l, y0, y1, .02, hex); addQuad(b, f(l, y0, -w), f(0, y0, -w), f(0, y1, -w), f(l, y1, -w), shade(hex, .85)); addQuad(b, f(0, y1, .02), f(l, y1, .02), f(l, y1, -w), f(0, y1, -w), shade(hex, 1.04)); };
// Glazing: panes, thin flat mullions, optional deeper posts every `post` panes.
function glaze(f, u0, u1, y0, y1, cols, rows, { lit = .25, d = .02, tint = glass, line = frame, post = 0, t = .045, tr = .04 } = {}) {
  const w = (u1 - u0) / cols, h = (y1 - y0) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const on = b.rng() < lit; panel(b, f, u0 + i * w, u0 + (i + 1) * w, y0 + j * h, y0 + (j + 1) * h, d, on ? shade(HUE.glassPale, .62 + b.rng() * .28) : jitter(b, tint, .12), on ? GLOW : 0); }
  for (let i = 0; i <= cols; i++) if (post && i % post === 0) bar(b, f, u0 + i * w - .09, u0 + i * w + .09, y0, y1, d, d + .2, line); else panel(b, f, u0 + i * w - t, u0 + i * w + t, y0, y1, d + .04, line);
  for (let j = 0; j <= rows; j++) panel(b, f, u0, u1, y0 + j * h - tr, y0 + j * h + tr, d + .05, line);
}
// Clad wall with joints and window bands: bands = [[y0, y1, panes a bay]].
function wall(p, q, y0, y1, { hex = white, bands = [], bay = 6, joint = 1.6, lit = .22, gap = .5, skip = [] } = {}) {
  const [l, f] = run(p, q), n = Math.max(1, Math.round(l / bay)), w = l / n;
  for (let k = 0; k < n; k++) { panel(b, f, k * w, (k + 1) * w, y0, y1, 0, jitter(b, hex, .025)); if (joint) panel(b, f, k * w - .015, k * w + .015, y0, y1, .012, shade(hex, .66)); }
  if (joint) for (let y = y0 + joint; y < y1 - .2; y += joint) panel(b, f, 0, l, y, y + .03, .01, shade(hex, .7));
  bands.forEach(([a, c, m = 3], j) => { for (let k = 0; k < n; k++) { if (skip.includes(k + ':' + j)) continue; const s = k * w + gap, e = (k + 1) * w - gap; glaze(f, s, e, a, c, m, 1, { lit, d: .03 }); bar(b, f, s - .08, e + .08, a - .12, a, 0, .14, shade(hex, .8)); } });
  return [l, f];
}
// Two-leaf glass doors.
function doors(f, u, y, d = .05, w = 2.6) {
  bar(b, f, u - w / 2, u + w / 2, y, y + 2.6, 0, d + .1, frame);
  for (const s of BOTH) { panel(b, f, u + (s < 0 ? -w / 2 + .1 : .04), u + (s < 0 ? -.04 : w / 2 - .1), y + .06, y + 2.3, d + .115, 0x8ca0a5, GLOW); panel(b, f, u + s * .2 - .03, u + s * .2 + .03, y + .85, y + 1.5, d + .14, 0xb6b9b7); }
  panel(b, f, u - w / 2 + .1, u + w / 2 - .1, y + 1.1, y + 1.17, d + .125, 0xb9bcba);
}
const post = (x, z, y0, y1, r, hex, n = 8) => addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0: r, r1: r, sides: n, hex, capTop: false });
const plant = (x, z, y, w = 1.4, d = 1, h = 1.4) => { addBox(b, x - w, x + w, y, y + h, z - d, z + d, 0x959b9b); for (const v of [.3, .6, .9]) addBox(b, x - w - .03, x + w + .03, y + v * h - .1, y + v * h, z - d - .03, z + d + .03, 0x747b7b); };

const G = 3, D = G + 4.9, R0 = G + 13.4, RT = G + 16.6;   // ground, terrace, roof underside, roof top
const white = 0xc3c7c6, pale = 0x9fa5a6, frame = 0xa7afb2, glass = 0x567481, blue = 0x2878a8, skin = 0x9fb0be, stone = 0x7f7c75, green = 0x2f6b5d, deck = 0x55595b, gold = 0xa38a50;
// Hall roof: a boomerang whose west end runs out to a point.
const SEA = [[-60.5, 31], [-50, 25], [-38, 20.6], [-25, 18.4], [50, 18.4], [57, 20.4], [65, 26], [70, 32], [71.6, 38], [71, 44]];
const LAND = [[46, 69], [41.5, 69], [46.6, 50.5], [40, 41.5], [30, 36.6], [18, 33.2], [9, 31], [-30, 31]];
const ROOF = [...SEA, ...LAND], out = (P, k) => P.map((p, i) => { const a = P[Math.max(0, i - 1)], c = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [p[0] + (c[1] - a[1]) / l * k, p[1] - (c[0] - a[0]) / l * k]; });
// Sea side: glass wall behind fine white louvres, then the sloping white roof edge.
const IN = out(SEA, -1.4), UP = out(SEA, -1.1);
for (let i = SEA.length - 1; i > 0; i--) {
  const p = SEA[i], q = SEA[i - 1], [l, f] = run(IN[i], IN[i - 1]), cols = Math.max(2, Math.round(l / 3.7)), g = run(p, q)[1];
  glaze(f, 0, l, D, R0, cols, 3, { lit: .05, tint: 0x9db4bd, line: frame, post: 4 });
  for (let k = 0; k < 12; k++) { const y = D + .75 + k * .66; if (l > 60) { bar(b, f, 0, l, y, y + .1, .22, .32, 0xd2d5d3); } else panel(b, f, 0, l, y, y + .1, .3, 0xd2d5d3); }
  const n = Math.max(1, Math.round(l / 5)), A = i => [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n], B = i => [UP[SEA.indexOf(p)][0] + (UP[SEA.indexOf(q)][0] - UP[SEA.indexOf(p)][0]) * i / n, UP[SEA.indexOf(p)][1] + (UP[SEA.indexOf(q)][1] - UP[SEA.indexOf(p)][1]) * i / n];
  for (let k = 0; k < n; k++) { const a = A(k), c = A(k + 1), e = B(k), h = B(k + 1), M = (s, y, t) => [s[0][0] + (s[1][0] - s[0][0]) * t, y, s[0][1] + (s[1][1] - s[0][1]) * t];
    for (const [t0, t1] of [[0, .34], [.35, .67], [.68, 1]]) addQuad(b, M([a, e], R0 + .6 + 2.4 * t0, t0), M([c, h], R0 + .6 + 2.4 * t0, t0), M([c, h], R0 + .6 + 2.4 * t1, t1), M([a, e], R0 + .6 + 2.4 * t1, t1), jitter(b, white, .03)); }
  { const L = Math.hypot(p[0] - q[0], p[1] - q[1]); panel(b, g, 0, L, R0, R0 + .6, 0, 0x6f7678); }
  addQuad(b, [p[0], R0, p[1]], [IN[i][0], R0, IN[i][1]], [IN[i - 1][0], R0, IN[i - 1][1]], [q[0], R0, q[1]], 0x7c8384);
}
const TOP = [...UP, ...LAND]; cap(TOP, RT - .2, skin);
// Seams of the pale blue roof sheet.
for (let i = 0; i < 12; i++) { const x = -22 + i * 6; addBox(b, x - .04, x + .04, RT - .2, RT - .12, 19.7, x < 9 ? 30.9 : 31 + (x - 9) * .24, shade(skin, .86)); }
handrail(b, UP.slice(1, 6).map(p => [p[0], RT - .2, p[1] + .1]), { h: 1, step: 5, rails: 2, hex: 0x8d979c });
{ const f = (u, y, d = 0) => [-4 - u, y, 19.7 - d]; signText(b, f, '목포연안여객선터미널', 0, RT + .35, 2.3, { d: .1, hex: blue, bucket: GLOW, gap: .32, w: .25 });
  for (let u = -13; u <= 13.1; u += 2.89) { addStrut(b, f(u, RT - .2, -.6), f(u, RT + 2.4, .02), .05, 0x7c8488); addStrut(b, f(u, RT - .2, .05), f(u, RT + 1.6, .05), .05, 0x7c8488); } for (const y of [RT + .3, RT + 1.5]) bar(b, f, -14, 14, y, y + .07, -.02, .05, 0x7c8488);
  signText(b, (u, y, d = 0) => [2 - u, y, 19.45 - d], '목포연안여객선터미널', 0, D + 5.6, 1.7, { d: .15, hex: gold, gap: .3, w: .22 }); }
// Openings in the roof sheet with plant and white cross beams.
const pit = (P, bars) => { cap(P, RT - .12, 0x3a4043); for (const [p, q] of sides(P)) { const [l, f] = run(p, q); bar(b, f, 0, l, RT - .2, RT + .25, -.14, .04, white); } for (const [p, q] of bars) addStrut(b, [p[0], RT + .15, p[1]], [q[0], RT + .15, q[1]], .12, white); };
pit([[-31, 23.6], [-10.5, 22.4], [-12, 26.4], [-31, 26.8]], [[[-22, 23], [-17, 26.4]], [[-17, 22.8], [-22, 26.6]], [[-16, 22.7], [-12, 26.3]]]);
pit([[54, 29], [60, 31.4], [54.6, 39], [49, 36]], [[[51.4, 32.6], [57.3, 35.2]], [[57, 30.2], [51.8, 37.5]]]);
pit([[63.6, 35.6], [64, 42], [61, 48], [55, 53.6], [54.6, 46], [58, 40]], [[[56, 43], [64, 42]], [[55, 49], [61.2, 47.6]]]);
for (const [x, z] of [[-28, 25.2], [-25, 25], [53, 34], [55.5, 33], [58, 44.4], [60.5, 43]]) plant(x, z, RT - .12, .9, .8, .9);
// Land side of the hall.
wall(LAND[1], LAND[0], 0, RT, { bands: [[G + 5.6, G + 7.8, 2], [G + 9.8, G + 12, 2]], bay: 5 });
for (const [p, q] of [[2, 1], [3, 2], [4, 3], [5, 4]]) { const [l, f] = run(LAND[p], LAND[q]); panel(b, f, 0, l, 0, G + .5, .04, stone); panel(b, f, 0, l, R0, RT, 0, white); glaze(f, 0, l, G + .5, R0, Math.round(l / 2), 5, { lit: .22, post: 3 }); bar(b, f, 0, l, D - .3, D + .3, 0, .3, white); }
// Grey-roofed block behind the hall, facing Haean-ro.
const Q = [[-58.5, 31], [-45, 40.4], [3, 40.4], [4, 31]], QT = G + 15.2;
{ const [l, f] = wall(Q[1], Q[2], D + .4, QT, { bands: [[D + 1.4, D + 3.7, 3], [D + 5.6, D + 7.9, 3]], bay: 6 }); glaze(f, 0, l, G + .1, D - .2, 16, 1, { lit: .4, post: 2 }); bar(b, f, 0, l, D - .2, D + .4, 0, 2.6, white); panel(b, f, 0, l, 0, G + .12, .06, stone);
  for (const u of [12, 24, 36]) doors(f, u, G + .08, .1); signText(b, f, '목포연안여객선터미널', 24, QT - 1.5, 1.1, { d: .06, hex: blue, bucket: GLOW, gap: .3, w: .16 }); parapet(Q[1], Q[2], QT - .1, QT + .8, white); }
{ const [l] = wall(Q[0], Q[1], 0, QT, { bands: [[D + 1.4, D + 3.7], [D + 5.6, D + 7.9]], bay: 5.4 }); parapet(Q[0], Q[1], QT - .1, QT + .8, white); wall(Q[2], [4, 34], 0, QT, { bands: [[D + 1.4, D + 3.7, 2]] }); }
cap(Q, QT, 0x6d6663); for (const x of [-27.5, -8]) addBox(b, x - .15, x + .15, QT, QT + .5, 31.2, 40, 0x57524f); for (const x of [-22, -19.6, -17.2]) plant(x, 36.4, QT, 1, .7, 1.1); addBox(b, -42, -38, QT, QT + 1.6, 33, 36, pale);
// White link between block, hall and drum.
{ const K = [[-1, 31], [3.2, 41], [18, 41], [19.4, 33.4], [9, 31]]; prism(K, 0, G + 14.4, white); for (let i = 0; i < 6; i++) addBox(b, 4 + i * 2.3, 4.12 + i * 2.3, G + 14.4, G + 14.5, 32, 39, 0x8f9696); }
// Oval drum: green roof with round skylights inside a white ring of openings.
{ const C = [7.2, 50], a = 14.6, c = 10.7, T = [.62, -.785], N = 36, P = (i, k = 0) => { const t = -i / N * 2 * Math.PI, u = (a + k) * Math.cos(t), v = (c + k) * Math.sin(t); return [C[0] + T[0] * u - T[1] * v, C[1] + T[1] * u + T[0] * v]; }, H = G + 18.6, ring = k => Array.from({ length: N }, (_, i) => P(i, k));
  const E = sides(ring(-.7)), O = sides(ring(0));
  E.forEach(([p, q], i) => { const [l, f] = run(p, q); if (p[1] < 41.2 && q[1] < 41.2) { panel(b, f, 0, l, G + 11, H - 2.6, 0, white); return; } panel(b, f, 0, l, 0, G + .5, .06, stone); glaze(f, 0, l, G + .5, H - 2.6, 1, 5, { lit: .25, t: .03 }); if (i % 2) bar(b, f, l - .12, l + .12, G + .5, H - 2.6, 0, .5, white); });
  for (const y of [D - .2, G + 10.4]) O.forEach(([p, q]) => { if (p[1] > 41) { const [l, f] = run(p, q); bar(b, f, 0, l, y, y + .5, -.6, 0, white); } });
  O.forEach(([p, q], i) => { const [l, f] = run(p, q), w = 1.9; bar(b, f, 0, l, H - 2.7, H - 1.5, -.7, .05, white); panel(b, f, 0, l, H - 1.5, H - .5, -.3, 0x49575c); addQuad(b, f(0, H, 0), f(l, H, 0), f(l, H, -w), f(0, H, -w), i % 2 ? white : 0x3f484b); panel(b, f, 0, l, H - .5, H, .05, white); if (i % 2) bar(b, f, l * .2, l * .8, H - 1.5, H - .5, -.3, .04, white); addQuad(b, f(l, H - 1.2, -w), f(0, H - 1.2, -w), f(0, H, -w), f(l, H, -w), pale); });
  cap(ring(-1.9), H - 1.2, 0x4d7d60); for (const [x, z, r] of [[12, 41, 1.6], [6, 44, 1.5], [11.6, 46.4, 1.8], [2.6, 49, 1.3], [9, 51, 1.1], [5.4, 55, 1.4], [.8, 58.4, 1.1]]) { post(x, z, H - 1.2, H - .8, r, white, 8); cap(Array.from({ length: 8 }, (_, i) => [x + r * Math.cos(i * Math.PI / 4), z + r * Math.sin(i * Math.PI / 4)]), H - .8, 0x587b68); }
  { const [l, f] = O.map(s => run(...s)).find(([, f]) => { const m = f(.5, 0, 0), n = f(.5, 0, 1); return n[2] - m[2] > .985 && m[1] === 0; }) ?? run([4, 62.6], [7, 62.6]); doors(f, l / 2, G + .08, .3); bar(b, f, l / 2 - 2, l / 2 + 2, G + 3, G + 3.25, 0, 2, white); } }
// White slab wing on the plaza side of the hall's east arm.
{ const W = [[36.8, 78], [38.2, 56], [44, 51], [46.4, 51], [42, 69], [40.6, 75]], y = G + 12.6; for (const [p, q] of sides(W)) wall(p, q, 0, y, { bands: Math.hypot(p[0] - q[0], p[1] - q[1]) > 20 ? [[G + 1, G + 3.2], [G + 5.4, G + 7.6], [G + 9, G + 11.2]] : [], bay: 7 }); cap(W, y, 0xa9adac); }
// Podium: arcade to the quay under a green canopy, white sloped parapet, terrace.
const L0 = [[-82, 21], [-65.1, 7], [100, 7], [100.5, 14.5], [71, 44], [64, 24], [50, 17.6], [-25, 17.6], [-60, 30.5]];
cap([[-82, 21], [-65.1, 2.2], [102, 2.2], [101, 14.5], [71, 44], [64, 24], [50, 17.6], [-25, 17.6], [-60, 30.5]], D, deck);
{ const [l, f] = run([100, 7], [-65.1, 7]); panel(b, f, 0, l, 0, G + .1, .02, stone); panel(b, f, 0, l, D - 1.4, D, 0, 0x5b6163); glaze(f, 0, l, G + .1, D - 1.4, 32, 1, { lit: .4, post: 4, line: 0x59646a, tint: 0x3f5560 }); for (const u of [10, 34, 82, 130]) { doors(f, u, G + .08, .12); } for (const u of [34, 82]) { bar(b, f, u - 4, u + 4, D - 1.35, D - .5, 0, .25, blue); signText(b, f, '타는 곳', u, D - 1.2, .55, { d: .28, bucket: GLOW, gap: .3 }); }
  addQuad(b, [102, D - .7, 2.2], [102, D - .7, 7], [-65.1, D - .7, 7], [-65.1, D - .7, 2.2], 0x8b9091); }
for (const [p, q] of [[[102, 2.2], [-65.1, 2.2]], [[-65.1, 2.2], [-82, 21]]]) { const [l, f] = run(p, q), n = Math.round(l / 3); for (let i = 0; i < n; i++) { const a = i * l / n, c = (i + 1) * l / n; addQuad(b, f(a + .02, D - .7, .5), f(c - .02, D - .7, .5), f(c - .02, D + .55, -.35), f(a + .02, D + .55, -.35), jitter(b, white, .03)); } panel(b, f, 0, l, D - .75, D - .7, .5, 0x777d7d); addQuad(b, f(l, D, -.55), f(0, D, -.55), f(0, D + .55, -.55), f(l, D + .55, -.55), pale); addQuad(b, f(0, D + .55, -.35), f(l, D + .55, -.35), f(l, D + .55, -.55), f(0, D + .55, -.55), white);
  handrail(b, [f(.3, D + .5, -.45), f(l - .3, D + .5, -.45)], { h: .75, step: 7, rails: 1, hex: 0x4a7383 }); }
{ const [l, f] = wall([-60, 30.5], [-82, 21], 0, D, {}); const s = run([-65.1, 7], [-82, 21]); glaze(s[1], 0, s[0], G + .1, D - .1, 8, 1, { lit: .3, line: 0x59646a }); panel(b, s[1], 0, s[0], 0, G + .1, .02, stone); }
for (let i = 0; i <= 18; i++) { const x = 100 - i * 9; addBox(b, x - .22, x + .22, 0, D - .7, 2.5, 2.94, pale, 0, { top: false }); }
for (let i = 0; i < 20; i++) { const x = 98 - i * 6, c = x - 5.92, y = G + 3.35; addQuad(b, [x, y + .75, 2.2], [c, y + .75, 2.2], [c, y, -2.3], [x, y, -2.3], jitter(b, green, .07)); addQuad(b, [x, y - .05, -2.3], [c, y - .05, -2.3], [c, y + .7, 2.2], [x, y + .7, 2.2], shade(green, .7)); if (i < 21) { post(x, -2, 0, y, .07, 0x9aa0a0, 6); addStrut(b, [x, y - .04, -2.3], [x, y + .68, 2.2], .05, 0x6d8680); } }
addBox(b, -22, 98, G + 3.25, G + 3.4, -2.4, -2.28, 0x47766a, 0, { bottom: true });
// Terrace: pale wave canopy, sand-coloured curve with an oval top, light frames.
{ const n = 16, wz = x => 6 + 2.6 * Math.sin((x + 6) / 44 * Math.PI) - .6 * Math.sin((x + 6) / 44 * 3 * Math.PI); for (let i = 0; i < n; i++) { const x = -6 + i * 44 / n, c = x + 44 / n; addQuad(b, [x, D + 2.9, wz(x)], [c, D + 2.9, wz(c)], [c, D + 2.9, 3.2], [x, D + 2.9, 3.2], white); addQuad(b, [c, D + 2.7, wz(c)], [x, D + 2.7, wz(x)], [x, D + 2.7, 3.2], [c, D + 2.7, 3.2], pale); addQuad(b, [x, D + 2.7, wz(x)], [c, D + 2.7, wz(c)], [c, D + 2.9, wz(c)], [x, D + 2.9, wz(x)], white); if (i % 4 === 2) post(x, 5, D, D + 2.75, .1, white); } addQuad(b, [38, D + 2.7, 3.2], [-6, D + 2.7, 3.2], [-6, D + 2.9, 3.2], [38, D + 2.9, 3.2], white); }
prism([[42, 9.5], [50, 5.4], [77, 5.2], [78, 12], [68, 16.6], [56, 16]], D, D + .35, 0x8f8876); prism(Array.from({ length: 20 }, (_, i) => { const t = i / 10 * Math.PI; return [69 + 8.4 * Math.cos(t), 11 + 5.6 * Math.sin(t)]; }), D + .35, D + 3.2, white, 0xb9bfc0);
for (const x of [-13, -2.8, 7.2, 17.4, 27.6, 37.8]) { addBox(b, x - 1.6, x + 1.6, D, D + .9, 12.6, 15.8, 0x8e9391); addBox(b, x - 1.1, x + 1.1, D + .9, D + .94, 13.1, 15.3, 0x333b3f); addStrut(b, [x, D, 16], [x, R0, 18.8], .13, white); }
for (let i = 0; i < 9; i++) addBox(b, -60 + i * 2.7, -58.4 + i * 2.7, D + 2.6, D + 2.75, 16.6, 20 + i * .1, white, 0, { bottom: true }); for (const x of [-59, -48, -38]) post(x, 17, D, D + 2.6, .1, white);
// Lower rooms at the harbour end: ribbed white roof, glass wedge, white block.
{ const A = [[52, 17], [79, 17], [76, 27], [65.4, 26], [57, 20.4]], y = D + 4; for (const [p, q] of sides(A)) { const [l, f] = run(p, q); glaze(f, 0, l, D, y - .5, Math.max(1, Math.round(l / 3)), 1, { lit: .3 }); panel(b, f, 0, l, y - .5, y, .03, white); } cap(A, y, 0xa9adac); for (let i = 0; i < 8; i++) addBox(b, 58 + i * 2.4, 58.2 + i * 2.4, y, y + .12, 17.4, 20 + i * .8, white);
  const W = [[73.6, 27], [77, 19.6], [88, 27], [82.6, 32]]; for (const [p, q] of sides(W)) { const [l, f] = run(p, q); glaze(f, 0, l, D, D + 3, Math.round(l / 2), 1, { lit: .3 }); } cap(W, D + 3, 0x4a6272); for (let i = 1; i < 5; i++) addStrut(b, [77 + 2.2 * i, D + 3.04, 19.6 + 1.5 * i], [73.6 + 1.8 * i, D + 3.04, 27 + i], .07, white);
  const K = [[81, 17.6], [90, 6], [98.4, 6.6], [98.2, 16.2], [97, 17.6]]; for (const [p, q] of sides(K)) wall(p, q, D, D + 4.6, { bands: [[D + 1.2, D + 3.2]], bay: 4.5 }); cap(K, D + 4.6, white); }
// Side street wall below the terrace and the hall's street face.
{ const a = [71, 44], c = [100.5, 14.5], [l, f] = wall(a, c, 0, D + 1, { bands: [[G + .9, G + 3.4]], bay: 5 }); panel(b, f, 0, l, 0, G + .5, .04, stone); parapet(a, c, D, D + 1, white); wall([100.5, 14.5], [102, 2.2], 0, D, { bands: [[G + .9, G + 3.4]], bay: 5 });
  const [m, g] = wall(LAND[0], a, 0, R0 + .6, { bands: [[G + .9, G + 3.5, 3], [G + 5.6, G + 8, 3], [G + 9.8, G + 12.2, 3]], bay: 6 }); panel(b, g, 0, m, R0 + .6, RT - .2, 0, white); panel(b, g, 0, m, 0, G + .5, .04, stone); doors(g, m / 2, G + .08, .12); bar(b, g, m / 2 - 2.4, m / 2 + 2.4, G + 3, G + 3.3, 0, 1.6, white); }
// Quay walk and railings.
addBox(b, -65, 102.6, 0, G + .06, -5, 7, 0x85827b); handrail(b, [[102.4, G + .06, -4.8], [-34, G + .06, -4.8]], { step: 9, rails: 2 });
addBox(b, -42.2, -34.6, 0, G + 6.4, -10, 1.8, white); addBox(b, -41.4, -35.4, G + 6.4, G + 6.44, -9.2, 1, 0x4c5557); for (const s of [run([-34.6, 1.8], [-34.6, -10]), run([-34.6, -10], [-42.2, -10]), run([-42.2, -10], [-42.2, 1.8])]) { glaze(s[1], .6, s[0] - .6, G + 1, G + 5.4, Math.round(s[0] / 2), 2, { lit: .3 }); }
await finishModel(b, id, { quantum: .004, fine: 1 });
