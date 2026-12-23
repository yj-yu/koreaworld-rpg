// Greenhouse and nature learning centre of Halla Arboretum, Yeon-dong, Jeju City
// (arboretum opened 1993, centre 2005), on the mapped pair south of the arboretum
// lane. From the air the centre is a white lens shaped house with a broad pale
// roof edge, joined by low links to a long flat roofed wing whose lane end is
// coated green; the greenhouse is one long glass house of ten cross ridges that
// climbs the slope. Heights, storeys, windows, glazing bars and the entrance are
// estimated. The dark name board with white letters follows a published photograph.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1993, [.5, .5, .34]), id = 'arboretum-halla';
const G = 6, steel = 0xb8bdb7, steelDark = 0x7f8783, basalt = 0x55534f, conc = 0xa7a297, plaster = 0xc9c2b0, timber = 0x80613f, dark = 0x393f40, roofHex = 0x4d565a;
const mix = (a, c, t) => a + (c - a) * t;
const D = [[9, 8.4, 7.7, 7, 6.4, 6.4, 6.7, 7, 7.3, 7.7, 7.8, 7.4], [7.9, 7.2, 6.5, 5.7, 5.2, 5, 5.2, 5.6, 6, 6.4, 6.4, 6.3], [6.9, 6, 5.2, 4.5, 4, 3.9, 4, 4.3, 4.6, 4.9, 4.8, 4.8], [6, 5.1, 4.3, 3.6, 3.1, 2.9, 3, 3.3, 3.5, 3.7, 3.6, 3.3], [5, 4.3, 3.5, 2.8, 2.4, 2.3, 2.4, 2.6, 2.7, 2.7, 2.5, 2], [3.8, 3.3, 2.6, 2.2, 1.8, 1.8, 1.9, 2, 2.1, 1.7, 1.1, 0.6], [2.6, 2.3, 1.9, 1.5, 1.3, 1.3, 1.4, 1.4, 1.3, 0.4, -0.4, -0.8], [1.6, 1.4, 1.3, 0.9, 0.7, 0.8, 0.8, 0.6, 0.2, -0.8, -1.6, -2.1], [0.6, 0.7, 0.6, 0.3, 0, 0, 0, -0.2, -0.8, -1.8, -2.6, -3.2], [-0.4, -0.2, -0.1, -0.4, -0.7, -0.9, -0.9, -1, -1.7, -2.5, -3.3, -4], [-1.3, -1.1, -1, -1.1, -1.3, -1.6, -1.7, -1.8, -2.4, -3.2, -3.8, -4.4], [-1.8, -1.7, -1.5, -1.6, -2, -2.3, -2.5, -2.6, -3, -3.6, -4.1, -4.7], [-2.3, -2.2, -2, -2.2, -2.6, -2.9, -3.2, -3.3, -3.4, -3.8, -4.3, -4.9], [-2.5, -2.5, -2.6, -2.8, -3.1, -3.3, -3.4, -3.6, -3.8, -4.1, -4.7, -5.4], [-2.6, -2.8, -3, -3.2, -3.4, -3.6, -3.7, -4, -4.3, -4.7, -5.2, -5.8], [-2.9, -3.2, -3.3, -3.4, -3.6, -3.9, -4.2, -4.6, -5, -5.3, -5.8, -6.2]];
const ground = (x, z) => { const u = Math.min(10.99, Math.max(0, x / 8 + 5)), v = Math.min(14.99, Math.max(0, z / 8 + 8)), i = u | 0, j = v | 0; return Math.max(.05, G + mix(mix(D[j][i], D[j][i + 1], u - i), mix(D[j + 1][i], D[j + 1][i + 1], u - i), v - j)); };
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / l, z = (q[1] - p[1]) / l; return Object.assign((u, y, d = 0) => [p[0] + x * u - z * d, y, p[1] + z * u + x * d], { l }); };
// Coursed basalt down into the slope.
function stone(f, u0, u1, y1, c = 1.3, h = .42) {
  panel(b, f, u0, u1, 0, y1, -.02, shade(basalt, .5)); const n = Math.max(1, Math.round((u1 - u0) / c / 1.5)), w = (u1 - u0) / n;
  for (let j = 0, y = y1; y > .3 && j < 14; j++, y -= h) for (let i = 0; i <= n; i++) { const o = j % 2 * w / 2, a = Math.max(u0, u0 + i * w - o), e = Math.min(u1, u0 + (i + 1) * w - o), p = f((a + e) / 2, 0); if (e - a < .15 || y < ground(p[0], p[2]) - .3) continue; panel(b, f, a + .012, e - .012, Math.max(0, y - h + .015), y - .012, .012, jitter(b, basalt, .24)); }
}

// Light window: panes with flat glazing bars and a raised sill.
function lite(f, u0, u1, y0, y1, cols, rows, d) {
  const w = (u1 - u0) / cols, h = (y1 - y0) / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const on = b.rng() < .35; panel(b, f, u0 + i * w, u0 + (i + 1) * w, y0 + j * h, y0 + (j + 1) * h, d, on ? shade(0x7d8c86, .85 + b.rng() * .4) : jitter(b, 0x4b6468, .2), on ? GLOW : 0); }
  for (let i = 0; i <= cols; i++) panel(b, f, u0 + i * w - .04, u0 + i * w + .04, y0, y1, d + .03, timber); for (let j = 1; j <= rows; j++) panel(b, f, u0, u1, y0 + j * h - .04, y0 + j * h + .04, d + .035, timber); bar(b, f, u0 - .06, u1 + .06, y0 - .06, y0 + .02, 0, .12, timber);
}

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

// Greenhouse: ten glass spans, ridges across the house, each a step up the hill.
const X0 = -25.2, X1 = -10.7, CX = (X0 + X1) / 2, W = (X1 - X0) / 2, NS = 10, S = 6.4;
const wave = (x, y, z) => .5 + .24 * Math.sin(x * .5 + z * .33) + .18 * Math.sin(x * .9 - z * .6 + y * .5) + .1 * Math.sin(y * 1.2 + z * 1.6);
const leaf = [.07, .115, .065], sky = [.23, .32, .33];
function pane(q, h) { const m = [0, 1, 2].map(k => (q[0][k] + q[2][k]) / 2), k = Math.max(0, Math.min(1, h * 1.2 + (wave(...m) - .5) * .8)), t = k * k * (3 - 2 * k), g = .93 + b.rng() * .14; addQuad(b, ...q, leaf.map((v, i) => mix(v, sky[i], t) * g), b.rng() < .14 ? GLOW : 0); }
const level = n => .5 + 5 * (n / (NS - 1)) ** 1.25;
for (let n = 0; n < NS; n++) {
  const F = G + level(n), z1 = 5.6 - n * S, z0 = z1 - S, zc = (z0 + z1) / 2, SILL = F + .7, E = F + 3.3, R = E + 1.75, H = z => mix(R, E, Math.abs(z - zc) / (S / 2));
  for (const s of BOTH) { const f = s > 0 ? wallFrame('right', X1, 0, zc) : wallFrame('left', -X0, 0, zc), U = S / 2;
    stone(f, -U, U, SILL - .08, 2.2, .6); bar(b, f, -U, U, SILL - .08, SILL, -.05, .1, conc); const c = 4, w = S / c, top = u => mix(R, E, Math.abs(u) / U);
    for (let i = 0; i < c; i++) { const a = -U + i * w, e = a + w; pane([f(a, SILL), f(e, SILL), f(e, E - 1.1), f(a, E - 1.1)], .08); pane([f(a, E - 1.1), f(e, E - 1.1), f(e, top(e)), f(a, top(a))], .4); if (i) panel(b, f, a - .03, a + .03, SILL, top(a), .04, steel); }
    for (const u of [-U, U]) bar(b, f, u - .08, u + .08, SILL, E, 0, .12, steel); panel(b, f, -U, U, E - 1.14, E - 1.06, .05, steel); for (const t of BOTH) addQuad(b, ...(t > 0 ? [f(0, R, .06), f(0, R - .16, .06), f(U, E - .16, .06), f(U, E, .06)] : [f(-U, E, .06), f(-U, E - .16, .06), f(0, R - .16, .06), f(0, R, .06)]), steel); }
  for (const s of BOTH) { const c = 8, w = (X1 - X0) / c, q = (x, t, d = 0) => [x, H(zc + s * S / 2 * t) + d, zc + s * S / 2 * t], put = (...v) => s > 0 ? v : v.reverse();
    for (let i = 0; i < c; i++) { const a = X0 + i * w, e = a + w; pane(put(q(a, 1), q(e, 1), q(e, 0), q(a, 0)), s > 0 ? .75 : 1.05); if (i) addQuad(b, ...put(q(a - .03, 1, .05), q(a + .03, 1, .05), q(a + .03, 0, .05), q(a - .03, 0, .05)), steel); }
    for (const x of [X0, X1]) addQuad(b, ...put(q(x - .07, 1, .08), q(x + .07, 1, .08), q(x + .07, 0, .08), q(x - .07, 0, .08)), steel);
    for (const a of s < 0 ? [X0 + 1, CX + .8] : []) { const v = put(q(a, .55, .55), q(a + 5.4, .55, .55), q(a + 5.4, .02, .1), q(a, .02, .1)); addQuad(b, ...v, 0x8fa19f); addQuad(b, ...[...v].reverse(), 0x5a6a69); } }   // propped ridge vents
  addBox(b, X0, X1, R - .04, R + .16, zc - .13, zc + .13, 0xc2c6c0); addBox(b, X0 - .08, X1 + .08, E - .12, E + .1, z1 - .2, z1 + .06, 0xb3b8b2);   // white ridge and gutter
  // Glass towards the lane: full on the first span, the free strip on the others; the far end closed.
  for (const g of n === NS - 1 ? [1, -1] : [1]) { const k = g > 0 ? wallFrame('front', z1) : wallFrame('back', -z0), uc = g > 0 ? CX : -CX, c = 8, w = 2 * W / c, first = n === 0 || g < 0, y0 = first ? SILL : E - (level(n) - level(n - 1)); if (first) stone(k, uc - W, uc + W, SILL - .08, 1.8, .5);
    for (let i = 0; i < c; i++) { const a = uc - W + i * w, door = n === 0 && g > 0 && (i === 3 || i === 4); if (first) { if (!door) pane([k(a, SILL), k(a + w, SILL), k(a + w, E - 1.1), k(a, E - 1.1)], .08); pane([k(a, E - 1.1), k(a + w, E - 1.1), k(a + w, E), k(a, E)], .4); bar(b, k, a - .04, a + .04, SILL, E, 0, .1, steel); } else pane([k(a, y0), k(a + w, y0), k(a + w, E), k(a, E)], .5); } if (first) panel(b, k, uc - W, uc + W, E - 1.15, E - 1.05, .1, steel); }
  if (n < 5) for (const s of BOTH) { const z = zc + (n % 2 ? .8 : -.9), x = s > 0 ? X1 + .02 : X0 - .02, y = SILL + .1, h = .9 + b.rng() * .9; for (let j = 0; j < 6; j++) { const a = -.2 + j / 5 * (Math.PI + .4), l = .55 + b.rng() * .4, e = [x + s * .015, y + h + Math.sin(a) * l * .7, z + Math.cos(a) * l], m = [x + s * .015, y + h + Math.sin(a) * l * .5 + .14, z + Math.cos(a) * l * .5], c = [x + s * .015, y + h - .06, z]; addTri(b, ...(s > 0 === Math.cos(a) < 0 ? [c, e, m] : [c, m, e]), jitter(b, 0x3b5c3a, .25)); } }
}
{ // porch of the greenhouse
  const F = G + .5, f = wallFrame('front', 8.2, CX), h = F + 2.6; for (const [s, u0, u1] of [['front', -1.9, 1.9], ['left', -1.3, 1.3], ['right', -1.3, 1.3]]) curtainWall(b, wallFrame(s, s === 'front' ? 1.3 : 1.9, CX, 6.9), u0, u1, F, h, { cols: s === 'front' ? 4 : 2, rows: 2, glass: 0x5f7a72, frame: steelDark, lit: .5 });
  addBox(b, CX - 2.2, CX + 2.2, h, h + .22, 5.6, 8.6, steel, 0, { bottom: true }); addBox(b, CX - 2.6, CX + 2.6, 0, F, 5.6, 9.6, conc); for (let i = 0; i < 6; i++) addBox(b, CX - 2, CX + 2, 0, F - (i + 1) * .16, 9.6 + i * .34, 9.94 + i * .34, shade(0x8c887e, i % 2 ? 1.05 : .95));
  bar(b, f, -1.6, 1.6, h + .22, h + .95, -.1, .3, 0x4a5a42); signText(b, f, '온실', 0, h + .34, .48, { d: .32, hex: 0xe9e3d0, gap: .5, bucket: GLOW }); }

// Learning centre. White walls over a buried base, flat roofs inside upstands.
const white = 0xc6c4bb, rimW = 0xcfcdc4, deck = 0x7d7668, green = 0x5d9179;
function block(P, F, T, roofHex, { w = .4, openings = () => [], skip = [], top = rimW, size = 2.2 } = {}) {
  P.forEach((p, i) => { if (skip.includes(i)) return; const l = edge(p, P[(i + 1) % P.length]), g = Math.max(0, Math.min(ground(...p), ground(...P[(i + 1) % P.length])) - .6);
    panel(b, l, 0, l.l, Math.min(g, F), F + .5, .02, basalt); panel(b, l, 0, l.l, F + .5, T, 0, white); for (let y = F + 2.1; y < T - 1; y += 1.75) panel(b, l, 0, l.l, y - .015, y + .015, .008, 0x99978e);
    for (const [u0, u1, y0, y1, c, r = 1] of openings(i, l.l)) { const m = l((u0 + u1) / 2, 0); if (ground(m[0], m[2]) > y0 + .2) continue; curtainWall(b, l, u0, u1, y0, y1, { cols: c, rows: r, glass: 0x4b6468, frame: dark, lit: .4, d: .03, bar: .07, depth: .08 }); bar(b, l, u0 - .08, u1 + .08, y0 - .1, y0 - .02, 0, .16, rimW); } });
  lid(P, T - .75, shade(roofHex, .9)); patches(inset(P, w + .1), T - .71, size, roofHex, .07); rim(P, T - .75, T, w, top); }
// Lens shaped house: two storeys, tall narrow windows along the bowed sides.
const LF = G - 2.7, LT = LF + 8.4, LENS = [[9.9, 30], [18, 28.8], [20.2, 25], [21.3, 20], [21.5, 14.6], [21, 9], [19.6, 2.6], [17, -3.8], [9, -1.2], [7.4, 4.6], [6.8, 10.6], [6.9, 17], [7.9, 24]];
block(LENS, LF, LT, deck, { w: 1.05, openings: (i, l) => i === 0 ? [[.9, l - .9, LF + .05, LF + 3, 6], [.9, l - .9, LF + 4.8, LF + 6.8, 6]] : i === 7 ? [[1.6, l - 1.6, LF + 4.4, LF + 6.4, 4]] : [0, 1].flatMap(k => { const c = l * (.27 + k * .46); return [[c - .75, c + .75, LF + .9, LF + 3.2, 2], [c - .75, c + .75, LF + 4.3, LF + 6.7, 2]]; }) });
{ const f = edge(LENS[0], LENS[1]), m = f.l / 2; bar(b, f, .3, f.l - .3, LF + 3.15, LF + 3.38, 0, 2.2, rimW); for (const u of [.8, f.l - .8]) { const p = f(u, 0, 1.9); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: 0, y1: LF + 3.15, r0: .12, r1: .12, sides: 8, hex: steelDark, capTop: false }); }
  for (const s of BOTH) { bar(b, f, m + s * .66 - .6, m + s * .66 + .6, LF + .05, LF + 2.4, .06, .16, dark); panel(b, f, m + s * .66 - .5, m + s * .66 + .5, LF + .15, LF + 2.3, .17, 0x8fa39c, GLOW); }
  signText(b, f, '자연생태체험학습관', m, LF + 3.86, .64, { d: .12, hex: 0x3a4a3a, gap: .1, w: .13 }); bar(b, f, -.3, f.l + .3, 0, LF, 0, 3.2, conc); for (let i = 0; i < 4; i++) bar(b, f, .8, f.l - .8, 0, LF - (i + 1) * .15, 3.2 + i * .36, 3.56 + i * .36, shade(0x8c887e, i % 2 ? 1.05 : .95)); }
// Long wing: a green coated lane end, the higher main part and a round cornered stair block.
const WF = G - 3.9, NT = WF + 5, MF = G - 2.4, MT = MF + 7.4;
block([[27.6, 45.4], [39.2, 43.6], [36.9, 26.4], [25.9, 27.8]], WF, NT, green, { w: .3, skip: [2], openings: (i, l) => i === 0 ? [[1, 4.6, WF + .9, WF + 3, 3], [5.6, 7.6, WF + .05, WF + 2.6, 2], [8.4, l - .9, WF + .9, WF + 3, 2]] : [0, 1, 2].map(k => [1.6 + k * l / 3.1, 4.9 + k * l / 3.1, WF + 1, WF + 3, 3]) });
block([[25.9, 27.8], [36.9, 26.4], [32.9, -11.6], [22, -10]], MF, MT, deck, { w: .32, size: 2.6, openings: (i, l) => i === 0 ? [[1.4, 5, MF + 4.4, MF + 6, 3], [6.4, 9.8, MF + 4.4, MF + 6, 3]] : i === 2 ? [[2, 5, MF + 4.3, MF + 6, 3], [6.4, 9, MF + 4.3, MF + 6, 2]] : [0, 1, 2, 3, 4, 5].flatMap(k => { const a = 1.3 + k * (l - 2) / 6, e = a + 4.2; return [[a, e, MF + .9, MF + 2.9, 3], [a, e, MF + 4.3, MF + 6.1, 3]]; }) });
block([[30.6, 22.2], [32, 23], [37.4, 22.6], [38.4, 21.4], [38.1, 17.2], [36.9, 16.2], [31.2, 16.6], [30.3, 17.8]], MF - .4, MT + 1.5, 0x8a8474, { w: .5, size: 1.6, openings: (i, l) => i === 3 ? [[.9, l - .9, MF + .6, MT, 2, 4]] : [] });
{ const f = edge([28.4, 48.2], [39.4, 46.4]); bar(b, f, 0, f.l, WF + 2.9, WF + 3.1, -2.7, 0, 0x9aa09a); for (const u of [.4, f.l - .4]) { const p = f(u, 0, -.3); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: 0, y1: WF + 2.9, r0: .1, r1: .1, sides: 8, hex: steelDark, capTop: false }); }
  for (const [x, z, s] of [[29.2, 4, 1.5], [28.6, -2.4, 1.2], [31.6, 9.6, 1.3]]) { addBox(b, x - s, x + s, MT - .74, MT + .15, z - .7, z + .7, 0xa9aaa4); addQuad(b, [x - s + .15, MT, z + .71], [x + s - .15, MT, z + .71], [x + s - .15, MT - .6, z + .71].map((v, i) => i === 1 ? MT + .06 : v), [x - s + .15, MT + .06, z + .71], 0x62676a); } }
// Low links between the two, with open wells.
for (const [z0, z1, T] of [[15.4, 22.6, LF + 4.2], [3.6, 9, LF + 4.6], [-3.2, -.4, LF + 4.6]]) { const e = z => 25.9 - (27.8 - z) * .103, w = z => z > 10 ? 21.3 : z > 0 ? 20 : 17.6; block([[w(z1), z1], [e(z1), z1], [e(z0), z0], [w(z0), z0]], LF + .3, T, 0x8d8878, { w: .28, size: 1.7, skip: [1, 3], openings: (i, l) => i === 0 && z1 > 20 ? [[.5, l - .5, LF + .4, T - 1, 3]] : [] }); }

// Name board at the lane: dark panel, white letters, log rail beside it.
{ const x = -2, z = 45, y = ground(x, z), f = wallFrame('front', z, x), k = (u, v, d = 0) => [x - u, v, z - d]; for (const s of BOTH) addBox(b, x + s * 1.95 - .08, x + s * 1.95 + .08, Math.max(0, y - .5), y + 3.1, z - .08, z + .08, 0x3a2f29); bar(b, f, -1.87, 1.87, y + 1.5, y + 3, -.06, .06, 0x2e2826); panel(b, k, -1.87, 1.87, y + 1.5, y + 3, .06, 0x2e2826);
  signText(b, f, '한라수목원', 0, y + 1.95, .56, { d: .075, hex: 0xd8d6cc, w: .12 });
  for (let i = 0; i < 6; i++) { const a = x - 6.6 + i * 1.7 + (i > 2 ? 5 : 0), p = ground(a, z + .7); addPolyFrustum(b, { cx: a, cz: z + .7, y0: Math.max(0, p - .4), y1: p + 1.05, r0: .11, r1: .1, sides: 7, hex: 0x5b4030 }); if (i % 3 < 2) for (const h of [.35, .85]) { const n = a + 1.7; addStrut(b, [a, p + h, z + .7], [n, ground(n, z + .7) + h, z + .7], .055, 0x5b4030); } } }
for (let i = 0; i < 11; i++) { const t = i / 10, x = mix(-8.5, CX, t), z = mix(27, 12.8, t), q = (u, v) => [x + u, ground(x + u, z + v) + .06, z + v]; addQuad(b, q(-.75, .7), q(.75, .7), q(.75, -.7), q(-.75, -.7), jitter(b, 0x7a766c, .13)); }
for (const [x, z, r] of [[-7, 9, .9], [-5.6, 6.5, .7], [5, 27.5, .9], [-6, 43.5, .6], [2.4, 43.4, .6], [20, 33, .8]]) addBlob(b, { x, y: ground(x, z) + r * .55, z, rx: r, ry: r * .8, rz: r, midHex: 0x3a4f30, sunHex: 0x5d7040, seed: 60 + x, sub: 1 });
await finishModel(b, id, { fine: 1, quantum: .002 });
