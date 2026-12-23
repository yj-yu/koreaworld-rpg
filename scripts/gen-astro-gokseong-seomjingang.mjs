// Gokseong Seomjingang Observatory, 1234 Seomjingang-ro, Gurye, as an aerial view
// lays it out: a tall white wing with a rail grid and a pale deck on its roof, low
// green roofs behind it, a green strip roof along the field side, a telescope dome
// at the south-west corner, the large planetarium dome beside the wing on the
// north-east, a separate hall with a white metal roof and a small dome by the road.
// The main building keeps its mapped 242 m2 outline. Published: a 600 mm main
// telescope, medium telescopes and a planetarium with an 8 m screen.
// Heights, cladding and openings are estimated, heights partly from shadows.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2007, [.55, .5, .42]), id = 'astro-gokseong-seomjingang';
const G = 5, F = G + .35;               // pivot ground, ground floor
const white = 0xc6c8c5, cream = 0xc3b59f, grey = 0x7f868a, frame = 0x4d565c, glass = 0x476173, stone = 0x8e8a82, dome = 0xc9ccca, green = 0x3f6e52;
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; return Object.assign((u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[1] + uz * u + ux * d], { l }); };
const sides = k => [edge([k.x0, k.z1], [k.x1, k.z1]), edge([k.x1, k.z1], [k.x1, k.z0]), edge([k.x1, k.z0], [k.x0, k.z0]), edge([k.x0, k.z0], [k.x0, k.z1])]; // front, right, back, left
function cassette(g, u0, u1, y0, y1, d, hex, w = 1.5, h = 1.05) {
  const nx = Math.max(1, Math.round((u1 - u0) / w)), ny = Math.max(1, Math.round((y1 - y0) / h)), a = (u1 - u0) / nx, c = (y1 - y0) / ny;
  panel(b, g, u0, u1, y0, y1, d, shade(hex, .6)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) panel(b, g, u0 + i * a + .015, u0 + (i + 1) * a - .015, y0 + j * c + .015, y0 + (j + 1) * c - .015, d + .012, jitter(b, hex, .035));
}
// A block with a stone foot, wall cladding, a parapet and a painted roof.
function block(x0, x1, z0, z1, top, { hex = white, w = 1.6, h = 1.2, roof = green, foot = F + .5, par = .5, skip = [] } = {}) {
  const k = { x0, x1, z0, z1 }, y = top - par; const S = sides(k);
  addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], roof);
  S.forEach((g, i) => { if (!skip.includes(i)) { panel(b, g, 0, g.l, 0, foot, .03, shade(stone, .95)); cassette(g, 0, g.l, foot, top, 0, hex, w, h); bar(b, g, 0, g.l, foot - .05, foot + .04, 0, .06, grey); } else panel(b, g, 0, g.l, y - .3, top, 0, hex);
    bar(b, g, -.05, g.l + .05, top - .02, top + .1, -.24, .07, 0xd4d3cc); addQuad(b, g(g.l, y, -.22), g(0, y, -.22), g(0, top, -.22), g(g.l, top, -.22), shade(white, .85)); });
  return S;
}
const window = (g, u0, u1, y0, y1, cols, rows = 1, lit = .4) => { curtainWall(b, g, u0, u1, y0, y1, { cols, rows, glass, frame, lit, d: .03, bar: .06, depth: .1 }); bar(b, g, u0 - .08, u1 + .08, y0 - .1, y0 - .02, .02, .18, grey); };
function domeAt(x, z, y, r, { n = 40, m = 10, seam = 4, drum = 1, slit = null }) {
  addPolyFrustum(b, { cx: x, cz: z, y0: y - drum, y1: y, r0: r + .06, r1: r + .06, sides: n, hex: white, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y - .16, y1: y + .05, r0: r + .2, r1: r + .2, sides: n, hex: grey });
  const P = (i, j, e = 0) => { const a = i / n * 2 * Math.PI, t = j / m * Math.PI / 2; return [x + Math.sin(a) * Math.cos(t) * (r + e), y + .05 + Math.sin(t) * (r + e), z + Math.cos(a) * Math.cos(t) * (r + e)]; };
  for (let i = 0; i < n; i++) { const g = jitter(b, dome, .025); for (let j = 0; j < m; j++) addQuad(b, P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), j % 2 ? g : shade(dome, .97)); }
  for (let i = 0; i < n; i += seam) for (let j = 0; j < m - 1; j++) { const w = .1; addQuad(b, P(i - w, j, .035), P(i + w, j, .035), P(i + w, j + 1, .035), P(i - w, j + 1, .035), shade(dome, .72)); }
  if (slit) { // shutter track over the crown, half open to the sky
    const { a, w } = slit, s = Math.sin(a), c = Math.cos(a), Q = (t, u, e) => { const q = Math.cos(t) * (r + e), v = Math.sin(t) * (r + e); return [x + s * q + c * u, y + .05 + v, z + c * q - s * u]; }, N = 14, t0 = .06, t1 = 1.95;
    for (let i = 0; i < N; i++) { const p = t0 + (t1 - t0) * i / N, q = t0 + (t1 - t0) * (i + 1) / N, open = i > 3 && i < 9;
      addQuad(b, Q(p, -w, open ? .05 : .13), Q(p, w, open ? .05 : .13), Q(q, w, open ? .05 : .13), Q(q, -w, open ? .05 : .13), open ? 0x1d2329 : shade(dome, i % 2 ? .86 : .92));
      for (const k of BOTH) { const o = k * w, e = k * (w + .13); const v = [Q(p, o, .2), Q(p, e, .2), Q(q, e, .2), Q(q, o, .2)]; addQuad(b, ...(k > 0 ? v : v.reverse()), grey); const h = [Q(p, e, -.1), Q(q, e, -.1), Q(q, e, .2), Q(p, e, .2)]; addQuad(b, ...(k > 0 ? h : h.reverse()), shade(grey, .8)); const g = [Q(p, o, .04), Q(p, o, .2), Q(q, o, .2), Q(q, o, .04)]; addQuad(b, ...(k > 0 ? g : g.reverse()), shade(grey, .7)); } }
    // Telescope tube in the opening.
    const e = .88, d0 = Q(e, 0, -1.2), d1 = Q(e, 0, .02); addStrut(b, d0, d1, .34, 0x5b6a78);
  }
}

// Tall wing with the rail grid at one end of its roof and the pale deck at the other.
const TA = G + 9.2, TL = G + 4.6, TB = G + 7.6;
{ const [f, r, k, l] = block(-12.1, -5.8, -4.7, 7.1, TA, { roof: green });
  addQuad(b, [-11.85, TA - .47, .9], [-6.05, TA - .47, .9], [-6.05, TA - .47, -4.45], [-11.85, TA - .47, -4.45], 0xb3a78f);
  for (let i = 0; i <= 8; i++) { const z = 1.3 + i * .68; addBox(b, -11.6, -6.3, TA + .3, TA + .42, z - .04, z + .04, 0x8d9499); } for (const x of [-11.6, -8.95, -6.3]) { addBox(b, x - .05, x + .05, TA + .2, TA + .3, 1.2, 6.8, 0x8d9499); for (const z of [1.3, 4, 6.7]) addBox(b, x - .05, x + .05, TA - .5, TA + .2, z - .05, z + .05, 0x8d9499); }
  addBox(b, -7.9, -6.3, TA - .5, TA + 1.1, -4.2, -2.6, cream); addBox(b, -8, -6.2, TA + 1.1, TA + 1.2, -4.3, -2.5, grey); // stair head on the deck
  window(f, .9, 5.4, F + 5.2, F + 6.7, 4); window(f, .9, 5.4, F + 1, F + 2.8, 4, 1, .6); bar(b, f, .4, 5.9, F + 3.55, F + 4.55, .02, .1, 0x2b3c52); signText(b, f, '섬진강천문대', 3.15, F + 3.72, .66, { d: .115, bucket: GLOW, gap: .24, hex: 0xe9e4d6 });
  window(l, 9, 11.2, F + 1, F + 2.4, 2); window(l, 9, 11.2, F + 5, F + 6.4, 2); window(k, 1, 5.2, F + 5, F + 6.4, 4); window(k, 1, 5.2, F + 1, F + 2.4, 4); for (const u of [1.2, 5.2]) window(r, u, u + 2.6, F + 5.3, F + 6.7, 3); }
// Low parts: entrance side and the court behind it, painted green.
{ const [f] = block(-5.8, -2.9, -4.6, 7.1, TL, { skip: [1, 3] }); curtainWall(b, f, .2, 2.7, F + .02, F + 2.9, { cols: 3, rows: 2, glass, frame, lit: .8, d: .04, bar: .06, depth: .12 });
  bar(b, f, -.2, 3.1, F + 3, F + 3.25, .02, 2.1, white); for (const u of [.05, 2.85]) { const q = f(u, 0, 1.95); addPolyFrustum(b, { cx: q[0], cz: q[2], y0: F - 1.6, y1: F + 3, r0: .09, r1: .09, sides: 8, hex: white, capTop: false }); }
  addBox(b, -6.3, -2.4, 0, F, 7.1, 9.4, shade(stone, .95)); for (let i = 0; i < 7; i++) addBox(b, -6.3, -2.4, 0, F - (i + 1) * .17, 9.4 + i * .32, 9.72 + i * .32, shade(0x9b978e, i % 2 ? 1.05 : .94)); handrail(b, [[-2.55, F, 7.2], [-2.55, F, 9.4], [-2.55, F - 1.19, 11.6]], { h: .95, rails: 2, step: 1.6 }); handrail(b, [[-6.15, F, 7.2], [-6.15, F, 9.4], [-6.15, F - 1.19, 11.6]], { h: .95, rails: 2, step: 1.6 }); }
{ const [f, r] = block(-2.9, 7.6, -4.6, 2.8, TL, { skip: [3, 2] }); window(f, 1, 6.4, F + 1, F + 2.6, 5, 1, .5); window(r, 2.2, 6, F + 1, F + 2.6, 3);
  addBox(b, -2.6, 7.3, TL - .5, TL - .34, -4.5, -2.1, 0x7d8280); handrail(b, [[-2.8, TL + .1, -1.6], [-2.8, TL + .1, 2.65], [7.45, TL + .1, 2.65], [7.45, TL + .1, -4.4]], { h: .8, rails: 2, step: 2, r: .028 });
  for (const [x, a] of [[-.4, .5], [2.9, -.4]]) { const y = TL - .5, z = .8; addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + 1.15, r0: .16, r1: .12, sides: 8, hex: grey }); addStrut(b, [x - Math.sin(a) * .5, y + 1.05, z - .4], [x + Math.sin(a) * .7, y + 1.95, z + .7], .14, 0xd0d1cb); } }
// Strip along the field side: a raised green roof between pale parapets.
{ const [f, r, k] = block(-2.3, 8.4, -8, -4.6, TB, { par: .4 }); bar(b, k, .5, 10.2, F + 3.55, F + 3.75, 0, .1, grey); for (const u of [.9, 3.4, 5.9, 8.2]) { window(k, u, u + 1.7, F + 1, F + 2.6, 2); window(k, u, u + 1.7, F + 4.5, F + 6, 2); } for (const u of [1.2, 4.6, 8]) bar(b, f, u, u + 1.4, TL + .3, TL + 1.6, 0, .07, frame);
  bar(b, r, 1.2, 2.2, F, F + 2.2, .02, .1, frame); addBox(b, 8.4, 9.6, 0, F - .02, -7.1, -5.9, stone); }
// Telescope dome on its round drum at the south-west corner, joined to the low part.
const drum = (x, z, r, y0, y1, n, foot) => { for (let i = 0; i < n; i++) { const P = k => { const a = k / n * 2 * Math.PI; return [x + Math.sin(a) * r, z + Math.cos(a) * r]; }, g = edge(P(i), P(i + 1)); panel(b, g, 0, g.l, y0, foot, .02, shade(stone, .95)); const m = Math.max(2, Math.round((y1 - foot) / 1.3)); for (let j = 0; j < m; j++) panel(b, g, .012, g.l - .012, foot + (y1 - foot) * j / m + .012, foot + (y1 - foot) * (j + 1) / m, 0, jitter(b, white, .035)); } };
addBox(b, 4.6, 8.2, 0, F + 3.1, 2.8, 5, 0xb3b2ab); drum(6.9, 5.9, 2.55, 0, G + 5.7, 20, F + .3); domeAt(6.9, 5.9, G + 6, 2.6, { n: 28, m: 7, seam: 4, drum: .5, slit: { a: .5, w: .55 } });
{ const g = edge([4.9, 7.6], [6.3, 8.4]); bar(b, g, .2, 1.3, F - .6, F + 1.7, -.4, .22, frame); }
// Planetarium: the largest dome, on a low drum touching the tall wing.
drum(-16.4, -1.1, 4.45, 0, G + 5.3, 28, F + .3); domeAt(-16.4, -1.1, G + 5.6, 4.45, { n: 36, m: 9, seam: 3, drum: .55 });
{ const g = edge([-17.8, 3.3], [-15, 3.3]); bar(b, g, .6, 2.2, F - 1.2, F + 2.2, -.4, .16, frame); panel(b, g, .72, 2.08, F - 1.2, F + 2.08, .17, 0x6e777a); }
// Hall with the white metal roof, long side to the forecourt.
{ const y0 = G - 1.7, top = G + 5, k = { x0: -1.1, x1: 9.9, z0: 13.7, z1: 28.9 }, S = sides(k), [f, r, bk, l] = S; // l faces the forecourt
  for (const g of S) { panel(b, g, 0, g.l, 0, y0 + .5, .03, stone); cassette(g, 0, g.l, y0 + .5, top + (g === r ? -.5 : 0), 0, 0xb9b9b3, 1.9, 1.5); }
  const Y = x => top + .25 - (x + 1.1) * .05, n = 16; for (let i = 0; i < n; i++) { const z0 = 13.4 + i * 15.8 / n, z1 = z0 + 15.8 / n, c = jitter(b, 0xd3d6da, .02); addQuad(b, [-1.3, Y(-1.3), z1], [10.2, Y(10.2), z1], [10.2, Y(10.2), z0], [-1.3, Y(-1.3), z0], c); addBox(b, -1.3, 10.2, Y(10.2), Y(10.2) + .01, z0, z0 + .01, 0xb5babf); const w = .035; addQuad(b, [-1.3, Y(-1.3) + .07, z0 + w], [10.2, Y(10.2) + .07, z0 + w], [10.2, Y(10.2) + .07, z0 - w], [-1.3, Y(-1.3) + .07, z0 - w], 0xaeb4ba); }
  for (const g of [edge([-1.3, 29.2], [10.2, 29.2]), edge([10.2, 13.4], [-1.3, 13.4])]) { const a = g(0, 0)[0], c = g(g.l, 0)[0]; addQuad(b, g(0, Y(a) - .5), g(g.l, Y(c) - .5), g(g.l, Y(c) + .02), g(0, Y(a) + .02), 0xc6c8c5); } panel(b, edge([10.2, 29.2], [10.2, 13.4]), 0, 15.8, Y(10.2) - .5, Y(10.2) + .02, 0, 0xc6c8c5); panel(b, edge([-1.3, 13.4], [-1.3, 29.2]), 0, 15.8, Y(-1.3) - .5, Y(-1.3) + .02, 0, 0xc6c8c5);
  // The pale beam on posts that runs along the forecourt side.
  addBox(b, -3.1, -2.6, top + .1, top + .5, 13.4, 28.9, 0xd4d3cc); for (let i = 0; i < 5; i++) { const z = 13.8 + i * 3.7; addBox(b, -3, -2.7, 0, top + .1, z - .15, z + .15, 0xc0c1bc); addBox(b, -2.7, -1.1, top + .16, top + .4, z - .1, z + .1, 0xb9bab5); }
  curtainWall(b, l, 5, 10.2, y0 + .05, y0 + 3.1, { cols: 5, rows: 2, glass, frame, lit: .7, d: .04, bar: .06, depth: .12 }); bar(b, l, 4.7, 10.5, y0 + 3.15, y0 + 3.4, .02, 1.3, white); for (const u of [1.2, 11.6]) window(l, u, u + 2.4, y0 + 1.1, y0 + 2.7, 2); for (const u of [1.6, 6.2, 11]) window(r, u, u + 2.6, y0 + 3.6, y0 + 4.7, 3); addBox(b, -2.6, -1.1, 0, y0, 18.5, 24.2, stone); for (let i = 0; i < 7; i++) addBox(b, -2.92 - i * .32, -2.6 - i * .32, 0, y0 - (i + 1) * .18, 18.5, 24.2, shade(stone, i % 2 ? .98 : 1.06)); }
// Small dome by the road.
drum(2.2, 38.4, 2.2, 0, G - .6, 18, G - 3.6); domeAt(2.2, 38.4, G - .3, 2.25, { n: 24, m: 6, seam: 4, drum: .5, slit: { a: -2.4, w: .5 } });
{ const g = edge([-.1, 37.6], [-.1, 39.2]); bar(b, g, .3, 1.3, G - 4, G - 1.9, -.3, .12, frame); }
// Name stone by the forecourt and three lamps.
{ const g = wallFrame('left', 5.4, 0, 30.5), y = G - 3.5; addBox(b, -5.4, -4.9, y - 1, y + 1.2, 27.8, 33.2, 0x6d6a65); signText(b, g, '곡성섬진강천문대', 0, y + .4, .46, { d: .02, hex: 0xd8d3c5, gap: .16 }); }
for (const [x, z, y] of [[-8, 13, -2], [-5, 24, -3.3]]) { addPolyFrustum(b, { cx: x, cz: z, y0: G + y - .5, y1: G + y + 3.6, r0: .06, r1: .05, sides: 6, hex: frame }); addPolyFrustum(b, { cx: x, cz: z, y0: G + y + 3.6, y1: G + y + 3.9, r0: .13, r1: .13, sides: 8, hex: 0xffe9c6, bucket: GLOW }); }
await finishModel(b, id, { fine: .9, quantum: .002 });
