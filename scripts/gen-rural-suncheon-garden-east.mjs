// East Gate of Suncheon Bay National Garden. The satellite picture shows a fan
// of low flat-roofed houses round a square that opens to the north: two pale
// folded gate houses on either side of the lane, two dark planted roofs beyond
// each of them, a grey service house at each edge, star tents, a red barrel
// canopy and a planted island. The chain of houses follows the mapped outline;
// walls, openings, lettering and every height are estimated. +Z looks north.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(2013, [.6, .5, .3]), id = 'rural-suncheon-garden-east', G = 1.6;   // floors; the pivot ground is y = 1.5
const timber = 0x8a6646, tan = 0xb1946c, dark = 0x4c4a44, stone = 0x8f8b82, glass = 0x47626a, frame = 0x3f4547, white = 0xc9c7bf, plaster = 0xb7b1a4;
const ccw = p => p.reduce((s, v, i) => { const w = p[(i + 1) % p.length]; return s + v[0] * w[1] - w[0] * v[1]; }, 0) < 0 ? p : [...p].reverse();
const run = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [l, (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d]]; };
const cap = (p, y, hex, k = 0) => { for (const [i, j, m] of ShapeUtils.triangulateShape(p.map(v => new Vector2(...v)), [])) { const [a, c, d] = [p[i], p[j], p[m]], up = (c[1] - a[1]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[1] - a[1]) > 0, v = q => [q[0], y, q[1]]; addTri(b, ...(up ? [v(a), v(c), v(d)] : [v(a), v(d), v(c)]), hex, k); } };
const inset = (p, d) => p.map((v, i) => { const n = p.length, [, f] = run(p[(i + n - 1) % n], v), [, g] = run(v, p[(i + 1) % n]), a = f(0, 0, 0), c = f(0, 0, 1), e = g(0, 0, 0), h = g(0, 0, 1), n1 = [c[0] - a[0], c[2] - a[2]], n2 = [h[0] - e[0], h[2] - e[2]], k = 1 + n1[0] * n2[0] + n1[1] * n2[1]; return [v[0] - d * (n1[0] + n2[0]) / k, v[1] - d * (n1[1] + n2[1]) / k]; });

// One house: base, timber or plaster walls with glazing on chosen sides, a
// projecting roof edge and a planted or boarded flat roof.
function house(ring, H, { open = [], skin = timber, edge = 0x5d5a53, roof = dark, green = 0, over = .6 }) {
  const p = ccw(ring), o = inset(p, -over), y0 = G, y1 = G + H;
  p.forEach((v, i) => { const [l, f] = run(v, p[(i + 1) % p.length]); panel(b, f, 0, l, 0, y0 + .32, .06, shade(stone, .85)); addQuad(b, f(0, y0 + .32, .06), f(l, y0 + .32, .06), f(l, y0 + .32, 0), f(0, y0 + .32, 0), stone);
    const mid = f(l / 2, 0), key = open.some(([x, z]) => Math.hypot(mid[0] - x, mid[2] - z) < 3);
    if (key && l > 3) { const n = Math.max(2, Math.round(l / 2.1)), w = l / n; panel(b, f, 0, l, y0, y1, -.02, shade(skin, .5));
      for (let k = 0; k < n; k++) { const wood = n > 4 && k % 4 === 3, door = k === (n >> 1); if (wood) { for (let j = 0; j < 7; j++) bar(b, f, (k + .06 + j * .13) * w, (k + .13 + j * .13) * w, y0 + .1, y1 - .5, 0, .12, jitter(b, skin, .12)); continue; }
        panel(b, f, k * w + .05, (k + 1) * w - .05, y0 + (door ? .05 : .5), y1 - .5, .03, jitter(b, glass, .2), b.rng() < .5 ? GLOW : 0); if (!door) panel(b, f, k * w + .05, (k + 1) * w - .05, y0 + .05, y0 + .5, .04, shade(skin, .9)); bar(b, f, k * w - .05, k * w + .05, y0, y1 - .5, 0, .13, frame); bar(b, f, k * w, (k + 1) * w, y0 + 2.45, y0 + 2.53, .03, .11, frame); }
      bar(b, f, 0, l, y1 - .5, y1, 0, .14, skin); }
    else { const n = Math.max(2, Math.round(l / .62)), w = l / n; panel(b, f, 0, l, y0, y1, 0, shade(skin, .6)); for (let k = 0; k < n; k++) panel(b, f, k * w + .025, (k + 1) * w - .025, y0 + .3, y1, .05, jitter(b, skin, .11)); if (l > 6) for (const u of [l * .3, l * .7]) { panel(b, f, u - .9, u + .9, y1 - 1.5, y1 - .8, .08, glass, GLOW); bar(b, f, u - 1, u + 1, y1 - .8, y1 - .72, .05, .14, frame); } }
    const [m, g] = run(o[i], o[(i + 1) % o.length]); addQuad(b, g(0, y1), g(m, y1), g(m, y1 + .5), g(0, y1 + .5), edge); const q = inset(p, -over + .35), a = q[i], c = q[(i + 1) % q.length]; addQuad(b, g(0, y1 + .5), g(m, y1 + .5), [c[0], y1 + .5, c[1]], [a[0], y1 + .5, a[1]], edge); addQuad(b, g(m, y1), g(0, y1), [v[0], y1, v[1]], [p[(i + 1) % p.length][0], y1, p[(i + 1) % p.length][1]], 0x7c6a55); });
  const top = inset(p, -over + .35); cap(top, y1 + .42, roof); top.forEach((v, i) => { const [m, g] = run(v, top[(i + 1) % top.length]); addQuad(b, g(m, y1 + .42), g(0, y1 + .42), g(0, y1 + .5), g(m, y1 + .5), shade(edge, .8)); });
  if (green) { const c = p.reduce((s, v) => [s[0] + v[0] / p.length, s[1] + v[1] / p.length], [0, 0]); for (let i = 0; i < green; i++) { const v = p[i % p.length], t = .2 + .6 * b.rng(); addBlob(b, { x: c[0] + (v[0] - c[0]) * t, y: y1 + .5, z: c[1] + (v[1] - c[1]) * t, rx: 1.1 + b.rng() * .7, ry: .32, rz: 1 + b.rng() * .6, sub: 0, midHex: i % 2 ? 0x5a5640 : 0x4d5238, jit: .25, seed: 11 + i }); } }
}
// Side houses with planted roofs, west (positive x) and east.
house([[31, 0], [27.2, 4.5], [13.7, -2.6], [13.5, -11.3], [24, -10.3]], 4.1, { open: [[20.4, .9], [18.7, -10.8]], green: 9 });
house([[38.6, 13.4], [35.1, 15.7], [27.4, 6.2], [31.4, .6], [38.6, 6.5]], 3.8, { open: [[31.2, 11]], green: 6 });
house([[-7.4, -.2], [-20.8, 3.9], [-22, .1], [-19, -4.8], [-8.2, -6.6]], 4.1, { open: [[-14.1, 1.9], [-13.6, -5.7]], green: 9 });
house([[-22.8, 6.6], [-31.6, 15.4], [-36.5, 14.3], [-37, 10.5], [-26.2, 1.7]], 3.8, { open: [[-27.2, 11]], green: 6 });
// Grey service houses at the two edges of the square.
for (const [r, o] of [[[[48.5, 34.4], [42, 36.6], [36.5, 21.4], [43.6, 19.2]], [39.3, 29]], [[[-31.6, 36], [-40.9, 35.6], [-37.6, 18.7], [-31, 20.8]], [-31.3, 28.4]]]) house(r, 3.3, { open: [o], skin: plaster, edge: 0x77797a, roof: 0x7d8083, over: .4 });
// Gate houses: taller, pale roofs, sharp corners towards the square.
const CL = [[13.1, .6], [10.4, 3], [4.9, -5.2], [10.2, -15], [12.6, -15.5], [13.1, -6]], CR = [[-1.4, 1], [-3, .8], [-7, -3.6], [-6.1, -10.4], [-2.4, -13.4], [-1.2, -11.2], [-1.4, -6.4]];
house(CL, 5.6, { open: [[7.6, -1.1], [7.6, -10]], edge: 0x9b8260, roof: tan, over: .3 }); house(CR, 5.6, { open: [[-1.4, -2.7]], edge: 0x9b8260, roof: tan, over: .3 });
for (const [x, z] of [[9.8, -6.5], [-3.6, -5.8]]) addPolyFrustum(b, { cx: x, cz: z, y0: G + 5.9, y1: G + 6.5, r0: .55, r1: .55, sides: 10, hex: 0x3a3d3e });
// Lower timber roof over the lane, lamps in its ceiling, gates folded open.
{ const y = G + 4.2, r = [[4.7, -5.2], [6.8, -1.9], [-1.5, .4], [-1.5, -10.8], [7.4, -10.4]]; const p = ccw(r); cap(p, y + .4, 0x6a4a3a); for (const [i, j, m] of ShapeUtils.triangulateShape(p.map(v => new Vector2(...v)), [])) { const [a, c, d] = [p[i], p[j], p[m]].map(v => [v[0], y, v[1]]), up = (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]) > 0; addTri(b, ...(up ? [a, d, c] : [a, c, d]), 0x9c7a55); }
  p.forEach((v, i) => { const [l, f] = run(v, p[(i + 1) % p.length]); addQuad(b, f(0, y), f(l, y), f(l, y + .42), f(0, y + .42), 0x5b4032); }); for (const z of [-2.6, -5.2, -7.8]) addBox(b, .9, 2.5, y - .05, y - .005, z - .1, z + .1, 0xffe9c6, GLOW, { bottom: true });
  for (const [x, z] of [[-1.1, -.4], [4.95, -9.6]]) addBox(b, x - .12, x + .12, 0, y, z - .12, z + .12, frame); }
// Fin walls that open the funnel, with the garden's name on the longer one and over the lane.
const fin = (p, q, h, hex) => { for (const [a, c] of [[p, q], [q, p]]) { const [l, f] = run(a, c), n = Math.round(h / .5); for (let j = 0; j < n; j++) panel(b, f, 0, l, .8 + j * (h - .8 + G) / n + .015, .8 + (j + 1) * (h - .8 + G) / n - .01, .2, jitter(b, hex, .07)); panel(b, f, 0, l, 0, .8, .2, stone); addQuad(b, f(l, 0, .2), f(l, 0, -.2), f(l, G + h, -.2), f(l, G + h, .2), shade(hex, .8)); addQuad(b, f(0, G + h, .2), f(l, G + h, .2), f(l, G + h, 0), f(0, G + h, 0), shade(hex, 1.1)); } };
fin([15.9, 9.6], [10.5, 3.2], 6.3, tan); fin([-1.7, 1.2], [-4.2, 6.2], 6.3, tan);
{ const [l, f] = run([-1.5, .55], [10.3, 3.0]); bar(b, f, .1, l - .1, G + 4.25, G + 5.75, 0, .3, 0x4e4a43); panel(b, (u, y, d = 0) => f(l - u, y, -d), .1, l - .1, G + 4.25, G + 5.75, 0, 0x4e4a43); signText(b, f, '순천만국가정원', l / 2, G + 4.55, .95, { d: .32, bucket: GLOW, gap: .14, w: .12 }); }
// Ticket and guide signs over the glazed fronts of the side houses.
for (const [p, q, t] of [[[13.7, -2.6], [27.2, 4.5], '매표소'], [[-20.8, 3.9], [-7.4, -.2], '안내소']]) { const [l, f] = run(p, q); bar(b, f, l / 2 - 1.7, l / 2 + 1.7, G + 3.05, G + 3.8, .14, .32, 0x4d5b48); signText(b, f, t, l / 2, G + 3.2, .46, { d: .34, bucket: GLOW, gap: .4 }); }

// Square: grey slabs over a buried bed, bollards along the lane.
for (const [x0, x1, z0, z1] of [[-20, -4.4, 6.4, 19], [4.9, 24, 10, 19], [-1.3, 4.9, 1.5, 19], [-4.4, -1.3, 6.4, 19]]) { addBox(b, x0, x1, 0, G - .07, z0, z1, 0x6f6c66); paving(b, x0, x1, z0, z1, G - .05, { size: 2.6, hex: 0x8c8b87, bed: false }); }
for (const x of [-1.7, 5.7]) for (const z of [8, 11, 14, 17]) addPolyFrustum(b, { cx: x, cz: z, y0: 1, y1: G + .7, r0: .1, r1: .09, sides: 6, hex: 0x6f7374 });
// Star tents on both sides, red barrel canopy, planted island with the name stone.
for (const [x, z, g] of [[30.7, 36.4, 1.4], [28.9, 29.8, 1], [27, 23.2, .5], [24.2, 17, .1], [-15.3, 32.8, -.2], [-14, 26, -.2], [-21.3, 28.4, -.4], [-28.1, 31.7, -.5], [-27.3, 23.5, -.5], [-20.4, 21.4, -.4]]) { const y = 1.5 + g, r = 2.5, n = 4; for (const sx of BOTH) for (const sz of BOTH) addStrut(b, [x + sx * r, y - .8, z + sz * r], [x + sx * r, y + 2.6, z + sz * r], .05, 0x9a9d9c);
  const k = [[-r, r], [r, r], [r, -r], [-r, -r]], c = [[0, r * .72], [r * .72, 0], [0, -r * .72], [-r * .72, 0]], P = (v, h) => [x + v[0], y + h, z + v[1]]; for (let i = 0; i < n; i++) { const q = [P(k[i], 2.6), P(c[i], 2.55), P(k[(i + 1) % 4], 2.6)], m = [0, 0], a = P([k[i][0] * .28, k[i][1] * .28], 3.3), d = P([k[(i + 1) % 4][0] * .28, k[(i + 1) % 4][1] * .28], 3.3), t = P(m, 4.3); for (const tri of [[q[0], q[1], a], [q[1], d, a], [q[1], q[2], d], [a, d, t]]) { addTri(b, ...tri, jitter(b, white, .03)); addTri(b, tri[0], tri[2], tri[1], 0xa3a29b); } } }
{ const x = -9.8, z0 = 7, z1 = 18.6, N = 8, R = 2.6, p = i => { const a = Math.PI * i / N; return [x + Math.cos(a) * R, G + 2.2 + Math.sin(a) * 1.3]; }; for (let i = 0; i < N; i++) { const [a, y] = p(i), [c, w] = p(i + 1); for (let j = 0; j < 5; j++) { const za = z0 + (z1 - z0) * j / 5, zb = z0 + (z1 - z0) * (j + 1) / 5 - .05; addQuad(b, [a, y, zb], [a, y, za], [c, w, za], [c, w, zb], jitter(b, i % 3 === 1 ? 0xa57f72 : 0x7d4438, .06)); } addQuad(b, [a, y - .05, z0], [a, y - .05, z1], [c, w - .05, z1], [c, w - .05, z0], 0x8d6a5e); }
  for (let j = 0; j < 5; j++) for (const s of BOTH) addStrut(b, [x + s * R, G - .4, z0 + .1 + j * 2.85], [x + s * R, G + 2.25, z0 + .1 + j * 2.85], .06, 0x55413a); }
{ const X = 12.4, Z = 30, y = 1.8, N = 16, e = (i, k, h) => { const a = i / N * 2 * Math.PI; return [X + Math.cos(a) * 6.2 * k, h, Z + Math.sin(a) * 3.8 * k]; }; for (let i = 0; i < N; i++) { addQuad(b, e(i + 1, 1, .2), e(i, 1, .2), e(i, 1, y + .75), e(i + 1, 1, y + .75), jitter(b, stone, .08)); addQuad(b, e(i + 1, 1, y + .75), e(i, 1, y + .75), e(i, .93, y + .75), e(i + 1, .93, y + .75), stone); addTri(b, e(i + 1, .94, y + .7), e(i, .94, y + .7), [X, y + 1.1, Z], 0x66603f); }
  for (let i = 0; i < 14; i++) { const a = i * 2.4, k = .3 + (i % 5) * .13; addBlob(b, { x: X + Math.cos(a) * 6.2 * k, y: y + 1.35, z: Z + Math.sin(a) * 3.8 * k * .8 - .3, rx: .95, ry: .6 + (i % 3) * .22, rz: .8, sub: 0, midHex: [0x47553a, 0x5a5236, 0x6a4a38][i % 3], jit: .3, seed: 60 + i }); }
  const f = (u, h, d = 0) => [X + u, h, Z + 3.1 + d]; bar(b, f, -3.1, 3.1, y + .7, y + 1.95, -.5, 0, 0xa09a8c); signText(b, f, '순천만국가정원', 0, y + 1.02, .62, { d: .02, hex: 0x3d4038, gap: .16 }); }
for (const [x, z] of [[20, 12.5], [-18, 9.8], [9.5, 17.5]]) { for (let k = 0; k < 3; k++) addBox(b, x - .95, x + .95, G + .38, G + .43, z - .3 + k * .2, z - .14 + k * .2, timber, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * .7 - .04, x + s * .7 + .04, G - .1, G + .38, z - .28, z + .24, frame); }
handrail(b, [[15.4, G - .05, 19], [24, G - .05, 19]], { rails: 2, step: 2.2, hex: 0x6f7374 });
await finishModel(b, id, { quantum: .002, fine: .8 });
