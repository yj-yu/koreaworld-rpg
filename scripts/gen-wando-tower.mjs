// Wando Tower on Dongmangsan: 76 m to the tip, viewing floor at 51.4 m, a round
// two storey hall under a pale green walk-on roof. From the satellite picture:
// hall roof 39 m wide, round terrace with a wider forecourt to the north-west,
// curved stair up the north-east side, a white head 24.6 m wide whose open top
// shows three spokes over a green floor, a white shaft with side columns.
// Heights and floors are published; glazing, columns, soffit, fittings and the
// side on which the doors stand are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(760, [.6, .52, .38]), id = 'wando-tower', B = 15, F = B - .2, T = F + 8.8, RY = -2.1;
const WHITE = 0xc7c5bd, GLASS = 0x3f5a6b, STEEL = 0x868d92, STONE = 0x8f897e;
const mix = (a, c, t) => a + (c - a) * t, TAU = Math.PI * 2;
// Curved wall frame: u in metres along the arc from angle a0 (0 = front, + = right), R may follow height.
const arc = (cx, cz, R, a0 = 0) => { const r = typeof R === 'function' ? R : () => R, k = typeof R === 'function' ? R(0) : R; return (u, y, d = 0) => { const a = a0 + u / k, q = r(y) + d; return [cx + Math.sin(a) * q, y, cz + Math.cos(a) * q]; }; };
// Turned surface through profile points [radius, height, colour, bucket].
function lathe(cx, cz, prof, n, pick) { for (let j = 1; j < prof.length; j++) { const [r0, y0] = prof[j - 1], [r1, y1, hex, k = 0] = prof[j]; for (let i = 0; i < n; i++) { const p = (r, y, m) => [cx + Math.sin(m / n * TAU) * r, y, cz + Math.cos(m / n * TAU) * r], h = pick ? pick(j, i, hex) : hex; if (h == null) continue; if (r1 < .01) addTri(b, p(r0, y0, i), p(r0, y0, i + 1), p(0, y1, 0), h, k); else if (r0 < .01) addTri(b, p(0, y0, 0), p(r1, y1, i + 1), p(r1, y1, i), h, k); else addQuad(b, p(r0, y0, i), p(r0, y0, i + 1), p(r1, y1, i + 1), p(r1, y1, i), h, k); } } }

const W = a => a - RY; // compass-fixed azimuth (0 south, + east) to model azimuth
const polar = (r, y, a) => [Math.sin(a) * r, y, Math.cos(a) * r];
const GREEN = 0x82a898, n = 48;
// Terrace on a stone retaining wall, wider toward the north-west forecourt.
const rim = a => { let w = a + RY; while (w > 0) w -= TAU; while (w < -TAU) w += TAU; const t = (w + 3) / 1.7; return 25.6 + (t > 0 && t < 1 ? 6.5 * Math.sin(t * Math.PI) ** .7 : 0); };
for (let i = 0; i < n; i++) { const a = i / n * TAU, c = (i + 1) / n * TAU, A = rim(a), C = rim(c);
  for (let j = 0; j < 3; j++) { const y = F - j * 5, z = F - (j + 1) * 5, k = 1 + j * .006, m = 1 + (j + 1) * .006; addQuad(b, polar(A * m, Math.max(0, z), a), polar(C * m, Math.max(0, z), c), polar(C * k, y, c), polar(A * k, y, a), jitter(b, STONE, .1)); }
  addQuad(b, polar(17, F, a), polar(A, F, a), polar(C, F, c), polar(17, F, c), jitter(b, i % 2 ? 0xa99d86 : 0xa0957f, .04));
  for (const [r0, r1, f] of [[0, 0, 1], [-.28, -.28, 0]]) { const q = [polar(A + r0, F - .1, a), polar(C + r1, F - .1, c), polar(C + r1, F + .45, c), polar(A + r0, F + .45, a)]; addQuad(b, ...(f ? q : q.reverse()), WHITE); } addQuad(b, polar(A, F + .45, a), polar(C, F + .45, c), polar(C - .28, F + .45, c), polar(A - .28, F + .45, a), shade(WHITE, 1.05));
  if (i % 2) addStrut(b, polar(A - .14, F + .4, a), polar(A - .14, F + 1.15, a), .03, STEEL); addStrut(b, polar(A - .14, F + 1.15, a), polar(C - .14, F + 1.15, c), .035, STEEL); }
addPolyFrustum(b, { cx: 0, cz: 0, y0: 0, y1: 1, r0: 12, r1: 12, sides: 16, hex: STONE });
// Hall: set back glass in two storeys, round columns, white eaves, green roof.
{ const R = 17.2, L = R * Math.PI, f = arc(0, 0, R); curtainWall(b, f, -L, L, F, F + 4.1, { cols: 24, rows: 1, glass: GLASS, frame: STEEL, lit: .45, depth: .08 }); bar(b, f, -L, L, F + 4.1, F + 4.9, 0, .02, 0xaaa79f);
  for (let i = 0; i < n; i++) { const a = i / n * TAU, c = (i + 1) / n * TAU, m = (a + c) / 2, lit = b.rng() < .4; for (const [y, z, d, h, g] of [[F + 4.1, F + 4.9, .35, 0xb5b2a9, 0], [F + 4.9, T, 0, lit ? shade(HUE.glassPale, .9) : jitter(b, GLASS, .15), lit ? GLOW : 0]]) addQuad(b, polar(R + d, y, a), polar(R + d, y, c), polar(R + d, z, c), polar(R + d, z, a), h, g); if (i % 2) addStrut(b, polar(R + .04, F + 4.9, a), polar(R + .04, T, a), .06, STEEL);
    addQuad(b, polar(19.4, T, a), polar(19.4, T, c), polar(19.5, T + .85, c), polar(19.5, T + .85, a), WHITE); addQuad(b, polar(R, T, a), polar(R, T, c), polar(19.4, T, c), polar(19.4, T, a), 0x8f8c84); addQuad(b, polar(19.5, T + .85, a), polar(19.5, T + .85, c), polar(19.15, T + .85, c), polar(19.15, T + .85, a), shade(WHITE, 1.05));
    addQuad(b, polar(11, T + .7, a), polar(19.15, T + .7, a), polar(19.15, T + .7, c), polar(11, T + .7, c), jitter(b, GREEN, .05)); if (i % 2) addQuad(b, polar(0, T + .7, a - TAU / n), polar(11, T + .7, a - TAU / n), polar(11, T + .7, a), polar(11, T + .7, c), jitter(b, GREEN, .05));
    if (i % 2) addStrut(b, polar(19.3, T + .8, a), polar(19.3, T + 1.8, a), .03, STEEL); for (const h of [1.8]) addStrut(b, polar(19.3, T + h, a), polar(19.3, T + h, c), h > 1.5 ? .035 : .02, STEEL);
    if (i % 3 === 1 && Math.abs(Math.sin(m / 2)) > .15) addPolyFrustum(b, { cx: Math.sin(a) * 18.7, cz: Math.cos(a) * 18.7, y0: F, y1: T, r0: .25, r1: .25, sides: 8, hex: WHITE, capTop: false }); } }
{ // Doors, canopy and name toward the forecourt
  const f = arc(0, 0, 17.3); bar(b, wallFrame('front', 17.3), -4.6, 4.6, F + 3.4, F + 3.75, -.6, 3.6, WHITE); for (const s of BOTH) addPolyFrustum(b, { cx: s * 4, cz: 20.4, y0: F, y1: F + 3.4, r0: .16, r1: .16, sides: 8, hex: STEEL, capTop: false }); for (const u of [-2.6, -.88, .88]) { panel(b, f, u, u + 1.7, F + .05, F + 2.7, .12, 0x93aab0, GLOW); bar(b, f, u + .8, u + .9, F + .05, F + 2.7, .1, .17, STEEL); }
  bar(b, wallFrame('front', 20.9), -3.3, 3.3, F + 3.75, F + 5.05, -.1, .05, 0x35505f); signText(b, wallFrame('front', 20.9), '완도타워', 0, F + 3.95, .9, { d: .08, hex: 0xe9e4d2, bucket: GLOW, gap: .3 }); }
{ // Curved stair from the terrace to the roof, east round to the north
  const a0 = W(1.73), a1 = W(2.89), k = 16, r0 = 19.9, r1 = 22.4, at = (r, i, up) => polar(r + (i / k) * .6, mix(F, T + .7, i / k) + up, mix(a0, a1, i / k)); for (let i = 0; i < k; i++) { const up = (T + .7 - F) / k, h = i % 2 ? 0xa39c8e : 0x968f82; addQuad(b, at(r0, i, up), at(r1, i, up), polar(r1 + (i + 1) / k * .6, at(0, i, up)[1], mix(a0, a1, (i + 1) / k)), polar(r0 + (i + 1) / k * .6, at(0, i, up)[1], mix(a0, a1, (i + 1) / k)), h); addQuad(b, at(r0, i, 0), at(r1, i, 0), at(r1, i, up), at(r0, i, up), shade(h, .8));
    for (const [r, o] of [[r0, -1], [r1, 1]]) for (const [d, s] of [[.09, 1], [-.09, -1]]) { const q = [at(r + d * o, i, -.55), at(r + d * o, i + 1, -.55), at(r + d * o, i + 1, 1.15), at(r + d * o, i, 1.15)]; addQuad(b, ...(o * s > 0 ? q : q.reverse()), WHITE); }
    for (const r of [r0, r1]) addQuad(b, at(r - .09, i, 1.15), at(r + .09, i, 1.15), at(r + .09, i + 1, 1.15), at(r - .09, i + 1, 1.15), shade(WHITE, 1.06)); addQuad(b, at(r0, i, -.55), at(r0, i + 1, -.55), at(r1, i + 1, -.55), at(r1, i, -.55), 0x8f8c84); if (i % 5 === 3) { const p = at(21.2, i, -.5); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: F, y1: p[1], r0: .22, r1: .22, sides: 8, hex: WHITE, capTop: false }); } }
  const p = polar(20.9, 0, W(2.98)); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: T + .5, y1: T + .7, r0: 1.9, r1: 1.9, sides: 10, hex: GREEN, capBot: true }); }
{ // Solar canopy on the forecourt and a ticket hut by the stair
  const c = polar(28.6, 0, W(-2.45)), a = W(-2.45), q = (u, v, y) => [c[0] + Math.cos(a) * u + Math.sin(a) * v, y, c[2] - Math.sin(a) * u + Math.cos(a) * v]; const z = [q(-3.4, 2, F + 2.6), q(3.4, 2, F + 2.6), q(3.4, -2.2, F + 3.6), q(-3.4, -2.2, F + 3.6)]; addQuad(b, ...z, WHITE); addQuad(b, ...[...z].reverse(), 0x8f959a); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const P = (u, v) => q(-3.2 + u * 1.6, 1.85 - v * 1.95, F + 2.67 + v * .465); addQuad(b, P(i + .04, j + .04), P(i + .96, j + .04), P(i + .96, j + .96), P(i + .04, j + .96), jitter(b, 0x2f4a78, .15)); } for (const [u, v, h] of [[-3, 1.7, 2.6], [3, 1.7, 2.6], [-3, -1.9, 3.5], [3, -1.9, 3.5]]) addStrut(b, q(u, v, F), q(u, v, F + h), .08, STEEL); }
for (const [r, a] of [[24, -1.3], [25.5, -1.75], [26, -2.1], [23.6, 3.05]]) { const p = polar(r, F, W(a)), t = W(a), q = (u, v, y) => [p[0] + Math.cos(t) * u + Math.sin(t) * v, F + y, p[2] - Math.sin(t) * u + Math.cos(t) * v]; addQuad(b, q(-.9, .22, .45), q(.9, .22, .45), q(.9, -.22, .45), q(-.9, -.22, .45), 0x7f6448); for (const u of [-.7, .7]) for (const s of BOTH) { const w = [q(u - .06, .2 * s, 0), q(u + .06, .2 * s, 0), q(u + .06, .2 * s, .44), q(u - .06, .2 * s, .44)]; addQuad(b, ...(s > 0 ? w : w.reverse()), 0x8b857a); } }
// Shaft: white core with slits, three free side columns under the three spokes.
const V = F + 51.4, SP = [W(-.81), W(.91), W(Math.PI)], core = y => mix(2.75, 2.35, (y - T) / (V - T));
lathe(0, 0, [[3.6, T + .7], [3.2, T + 1.6, WHITE], ...Array.from({ length: 10 }, (_, i) => { const y = mix(T + 1.6, V - 5, (i + 1) / 10); return [core(y), y, shade(WHITE, i % 2 ? .96 : 1.03)]; })], 20);
for (const a of SP) { const f = (y, s, d) => { const r = core(y) + d + 1.9 * Math.max(0, (y - V + 14) / 14) ** 2, q = [Math.sin(a) * r + Math.cos(a) * s * .55, y, Math.cos(a) * r - Math.sin(a) * s * .55]; return q; }, ys = [T + .7, T + 10, T + 20, V - 14, V - 9, V - 5, V - 3]; for (let i = 0; i < 6; i++) { const [y, z] = [ys[i], ys[i + 1]], e = 1.9, g = .8; addQuad(b, f(y, -1, e), f(y, 1, e), f(z, 1, e), f(z, -1, e), WHITE); addQuad(b, f(y, 1, g), f(y, -1, g), f(z, -1, g), f(z, 1, g), 0x9c9a94); addQuad(b, f(y, 1, e), f(y, 1, g), f(z, 1, g), f(z, 1, e), 0xb3b1aa); addQuad(b, f(y, -1, g), f(y, -1, e), f(z, -1, e), f(z, -1, g), 0xb3b1aa); }
  for (let k = 0; k < 3; k++) { const y = T + 7 + k * 11, o = r => [Math.sin(a) * r, y, Math.cos(a) * r]; addStrut(b, o(2.4), o(core(y) + 1), .22, 0xb3b1aa); } }
for (const a of SP) for (let k = 0; k < 9; k++) { const g = arc(0, 0, y => y > 1 ? core(y) : 2.5, a + TAU / 6); panel(b, g, -.3, .3, T + 3 + k * 4, T + 6 + k * 4, .06, 0x4a5a64, k % 3 ? 0 : GLOW); }
// Head: wide white dish, glazed viewing floor, broad rim, sunken open top.
const X = 12.3, D = 30; lathe(0, 0, [[core(V - 5), V - 5], [4.6, V - 4.2, 0xaeaca5], [8.6, V - 2.5, 0xb5b3ac], [11.4, V - .9, WHITE], [11.9, V, shade(WHITE, 1.05)], [11.2, V + .25, STEEL]], D);
{ const f = arc(0, 0, 11.2), L = 11.2 * Math.PI; curtainWall(b, f, -L, L, V + .25, V + 3.3, { cols: D, rows: 1, glass: 0x3d6076, frame: 0xa9adad, lit: .5, depth: .09 }); }
lathe(0, 0, [[11.2, V + 3.3], [12.1, V + 3.4, 0x9d9b95], [X, V + 3.9, WHITE], [X, V + 4.7, shade(WHITE, 1.05)], [11.6, V + 5.2, shade(WHITE, 1.08)], [7.9, V + 5.4, 0xcfcdc6], [7.7, V + 3.7, 0xa9a7a0], [2, V + 3.7, 0x6f8c72]], D, (j, i, h) => { if (j < 7) return h; const a = (i + .5) / D * TAU, near = SP.map(s => Math.abs(Math.atan2(Math.sin(a - s), Math.cos(a - s)))), south = Math.cos(a + RY); return Math.min(...near) < .45 || south > .55 ? jitter(b, 0x7f9c80, .07) : 0x343c40; });
handrail(b, Array.from({ length: 16 }, (_, i) => polar(11.4, V + 5.2, i / 15 * TAU)), { h: 1, step: 4, hex: STEEL, rails: 1 });
for (const a of SP) { const w = .8, o = (r, s, y) => [Math.sin(a) * r + Math.cos(a) * s * w, y, Math.cos(a) * r - Math.sin(a) * s * w], y = V + 5.5; addQuad(b, o(1, -1, y + .8), o(8.2, -1, y), o(8.2, 1, y), o(1, 1, y + .8), shade(WHITE, 1.06)); for (const s of BOTH) { const q = [o(1, s, V + 3.7), o(8.2, s, V + 3.7), o(8.2, s, y), o(1, s, y + .8)]; addQuad(b, ...(s > 0 ? q.reverse() : q), 0xb5b3ac); } }
lathe(0, 0, [[2, V + 3.7], [1.9, V + 6.6, WHITE], [1.1, V + 7.6, WHITE], [.7, V + 9, 0xa8a69f]], 14);
{ const y0 = V + 8.8, y1 = F + 76, r = y => mix(.62, .08, (y - y0) / (y1 - y0)), m = 5; for (let i = 0; i < m; i++) { const a = mix(y0, y1, i / m), c = mix(y0, y1, (i + 1) / m); addPolyFrustum(b, { y0: a, y1: c, r0: r(a), r1: r(c), sides: 8, hex: shade(WHITE, i % 2 ? .9 : 1.04), capTop: i === m - 1 }); if (i) addPolyFrustum(b, { y0: a - .1, y1: a + .1, r0: r(a) + .25, r1: r(a) + .25, sides: 8, hex: STEEL, capBot: true }); } }
await finishModel(b, id, { quantum: .004, fine: 1 });
