// Seongsanpo Port general passenger terminal, Seongsan, Seogwipo, for the boats
// to Udo. The street side follows the Korea Tourism Organization photo: white
// plastered blocks with soft rounded edges, narrow windows with brick panels, a
// half-round entrance arch above wide steps, an outside stair and a curved
// steel roof on the left block. The white dome with arches, green roofs with a
// painted ball court, the light rear deck, the tent walk and the purple boarding
// roof follow the satellite picture. Heights, the dome wall, the harbour side
// and the doors are estimated.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const id = 'ferry-seongsanpo', b = startModel(33472, [.62, .54, .4]);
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

const G = 3, F = G + 1.2;   // ground at the pivot, floor behind the entrance steps
const white = 0xcfd0cc, pale = 0xaeb2b1, frame = 0x767f82, glass = 0x46606a, brick = 0x8e5b44, green = 0x3f7a62, deckC = 0xaeaaa0, basalt = 0x55565a, stone = 0x918c84, blue = 0x2b6fa0, steel = 0x6f8288, dark = 0x343b3f;
// Outline with rounded corners, and the same outline drawn in by d.
const soft = (P, r = .9) => turn(P).flatMap((p, i, a) => { const u = a[(i + a.length - 1) % a.length], v = a[(i + 1) % a.length], k = q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) / l * r, p[1] + (q[1] - p[1]) / l * r]; }, A = k(u), B = k(v); return [A, [(A[0] + B[0] + 2 * p[0]) / 4, (A[1] + B[1] + 2 * p[1]) / 4], B]; });
const inset = (P, d) => P.map((p, i) => { const u = P[(i + P.length - 1) % P.length], v = P[(i + 1) % P.length], n = (a, c) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; }, a = n(u, p), c = n(p, v), k = Math.max(.5, 1 + a[0] * c[0] + a[1] * c[1]); return [p[0] + (a[0] + c[0]) / k * d, p[1] + (a[1] + c[1]) / k * d]; });
// Plastered block: dark stone foot, rounded head, low parapet round the roof.
function plaster(P, y1, roof, { r = .9, y0 = 0, foot = G + .5, lip = .35 } = {}) {
  const O = soft(P, r), M = inset(O, .16), I = inset(O, .55), n = O.length;
  O.forEach((p, i) => { const j = (i + 1) % n, q = O[j], h = jitter(b, white, .012); addQuad(b, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1 - .55, q[1]], [p[0], y1 - .55, p[1]], h);
    addQuad(b, [p[0], y1 - .55, p[1]], [q[0], y1 - .55, q[1]], [M[j][0], y1 - .16, M[j][1]], [M[i][0], y1 - .16, M[i][1]], shade(white, 1.02)); addQuad(b, [M[i][0], y1 - .16, M[i][1]], [M[j][0], y1 - .16, M[j][1]], [I[j][0], y1, I[j][1]], [I[i][0], y1, I[i][1]], shade(white, 1.05));
    addQuad(b, [I[j][0], y1 - lip, I[j][1]], [I[i][0], y1 - lip, I[i][1]], [I[i][0], y1, I[i][1]], [I[j][0], y1, I[j][1]], pale);
    if (foot > y0) { const [l, g] = run(p, q); panel(b, g, 0, l, y0, foot, .04, basalt); } });
  cap(I, y1 - lip, roof);
}
const win = (g, u, y, w = .95, h = 1.5, { above = 0, below = 0 } = {}) => { panel(b, g, u - w / 2 - .07, u + w / 2 + .07, y - .07, y + h + .07, .03, 0xdcdcd6); panel(b, g, u - w / 2, u + w / 2, y, y + h, .045, jitter(b, glass, .15), b.rng() < .2 ? GLOW : 0); panel(b, g, u - w / 2, u + w / 2, y + h * .62, y + h * .62 + .06, .06, 0xdcdcd6); panel(b, g, u - w / 2 - .1, u + w / 2 + .1, y - .16, y - .07, .07, pale);
  for (const [k, a] of [[above, y + h + .1], [below, y - .18 - below]]) if (k) { panel(b, g, u - w / 2 - .05, u + w / 2 + .05, a, a + k, .035, brick); for (let i = 1; i < k / .14; i++) panel(b, g, u - w / 2 - .05, u + w / 2 + .05, a + i * .14, a + i * .14 + .018, .042, 0xa8917f); } };

// Left block: two storeys, green roof with a painted court.
const H1 = G + 8.6; plaster([[-5.6, 19], [24.6, 19], [24.6, -3.6], [-14.6, -3.6], [-14.6, 9.6], [-5.6, 9.6]], H1, green);
{ const [, g] = run([-5.6, 19], [24.6, 19]), W = [1.6, 3.7, 6.2, 8.3, 10.8, 12.9, 15.4, 17.5, 20, 22.1, 24.6, 27.2]; W.forEach((u, i) => { win(g, u, G + 5.2, .95, 1.5, { above: i % 2 ? .5 : 0, below: 0 }); if (i % 4 === 2) return; if (i !== 7) win(g, u, G + 1.3, .95, 1.7, { above: .5 }); });
  for (const u of [6.2, 15.4, 24.6]) doors(g, u, G + .3, .06, 1.9); for (const u of [2.7, 9.6, 18.8, 26]) bar(b, g, u - .06, u + .06, G + .5, H1 - .7, .03, .15, 0x7a5745); bar(b, g, 6, 13.6, G + 3.85, G + 4.75, .02, .14, 0x4f3a33); signText(b, g, '식당  매점', 9.8, G + 4.02, .52, { d: .16, hex: 0xe2ddcf, bucket: GLOW, gap: .3 });
  addBox(b, -5.6, 24.6, 0, G + .28, 19, 20.5, stone); addBox(b, -5.6, 24.6, 0, G + .14, 20.5, 20.95, 0xa19c93); handrail(b, [[-5.2, G + .28, 20.3], [2, G + .28, 20.3]], { h: .95, step: 2.4, rails: 2 }); }
{ const [, g] = run([24.6, 19], [24.6, -3.6]); win(g, 2.6, G + 5.2, .95, 1.5, { above: .5 }); win(g, 9, G + 5.2, 1.1, 1.5, { above: .5 }); win(g, 2.6, G + 1.3, .95, 1.7); win(g, 5.6, G + 1.2, .95, 1.9); for (let i = 0; i < 5; i++) { const u = 7.4 + i * 1.15; bar(b, g, u - .48, u + .48, G + 3.2, G + 4.5, .04, .48, 0xa9adab); panel(b, g, u - .36, u + .36, G + 3.45, G + 4.25, .49, 0x5d6466); } bar(b, g, 4.9, 5.4, G + 1, G + 7.6, .04, .5, 0x9da1a0); }
{ const [, g] = run([-14.6, -3.6], [-14.6, 9.6]); for (const u of [2.4, 5, 8]) { win(g, u, G + 5.2, .95, 1.5, { above: .5 }); win(g, u, G + 1.3, .95, 1.7); } const [, h] = run([-14.6, 9.6], [-5.6, 9.6]); for (const u of [2, 4.4, 6.8]) win(h, u, G + 5.2, .95, 1.5, { above: .5 }); const [, k] = run([-5.6, 9.6], [-5.6, 19]); for (const u of [2.4, 5.2, 7.6]) win(k, u, G + 5.2, .95, 1.5, { above: .5 }); }
{ const y = H1 - .33, court = 0x9c6c51, line = 0xd8d4c8; addBox(b, .6, 24, y - .1, y + .01, -2.8, 9.2, 0x567a5a); addBox(b, .8, 12.4, y, y + .03, -2.4, 9, court); for (const [a, c, p, q] of [[1.2, 12, -2, -1.88], [1.2, 12, 8.5, 8.62], [1.2, 1.32, -2, 8.6], [11.9, 12.02, -2, 8.6], [6.55, 6.67, -2, 8.6], [1.2, 12, 1.5, 1.6], [1.2, 12, 5, 5.1]]) addBox(b, a, c, y + .03, y + .045, p, q, line);
  for (const z of [-2.2, 8.8]) post(6.6, z, y, y + 2.3, .06, steel, 6); addBox(b, 6.58, 6.62, y + 1.2, y + 2.2, -2.2, 8.8, 0x7e8c88, 0, { bottom: true }); plaster([[-12.6, 9], [-7, 9], [-7, 2], [-12.6, 2]], H1 + 2.4, 0x7e7a62, { y0: H1 - .4, foot: 0, r: .5 }); }
// Curved steel roof along the street edge of the left block.
{ const n = 7, P = i => { const t = i / n; return [18.3 - 8.4 * t, H1 + .7 + 2.5 * Math.sin(t * Math.PI * .5)]; }; for (let i = 0; i < n; i++) { const [a, ya] = P(i), [c, yc] = P(i + 1); for (let j = 0; j < 14; j++) { const x = -4 + j * 2, e = x + 1.86; addQuad(b, [x, ya, a], [e, ya, a], [e, yc, c], [x, yc, c], jitter(b, i % 2 ? 0x787a8c : 0x9a9caa, .04)); } addQuad(b, [-4, yc - .1, c], [23.9, yc - .1, c], [23.9, ya - .1, a], [-4, ya - .1, a], 0x6a7174); }
  for (let j = 0; j <= 7; j++) { const x = -4 + j * 3.98; for (let i = 0; i < n; i++) { const [a, ya] = P(i), [c, yc] = P(i + 1); addStrut(b, [x, ya - .15, a], [x, yc - .15, c], .08, steel); } for (const i of [0, 3, 7]) { const [z, y] = P(i); post(x, z, H1 - .3, y - .1, .07, steel, 6); } const [z0, y0] = P(3), [z1, y1] = P(7); addStrut(b, [x, H1 - .2, z0], [x, y1 - .2, z1], .05, steel); } }
// Entrance block: half-round arch over wide steps, letters above.
const H2 = G + 8.2, ax = 34.3, AR = 3.9, FZ = 17.6;
{ const P = [[29.4, FZ], [39.2, FZ], [39.2, 10], [29.4, 10]], n = 16, arc = i => { const t = Math.PI * (1 - i / n); return [ax + AR * Math.cos(t), F + 4.3 * Math.sin(t)]; }, top = H2 - .55, zb = FZ - 2.6;
  const O = soft(P, .8), M = inset(O, .16), I = inset(O, .55); O.forEach((p, i) => { const j = (i + 1) % O.length, q = O[j], front = Math.abs(p[1] - FZ) < .01 && Math.abs(q[1] - FZ) < .01;
    if (!front) addQuad(b, [p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], top, q[1]], [p[0], top, p[1]], white); else { const L = p[0], R = q[0]; panel(b, (u, y) => [u, y, FZ], L, ax - AR, 0, top, 0, white); panel(b, (u, y) => [u, y, FZ], ax + AR, R, 0, top, 0, white); for (let k = 0; k < n; k++) { const [a, ya] = arc(k), [c, yc] = arc(k + 1); addQuad(b, [a, ya, FZ], [c, yc, FZ], [c, top, FZ], [a, top, FZ], white); addQuad(b, [c, yc, FZ], [a, ya, FZ], [a, ya, zb], [c, yc, zb], shade(white, .93)); addQuad(b, [a, F + 2.75, zb], [c, F + 2.75, zb], [c, Math.max(F + 2.75, yc), zb], [a, Math.max(F + 2.75, ya), zb], shade(white, .96)); } }
    addQuad(b, [p[0], top, p[1]], [q[0], top, q[1]], [M[j][0], H2 - .16, M[j][1]], [M[i][0], H2 - .16, M[i][1]], shade(white, 1.02)); addQuad(b, [M[i][0], H2 - .16, M[i][1]], [M[j][0], H2 - .16, M[j][1]], [I[j][0], H2, I[j][1]], [I[i][0], H2, I[i][1]], shade(white, 1.05)); addQuad(b, [I[j][0], H2 - .35, I[j][1]], [I[i][0], H2 - .35, I[i][1]], [I[i][0], H2, I[i][1]], [I[j][0], H2, I[j][1]], pale); });
  cap(I, H2 - .35, 0xc4c6c4); const g = (u, y, d = 0) => [ax + u, y, zb + d]; panel(b, g, -AR, AR, F, F + 2.75, 0, white); glaze(g, -3.3, 3.3, F + .05, F + 2.6, 6, 1, { lit: .5, d: .03, line: 0x4c6f63, t: .07, tr: .07 }); panel(b, g, -.06, .06, F, F + 2.6, .09, 0x4c6f63); for (const u of [-2.4, -1.3, 1.3, 2.4]) panel(b, g, u - .03, u + .03, F + .9, F + 1.5, .1, 0xc3c6c2); bar(b, g, -1.7, 1.7, F + 2.85, F + 3.5, .02, .12, 0xb9c4cb); signText(b, g, '여객선 대합실', 0, F + 2.98, .38, { d: .14, hex: blue, bucket: GLOW, gap: .2 });
  addBox(b, ax - AR, ax + AR, 0, F, zb, FZ, stone); for (let i = 0; i < 6; i++) addBox(b, 26, 40.4, 0, F - .17 * (i + 1), FZ + (i ? .3 + i * .42 : 0), FZ + .72 + i * .42, i % 2 ? 0x8a847a : 0x9b958b); addBox(b, 25, 29.4, 0, F - .17, 15.6, FZ + .4, 0x8a847a);
  const s = (u, y, d = 0) => [ax + u, y - .02 * u * u, FZ + d]; signText(b, s, '성산포항  여객선터미널', 0, H2 - 1.85, .8, { d: .1, hex: blue, bucket: GLOW, gap: .12, w: .13 }); addBox(b, 40.4, 40.9, 0, F + .5, FZ - 3.6, FZ + 3.2, white); handrail(b, [[41.6, G + .4, FZ + 3], [41.6, F + .3, FZ - 3]], { h: .9, step: 2, rails: 1 });
  addBox(b, 33.6, 35.6, H2 - .35, H2 + .75, 12, 13.8, 0x5c6466); addBox(b, 36, 38, H2 - .35, H2 + .75, 12, 13.8, 0x5c6466); }
// East block with its tall white part, side rooms and rounded harbour porch.
const H3 = G + 7.8; plaster([[27.2, 10.6], [40, 10.6], [40, -21], [27.2, -21]], H3, green, { r: .8 }); plaster([[39, 14], [46.4, 14], [46.4, -2], [39, -2]], G + 9.3, 0xc9cbc9); plaster([[39, -1], [46.4, -1], [46.4, -21], [39, -21]], H3, green, { r: .6 }); plaster([[45.6, 11.6], [51.8, 11.6], [51.8, -21], [45.6, -21]], G + 6.2, green); plaster([[27.6, 9.8], [30.8, 9.8], [30.8, 2.2], [27.6, 2.2]], G + 10, 0x8f9a92, { y0: H3 - .4, foot: 0, r: .7 });
{ const [, g] = run([39, 14], [46.4, 14]); for (const u of [2.6, 5.3]) { win(g, u, G + 5.6, .95, .8, { below: 1.1 }); win(g, u, G + 2, .95, 1.8, {}); } const [, h] = run([46.4, 11.6], [51.8, 11.6]); win(h, 1.8, G + 1.6, .95, 1.7, { above: .5 }); win(h, 3.6, G + 1.6, .95, 1.7, { above: .5 });
  const [l, k] = run([51.8, 11.6], [51.8, -21]); for (let u = 2.6; u < l - 1; u += 3.05) { win(k, u, G + 1.4, .95, 1.6, { above: .45 }); win(k, u, G + 3.9, .95, 1.1); } }
{ const n = 10, c = 34, R = 5, zf = -27, zb = -21, A = i => { const t = Math.PI * (1 - i / n); return [c + R * Math.cos(t), G + 1.6 + 4.2 * Math.sin(t)]; }; for (let i = 0; i < n; i++) { const [a, ya] = A(i), [e, ye] = A(i + 1), k = x => zf + .16 * (x - c) ** 2 * .8; addQuad(b, [a, ya, zb], [e, ye, zb], [e, ye, k(e)], [a, ya, k(a)], white); addQuad(b, [e, 0, k(e)], [a, 0, k(a)], [a, ya, k(a)], [e, ye, k(e)], shade(white, .97)); } for (const s of BOTH) { const x = c + s * R, q = [[x, 0, zb], [x, 0, zf + 3.2], [x, G + 1.6, zf + 3.2], [x, G + 1.6, zb]]; addQuad(b, ...(s < 0 ? q.reverse() : q), white); } doors((u, y, d = 0) => [c - u, y, zf - d], 0, G - 1, .1, 3); }
// Outside stair in the gap between the two blocks.
{ for (let i = 0; i < 18; i++) addBox(b, 25.4, 27.1, F - .2 + i * .2, F + .02 + i * .2, 15.4 - i * .34, 15.8 - i * .34, i % 2 ? 0xb1aea6 : 0xa19e96, 0, { bottom: true }); addBox(b, 24.7, 29.4, F + 3.4, F + 3.6, 6.4, 9.7, 0xa9a69e, 0, { bottom: true }); for (const x of [25.4, 27.1]) handrail(b, [[x, F, 15.6], [x, F + 3.6, 9.5]], { h: 1, step: 1.5, rails: 3, hex: 0x8d9698 }); addBox(b, 24.6, 29.4, 0, G + 4.4, 2, 6.4, white); }
// Rear hall with a light flat deck, north-west tower and link.
const H4 = G + 4.9; plaster([[-7, -3.6], [23.4, -3.6], [23.4, -36], [.6, -36], [.6, -40.4], [-8, -40.4], [-8, -32], [-7, -32]], H4, deckC, { r: .5, foot: 0 }); plaster([[-14.8, -22], [-5.6, -22], [-5.6, -33], [-14.8, -33]], G + 8.2, green, { foot: 0 }); plaster([[-11, -15.6], [-6.6, -15.6], [-6.6, -22.4], [-11, -22.4]], G + 6.4, 0x9b9a90, { foot: 0, r: .4 }); addBox(b, 5.8, 11.4, H4 - .35, H4 - .3, -21.6, -14, 0xb9bfc4);
{ const [l, g] = run([23.4, -36], [.6, -36]); for (let u = 2.4; u < l; u += 3.4) win(g, u, G, 1.7, 2.4); for (const u of [7.4, 14.4]) doors(g, u, G - 1.6, .1, 3); bar(b, g, 4, 18, G + 3.1, G + 3.3, 0, 2, 0x4f7f86); signText(b, g, '우도 가는 배 타는 곳', 11, G + 3.62, .72, { d: .06, hex: blue, bucket: GLOW, gap: .2 }); const [m, k] = run([23.4, -3.6], [23.4, -36]); for (let u = 4; u < m; u += 4) win(k, u, G + 1, 1.2, 1.7); const [o, h] = run([-7, -32], [-7, -3.6]); for (let u = 18; u < o - 1; u += 3.2) win(h, u, G + 1.3, 1.2, 1.7); const [, t] = run([-14.8, -33], [-14.8, -22]); for (const u of [3, 5.6, 8.2]) { win(t, u, G + 5, .95, 1.5, { above: .5 }); win(t, u, G + 1, .95, 1.7); } }
// White dome standing on ten arches round a glass hall.
{ const c = [-28.8, -.6], R = 16.4, H = 11.4, S = 10, seg = 6, rows = 6, rad = y => R * (1 - Math.min(1, y / H) ** 2.15) ** (1 / 1.75), e = t => { const u = (t * S) % 1 * 2 - 1, k = u / .74; return Math.abs(k) < 1 ? 3.9 * Math.sqrt(1 - k * k) : 0; }, off = -.5 / S, P = (i, j) => { const t = i / (S * seg), y0 = e(t), y = j ? 4.4 + (H - 4.4) * Math.sin((j - 1) / (rows - 1) * Math.PI / 2) : y0, a = Math.PI / 2 + (t + off) * 2 * Math.PI, r = rad(y); return [c[0] + r * Math.cos(a), G + .5 + y, c[1] + r * Math.sin(a)]; };
  for (let i = 0; i < S * seg; i++) { for (let j = 0; j < rows; j++) { const q = [P(i + 1, j), P(i, j), P(i, j + 1), P(i + 1, j + 1)]; if (j === rows - 1) addTri(b, q[0], q[1], q[2], 0xd6d7d3); else addQuad(b, ...q, 0xd6d7d3); } const p = P(i, 0), q = P(i + 1, 0), k = v => [c[0] + (v[0] - c[0]) * .85, v[1], c[1] + (v[2] - c[1]) * .85]; addQuad(b, p, q, k(q), k(p), pale); if (i % seg === 0) { const f = [p[0], 0, p[2]]; } }
  const ring = r => Array.from({ length: 30 }, (_, i) => [c[0] + r * Math.cos(i / 30 * 2 * Math.PI), c[1] + r * Math.sin(i / 30 * 2 * Math.PI)]); prism(ring(18.2), 0, G + .3, stone, 0xa89a82); prism(ring(R + .2), G + .3, G + .5, stone, 0x9d917d);
  sides(ring(R * .84)).forEach(([p, q], i) => { const [l, g] = run(p, q); glaze(g, 0, l, G + .5, G + 4.6, 1, 2, { lit: .4 }); }); const g = (u, y, d = 0) => [c[0] + u, y, c[1] + R * .84 + d]; doors(g, 0, G + .5, .1, 3.2); bar(b, g, -2.6, 2.6, G + 3.2, G + 3.95, .05, .3, blue); signText(b, g, '매표소', 0, G + 3.33, .48, { d: .32, bucket: GLOW, gap: .4 });
  for (let i = 0; i < 3; i++) addBox(b, c[0] - 4, c[0] + 4, 0, G + .3 - i * .1, c[1] + 17.4, c[1] + 18.3 + i * .4, 0xa19b90); }
// Teal glass canopy between dome and left block.
addQuad(b, [-13.4, G + 3.5, 19.4], [-5.7, G + 3.5, 19.4], [-5.7, G + 3.9, 12.6], [-13.4, G + 3.9, 12.6], 0x3f8078); addQuad(b, [-5.7, G + 3.4, 19.4], [-13.4, G + 3.4, 19.4], [-13.4, G + 3.8, 12.6], [-5.7, G + 3.8, 12.6], 0x35675f); for (const x of [-13, -9.4]) for (const z of [13, 19]) post(x, z, 0, G + 3.6, .08, steel, 6);
// Tent walk to the west berths and the purple roof to the Udo berth.
{ for (let i = 0; i < 15; i++) { const x = -59.6 + i * 3, m = x + 1.45, z0 = -39, z1 = -34.8, y = G + 2.2, A = [m, y + 1.35, -36.9], K = [[x, y, z1], [x + 2.9, y, z1], [x + 2.9, y, z0], [x, y, z0]]; for (let k = 0; k < 4; k++) { addTri(b, K[k], K[(k + 1) % 4], A, shade(white, k % 2 ? .98 : 1.04)); addTri(b, K[(k + 1) % 4], K[k], [m, y + 1.2, -36.9], pale); } if (i % 2 === 0) for (const z of [z0 + .1, z1 - .1]) post(x + .05, z, 0, y + .02, .07, 0xa9afb0, 6); }
  const y = G + 2.6; for (let i = 0; i < 8; i++) { const a = -46 + i * 2.4, c = a + 2.36, k = jitter(b, 0x574f78, .07); addQuad(b, [28.4, y, c], [32.2, y + .9, c], [32.2, y + .9, a], [28.4, y, a], k); addQuad(b, [32.2, y + .9, c], [36, y, c], [36, y, a], [32.2, y + .9, a], shade(0x574f78, 1.12)); addQuad(b, [28.4, y - .1, a], [36, y - .1, a], [36, y - .1, c], [28.4, y - .1, c], 0x8a8894); if (i % 2 === 0) for (const x of [28.7, 35.7]) post(x, a + .2, 0, y, .09, white, 6); } }
for (let i = 0; i < 12; i++) { const x = -4 + i * 2.4; post(x, 20.85, G, G + .8, .06, 0xa8502f, 6); }
await finishModel(b, id, { quantum: .002, fine: 1 });
