// Gunsan Port coastal passenger terminal, Soryong-dong, beside the
// international terminal (Imhae-ro 378-14). The 54.4 by 19.8 m outline with a
// porch on the land side is the mapped one. The roof follows the satellite
// picture: two flat white wings and between them one white barrel vault, 18 m
// wide, that runs from the forecourt to the quay and stands above both wings.
// Storey heights, the glazed vault ends, wall cladding, gates and fittings are
// estimated; no photograph of the front was found.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const id = 'ferry-gunsan-coastal', b = startModel(378, [.62, .54, .4]);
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

const G = .8, F = G + .3, U = 27.2, V = 9.9, V0 = -7.7, V1 = 10, EA = F + 7.6, SP = F + 8.3, RISE = 3.6;   // vault from V0 to V1, wing roof, vault spring, rise
const white = 0xc6c9c7, pale = 0xa3a9aa, frame = 0x66747a, glass = 0x46636f, blue = 0x2f5f86, sky = 0xc3cbcd, stone = 0x8c867c, beige = 0xa1927b, dark = 0x353e42, C = (V0 + V1) / 2, HW = (V1 - V0) / 2;
const [L, f0] = run([-U, V], [U, V]), r0 = run([U, -V], [-U, -V])[1], f = (x, y, d = 0) => f0(x + U, y, d), r = (x, y, d = 0) => r0(U + x, y, d);   // r: x runs west
const arch = x => SP + RISE * Math.sqrt(Math.max(0, 1 - ((x - C) / (HW + .35)) ** 2 * .93)) - .95;
// Floor, forecourt and quay walk.
addBox(b, -U - .15, U + .15, 0, F - .02, -V - .15, V + .15, stone);
addBox(b, -U - 1, U + 1, 0, G + .03, V, V + 6.4, beige); for (let i = 0; i < 19; i++) for (let j = 0; j < 2; j++) panel(b, (u, y) => [u, G + .045, V + 6.3 - y], -U - .9 + i * 2.96, -U + 2 + i * 2.96, j * 3.1 + .03, j * 3.1 + 3.07, 0, jitter(b, beige, .07));
addBox(b, -U, U, G + .03, G + .06, V + 4.9, V + 5.2, 0x9f843f); addBox(b, -U - 1, U + 1, 0, G + .03, -V - 5.5, -V, 0x85827a);
// Wings: white panels, a stone base and two window ribbons on both long sides.
for (const [g, s] of [[f, 1], [r, -1]]) for (const [x0, x1] of [[-U, V0 - .45], [V1 + .45, U]]) {
  const a = s > 0 ? x0 : -x1, c = s > 0 ? x1 : -x0, n = Math.round((c - a) / 1.65), w = (c - a) / n;
  panel(b, g, a, c, 0, F + .75, .04, stone); panel(b, g, a, c, F + .75, EA + .9, 0, white);
  for (let i = 0; i < n; i++) for (const [y0, y1] of [[F + 3.05, F + 4.9], [F + 6.95, EA + .9]]) panel(b, g, a + i * w + .012, a + (i + 1) * w - .012, y0 + .012, y1 - .012, .02, jitter(b, white, .035));
  if (s > 0) { glaze(g, a + .3, c - .3, F + .75, F + 3.05, n, 1, { lit: .4, post: 3 }); } else panel(b, g, a, c, F + .75, F + 3.05, .01, pale);
  glaze(g, a + .3, c - .3, F + 4.9, F + 6.95, n, 1, { lit: .25, post: 3 });
  for (const y of [F + 3.05, F + 6.95]) bar(b, g, a, c, y, y + .09, 0, .75, pale); bar(b, g, a, c, F + 4.62, F + 4.78, 0, .1, blue);
  bar(b, g, a - .05, c + .05, EA + .9, EA + 1.08, -.4, .22, 0xd0d2cf);
  for (const u of [a + .2, c - .2]) bar(b, g, u - .2, u + .2, F, EA + .9, 0, .3, white);
}
// Flat white wing roofs with low ribs and a clerestory step up to the vault.
for (const [x0, x1] of [[-U, V0], [V1, U]]) {
  addBox(b, x0, x1, EA, EA + .45, -V, V, 0xbfc4c3); for (let x = x0 + 1.6; x < x1 - .6; x += 1.95) addBox(b, x - .04, x + .04, EA + .45, EA + .53, -V + .3, V - .3, 0xa8afaf);
  for (const s of BOTH) addBox(b, x0, x1, EA + .45, EA + .9, s * (V - .13) - .13, s * (V - .13) + .13, white);
}
for (const s of BOTH) { const x = s * U; addBox(b, x - .14, x + .14, EA + .45, EA + 1.05, -V, V, white); }
for (const [p, q] of [[[V0, -V], [V0, V]], [[V1, V], [V1, -V]]]) { const [l, g] = run(p, q); glaze(g, .3, l - .3, EA + .45, SP + .55, 12, 1, { lit: .2, d: .02 }); }
// Barrel vault: ribbed white sheet with deep bright verges at both ends.
{ const N = 16, X = i => C - (HW + .55) * Math.cos(Math.PI * (.075 + .85 * i / N)) / Math.cos(Math.PI * .075), Y = i => SP + RISE * (Math.sin(Math.PI * (.075 + .85 * i / N)) - Math.sin(Math.PI * .075)) / (1 - Math.sin(Math.PI * .075)) + .25, z1 = V + .75, z0 = -V - .65;
  for (let i = 0; i < N; i++) { const [a, c, ya, yc] = [X(i), X(i + 1), Y(i), Y(i + 1)]; for (let j = 0; j < 4; j++) { const p = z0 + (z1 - z0) * j / 4, q = z0 + (z1 - z0) * (j + 1) / 4; addQuad(b, [a, ya, q], [c, yc, q], [c, yc, p], [a, ya, p], jitter(b, sky, .02)); }
    addQuad(b, [c, yc - .4, z1], [a, ya - .4, z1], [a, ya - .4, z0], [c, yc - .4, z0], 0xb1b5b3); addQuad(b, [a, ya - .42, z1], [c, yc - .42, z1], [c, yc + .04, z1], [a, ya + .04, z1], 0xd2d4d1); addQuad(b, [c, yc - .42, z0], [a, ya - .42, z0], [a, ya + .04, z0], [c, yc + .04, z0], 0xd2d4d1);
    if (i) addQuad(b, [a - .04, ya + .035, z1], [a + .04, ya + .035, z1], [a + .04, ya + .035, z0], [a - .04, ya + .035, z0], 0x9ba4a6); }
  for (const s of BOTH) { const i = s < 0 ? 0 : N, x = X(i), q = [[x, Y(i) - .42, z1], [x, Y(i) - .42, z0], [x, Y(i) + .04, z0], [x, Y(i) + .04, z1]]; addQuad(b, ...(s > 0 ? q : q.reverse()), 0xc9ccca); }
  const top = x => { for (let i = 0; i < N; i++) if (x <= X(i + 1)) return Y(i) + (Y(i + 1) - Y(i)) * Math.max(0, x - X(i)) / (X(i + 1) - X(i)) - .4; return Y(N) - .4; };
  // Glazed ends: panes follow the curve, white posts carry the verge.
  for (const [g, s] of [[f, 1], [r, -1]]) { const n = 12, w = (V1 - V0) / n, a0 = s > 0 ? V0 : -V1, H = u => top(s * u), rows = [F + 3.1, F + 5.2, F + 7.3, 99];
    for (let i = 0; i < n; i++) { const a = a0 + i * w, c = a + w; let y = F; for (const t of rows) { const ta = Math.min(t, H(a)), tc = Math.min(t, H(c)), on = b.rng() < .35; if (Math.max(ta, tc) > y + .02) addQuad(b, g(a, Math.min(y, ta), .02), g(c, Math.min(y, tc), .02), g(c, tc, .02), g(a, ta, .02), on ? shade(HUE.glassPale, .62 + b.rng() * .28) : jitter(b, glass, .1), on ? GLOW : 0); y = t; } }
    for (let i = 0; i <= n; i++) { const u = a0 + i * w; if (i % 3 === 0) bar(b, g, u - .16, u + .16, F, H(u), .02, .5, white); else bar(b, g, u - .04, u + .04, F, H(u), .02, .14, frame); }
    for (const y of [F + 3.1, F + 5.2, F + 7.3, F + 9.4]) { let a = a0, c = a0 + V1 - V0; while (H(a) < y && a < c) a += .3; while (H(c) < y && c > a) c -= .3; bar(b, g, a, c, y - .06, y + .06, .02, y < F + 4 ? .34 : .16, y < F + 4 ? white : frame); } }
  for (const [g, u, y, t] of [[f, C, F + 7.42, '군산항 연안여객선터미널']]) { bar(b, g, u - 7.3, u + 7.3, y - .1, y + 1.2, .5, .72, blue); signText(b, g, t, u, y + .13, .84, { d: .74, bucket: GLOW, gap: .24, hex: 0xe9e8e0 }); }
  for (const [x, z] of [[1, -4], [1.2, 3.5]]) { addPolyFrustum(b, { cx: x, cz: z, y0: top(x) + .3, y1: top(x) + .95, r0: .35, r1: .35, sides: 10, hex: pale }); addPolyFrustum(b, { cx: x, cz: z, y0: top(x) + .95, y1: top(x) + 1.15, r0: .5, r1: .12, sides: 10, hex: white }); } }
// Porch on the mapped projection.
{ const x0 = -4.75, x1 = 4.05, z = V + 4, y = F + 3.35, m = (x0 + x1) / 2; addBox(b, x0 - .7, x1 + .7, 0, F - .01, V, z + .9, 0x96928a); addBox(b, x0 - 1, x1 + 1, 0, G + .17, V, z + 1.25, 0x8b877e); addBox(b, x0 - .8, x1 + .8, y, y + .42, V, z + .9, white, 0, { bottom: true }); addBox(b, x0 - .83, x1 + .83, y + .3, y + .38, V, z + .94, blue); addBox(b, x0 - .5, x1 + .5, y + .42, y + .46, V + .1, z + .6, 0x6f7a72);
  for (const x of [x0, x1]) { addBox(b, x - .24, x + .24, 0, y, z, z + .48, white); addBox(b, x - .27, x + .27, G, F + .5, z - .03, z + .51, stone); }
  const [l, g] = run([x0, V + 2.4], [x1, V + 2.4]); glaze(g, 0, l, F, y, 8, 1, { lit: .6, post: 4 }); for (const u of [2.1, l - 2.1]) doors(g, u, F, .06, 3); for (const [p, q] of [[[x0, V], [x0, V + 2.4]], [[x1, V + 2.4], [x1, V]]]) { const [e, h] = run(p, q); glaze(h, 0, e, F, y, 2, 1, { lit: .5 }); }
  signText(b, (u, h, d = 0) => [m + u, h, z + .94 + d], '여객선 타는 곳', 0, y + .06, .2, { d: .01, hex: 0x2f4a5e, gap: .3 }); for (let k = 0; k < 4; k++) addBox(b, x0 + .8 + k * 2.2, x0 + 1.3 + k * 2.2, y - .04, y + .01, V + 3.1, V + 3.4, 0xffeccb, GLOW, { bottom: true }); }
// Ends of the wings.
for (const [p, q] of [[[U, V], [U, -V]], [[-U, -V], [-U, V]]]) { const [l, g] = run(p, q); panel(b, g, 0, l, 0, F + .75, .04, stone); const n = 12, w = l / n; for (let i = 0; i < n; i++) for (const [y0, y1] of [[F + .75, F + 3.05], [F + 3.05, F + 4.9], [F + 4.9, F + 6.95], [F + 6.95, EA + .9]]) panel(b, g, i * w + .012, (i + 1) * w - .012, y0 + .012, y1 - .012, .02, jitter(b, white, .035)); panel(b, g, 0, l, F + .75, EA + .9, 0, pale);
  for (const u of [3.2, 9.9, 16.6]) { glaze(g, u - 1.6, u + 1.6, F + 4.9, F + 6.95, 3, 1, { lit: .3, d: .05 }); if (u !== 9.9) glaze(g, u - 1.6, u + 1.6, F + .95, F + 3, 3, 1, { lit: .3, d: .05 }); } bar(b, g, 9.1, 10.7, F, F + 2.35, .04, .16, frame); panel(b, g, 9.2, 10.6, F + .05, F + 2.25, .17, 0x6d7a7e); bar(b, g, 8.6, 11.2, F + 2.7, F + 2.82, .04, 1.1, white); bar(b, g, 0, l, F + 4.62, F + 4.78, 0, .1, blue); for (const u of [.4, l - .4]) bar(b, g, u - .05, u + .05, F, EA + .4, .03, .14, pale); }
// Quay side: gates under a long canopy.
for (const [u, t] of [[-22, '도착'], [-14.5, '개야도'], [-1.15, '선유도'], [14.5, '연도'], [22, '어청도']]) { doors(r, u, F, .04, 3); bar(b, r, u - 1.9, u + 1.9, F + 2.68, F + 3.24, .05, .24, blue); signText(b, r, t, u, F + 2.78, .36, { d: .26, bucket: GLOW, gap: .4, hex: 0xefeade }); }
for (const u of [-18.2, -10.6, 10.6, 18.2]) if (Math.abs(u) > 10) glaze(r, u - 1.4, u + 1.4, F + .95, F + 2.7, 2, 1, { lit: .4, d: .04 });
addBox(b, -U, U, 0, F - .01, -V - 1.6, -V, 0x918e86);
{ const y = F + 3.55; addBox(b, -U, U, y, y + .2, -V - 4, -V, white, 0, { bottom: true }); addBox(b, -U - .03, U + .03, y + .06, y + .14, -V - 4.04, -V, blue); for (let i = 0; i <= 9; i++) { const x = -U + .4 + i * (2 * U - .8) / 9; post(x, -V - 3.4, 0, y, .11, white); addStrut(b, [x, y - .8, -V - 3.4], [x, y + .02, -V - 2.3], .05, white); if (i < 9) addBox(b, x + 2, x + 4, y - .035, y + .005, -V - 2.2, -V - 2, 0xffeccb, GLOW, { bottom: true }); } }
handrail(b, [[-U + .3, G, -V - 5.3], [-8, G, -V - 5.3]], { h: 1.05, step: 2.2 }); handrail(b, [[8, G, -V - 5.3], [U - .3, G, -V - 5.3]], { h: 1.05, step: 2.2 });
// Forecourt fittings.
for (const x of [-22, -14, 11, 19.5]) { addBox(b, x - 1.9, x + 1.9, G, G + .5, V + 1.3, V + 2.3, 0x7f7a71); addBox(b, x - 1.75, x + 1.75, G + .5, G + .95, V + 1.45, V + 2.15, 0x4b563d); addBox(b, x - .95, x + .95, G + .4, G + .48, V + 3, V + 3.45, 0x7e6247, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * .7 - .05, x + s * .7 + .05, G, G + .42, V + 3.05, V + 3.4, frame); }
for (const x of [-10.8, -9.6, -8.4]) { addPolyFrustum(b, { cx: x, cz: V + 5.7, y0: G, y1: G + 7.4, r0: .07, r1: .04, sides: 8, hex: 0xa3a8a8 }); post(x, V + 5.7, G, G + .25, .18, stone); }
for (const x of [-25.5, -17.8, 8.2, 25.5]) { addPolyFrustum(b, { cx: x, cz: V + 5.7, y0: G, y1: G + 4, r0: .07, r1: .05, sides: 8, hex: frame }); addBox(b, x - .42, x + .42, G + 4, G + 4.08, V + 5.4, V + 5.9, frame); addBox(b, x - .34, x + .34, G + 3.965, G + 4.005, V + 5.45, V + 5.85, 0xffeccb, GLOW, { bottom: true }); }
for (let i = 0; i < 10; i++) { const x = -5.6 + i * 1.15; if (i !== 4 && i !== 5) post(x, V + 5.95, G, G + .8, .075, 0x9b9f9e, 8); }
await finishModel(b, id, { fine: .9 });
