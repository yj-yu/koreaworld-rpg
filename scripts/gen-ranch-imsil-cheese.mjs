// Cheese Castle (Chijeu Kaeseul) of Imsil Cheese Theme Park, Seongsu-myeon, Imsil,
// on its mapped outline of 58.5 by 19 m. An aerial view gives the form: a long pale
// building with flat roofs, two square front towers with blue-grey domes, a glazed
// roof over the entrance hall between them, a deeper block with white roof sheets
// at the east end, a lower wing with a dark roof at the west end, two small red
// roofed annexes behind, and a paved terrace with a half-round stair in front.
// Sources say: a castle in a European style with a cheese restaurant and a museum
// of Imsil cheese. Storeys, heights, stone, windows and wall colours are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1967, [.62, .5, .3]), id = 'ranch-imsil-cheese';
const F = 7.4;               // ground floor; the pivot ground is y = 7
const cream = 0xcdbf9f, pale = 0xd6cfbd, stone = 0x9b9080, stoneD = 0x82786b, roof = 0x7c4736, timber = 0x5a3d2b, frame = 0xcfc9ba, glass = 0x415766, shutter = 0x4c5f4a, slate = 0x5f7883, deck = 0xb8ab93, sheet = 0xc9c8c2;

// Rough stone courses on a wall.
function ashlar(f, u0, u1, y0, y1, d = 0, w = 1.2, h = .56, hex = stone) {
  panel(b, f, u0, u1, y0, y1, d, shade(hex, .5)); const m = Math.max(1, Math.round((y1 - y0) / h)), c = (y1 - y0) / m, n = Math.max(1, Math.round((u1 - u0) / w)), a = (u1 - u0) / n;
  for (let j = 0; j < m; j++) { const o = j % 2 ? a / 2 : 0; for (let i = 0; i < n + (o ? 1 : 0); i++) { const p = Math.max(u0, u0 + i * a - o) + .015, q = Math.min(u1, u0 + (i + 1) * a - o) - .015; if (q - p > .08) panel(b, f, p, q, y0 + j * c + .015, y0 + (j + 1) * c - .015, d + .025, jitter(b, hex, .13)); } }
}
// Round-headed window with stone surround, bars, sill and, if wanted, shutters.
function win(f, u, y, w, h, { arch = true, lit = b.rng() < .42, shut = false, sur = true, d = 0, bars = 2 } = {}) {
  const r = w / 2, n = 6, hex = lit ? 0x8f9a92 : jitter(b, glass, .2), k = lit ? GLOW : 0, top = arch ? y + h - r : y + h;
  if (sur) bar(b, f, u - r - .13, u + r + .13, y - .16, y, d, d + .2, pale);
  panel(b, f, u - r, u + r, y, top, d + .02, hex, k);
  if (sur) for (const s of BOTH) panel(b, f, u + s * (r + .065) - .065, u + s * (r + .065) + .065, y, top, d + .06, pale);
  const p = (q, i, e) => { const t = i / n * Math.PI; return f(u + Math.cos(t) * q, top + Math.sin(t) * q, d + e); };
  if (arch) for (let i = 0; i < n; i++) { if (i % 2 === 0) addQuad(b, f(u, top, d + .02), p(r, i, .02), p(r, i + 1, .02), p(r, i + 2, .02), hex, k); if (sur) addQuad(b, p(r, i, .06), p(r + .14, i, .06), p(r + .14, i + 1, .06), p(r, i + 1, .06), pale); }
  else if (sur) bar(b, f, u - r - .13, u + r + .13, top, top + .16, d, d + .12, pale);
  for (let i = 1; i < bars; i++) panel(b, f, u - r + w * i / bars - .03, u - r + w * i / bars + .03, y, arch && bars === 2 ? y + h : top, d + .05, frame);
  for (const t of [.42, .8]) panel(b, f, u - r, u + r, y + (top - y) * t - .025, y + (top - y) * t + .025, d + .052, frame);
  if (shut) for (const s of BOTH) { const c = u + s * (r + .13 + w * .24); panel(b, f, c - w * .22, c + w * .22, y, top, d + .05, jitter(b, shutter, .06)); for (const t of [.12, .5, .88]) panel(b, f, c - w * .17, c + w * .17, y + (top - y) * t - .03, y + (top - y) * t + .03, d + .062, shade(shutter, .65)); }
}

// A block with a stone foot, floor bands, a corbelled parapet and a flat roof. sides: which walls show, [u0, u1] cuts.
function block(x0, x1, z0, z1, top, { roofHex = deck, front = [[x0, x1]], back = [[-x1, -x0]], left = [[z0, z1]], right = [[-z1, -z0]], foot = 1.2, tall = true } = {}) {
  addBox(b, x0 + .05, x1 - .05, 0, top - .6, z0 + .05, z1 - .05, shade(cream, .6)); addQuad(b, [x0, top - .55, z1], [x1, top - .55, z1], [x1, top - .55, z0], [x0, top - .55, z0], roofHex);
  for (const [f, cuts, fr] of [[wallFrame('front', z1), front, 1], [wallFrame('back', -z0), back, 0], [wallFrame('left', -x0), left, 0], [wallFrame('right', x1), right, 0]]) for (const [a, c] of cuts) {
    panel(b, f, a, c, 0, foot, .05, stoneD); ashlar(f, a, c, foot, F + .7, .06, fr ? 1.6 : 2.4, fr ? .7 : 1); bar(b, f, a, c, F + .7, F + .86, 0, .16, pale); panel(b, f, a, c, F + .86, top - .6, 0, cream); if (tall) bar(b, f, a, c, F + 3.72, F + 3.9, 0, .12, pale);
    bar(b, f, a - .12, c + .12, top - .62, top, -.3, .26, pale); for (let u = a + .3; u < c - .2; u += 1.2) bar(b, f, u, u + .4, top - .95, top - .62, 0, .2, stone); addQuad(b, f(c, top - .55, -.3), f(a, top - .55, -.3), f(a, top, -.3), f(c, top, -.3), shade(pale, .8));
  }
}
const quoin = (f, u, s, y0, y1) => { for (let i = 0; y0 + i * .7 < y1 - .3; i++) { const w = i % 2 ? .45 : .7; panel(b, f, s > 0 ? u : u - w, s > 0 ? u + w : u, y0 + i * .7 + .01, Math.min(y1, y0 + (i + 1) * .7) - .01, .03, jitter(b, stone, .12)); } };

const TB = F + 8.7, TT = F + 11, TE = F + 9.4, TW = F + 5.9;     // tops of the body, front towers, east block, west wing
// Body, behind the towers and the entrance hall.
block(-21.5, 12, -9, 8.7, TB, { front: [[-13.6, -9.4], [-1, 3]], back: [[-12, 21.5]], left: [[-9, 8.7]], right: [] });
{ const f = wallFrame('front', 8.7), k = wallFrame('back', 9); for (const x of [-11.5, 1]) { win(f, x, F + 1.1, 1.5, 2.3); win(f, x, F + 4.3, 1.4, 2.1, { arch: false, shut: true }); }
  for (const u of [-10.4, 1.2, 9, 12.4, 15.8, 19.2]) win(k, u, F + 1.2, 1.3, 2, { arch: false }); for (let i = 0; i < 9; i++) win(k, -9.6 + i * 3.6, F + 4.3, 1.3, 2, { arch: false }); for (const u of [-6.2, -2.6]) win(wallFrame('left', 21.5), u, F + 6.2 - (u > -3 ? 0 : 1.9), 1.2, 1.6, { arch: false });
  // Roof plant and walkways seen from the air.
  for (const [x, z, w, d, h] of [[-13.4, -5.6, 3.2, 1.3, 1], [-9.6, -5.6, 2.4, 1.3, 1.1], [4.6, -.6, 6.2, .5, .7], [9.6, -5, 1.6, 2.2, 1.7]]) addBox(b, x - w / 2, x + w / 2, TB - .55, TB - .55 + h, z - d / 2, z + d / 2, 0x9c9a92); for (const x of [-15, -.4]) addBox(b, x - .35, x + .35, TB - .55, TB - .4, -8.6, 8.4, pale); }

// Front towers with blue-grey domes over a square top.
for (const [x, hw, z0, z1, cz] of [[-17.5, 3.9, .8, 9.8, 4.9], [7.5, 4.5, .4, 10.6, 5.2]]) { const f = wallFrame('front', z1);
  block(x - hw, x + hw, z0, z1, TT, { left: x < 0 ? [[z0, z1]] : [[8.7, z1]], right: x < 0 ? [[-z1, -8.7]] : [], back: [] }); for (const s of BOTH) { quoin(f, x + s * hw, -s, F + .9, TT - 1); const g = wallFrame(s > 0 ? 'right' : 'left', hw, x, 0); if (!(x < 0 && s < 0)) panel(b, g, s > 0 ? -z1 : z0, s > 0 ? -z0 : z1, TB - .6, TT - .6, 0, cream); } panel(b, wallFrame('back', -z0), -x - hw, -x + hw, TB - .6, TT - .6, 0, cream);
  { const g = wallFrame('back', -z0); bar(b, g, -x - hw, -x + hw, TT - .62, TT, -.3, .2, pale); for (const s of BOTH) bar(b, wallFrame(s > 0 ? 'right' : 'left', hw, x, 0), s > 0 ? -z1 : z0, s > 0 ? -z0 : z1, TT - .62, TT, -.3, .24, pale); }
  for (const u of [-1.7, 1.7]) { win(f, x + u, F + 1.1, 1.3, 2.3); win(f, x + u, F + 4.3, 1.2, 2, { arch: false, shut: false }); } win(f, x, F + 7.4, 1.5, 2.3, { bars: 2, lit: true }); if (x < 0) for (const u of [2.6, 6]) win(wallFrame('left', hw - x), u, F + 7.3, 1.1, 2);
  const r = 3, n = 20, y = TT - .5; addPolyFrustum(b, { cx: x, cz, y0: y, y1: y + .75, r0: r + .22, r1: r + .22, sides: n, hex: pale });
  const P = (i, j, e = 0) => { const a = i / n * 2 * Math.PI, t = j / 6 * Math.PI / 2; return [x + Math.sin(a) * Math.cos(t) * (r + e), y + .75 + Math.sin(t) * (r * .8 + e), cz + Math.cos(a) * Math.cos(t) * (r + e)]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) addQuad(b, P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), jitter(b, slate, .06)); for (let i = 0; i < n; i += 4) for (let j = 0; j < 5; j++) addQuad(b, P(i - .12, j, .05), P(i + .12, j, .05), P(i + .12, j + 1, .05), P(i - .12, j + 1, .05), shade(slate, 1.35));
  const t = y + .75 + r * .8; addPolyFrustum(b, { cx: x, cz, y0: t - .1, y1: t + .4, r0: .4, r1: .3, sides: 10, hex: pale }); addPolyFrustum(b, { cx: x, cz, y0: t + .4, y1: t + 1.5, r0: .07, r1: .02, sides: 6, hex: 0xb79a5a }); }

// Entrance hall: arched door in stone, a tall window, and the glazed roof behind the gable.
{ const x = -5.2, w = 4.2, zf = 10.9, z0 = 0, y1 = F + 8.1, top = y1 + 2.7, f = wallFrame('front', zf); addBox(b, x - w + .05, x + w - .05, 0, y1, 6, zf - .05, shade(cream, .6));
  ashlar(f, x - w, x + w, 2, F + 4.05, .03, 1.2, .58); panel(b, f, x - w, x + w, 0, 2, .05, stoneD); panel(b, f, x - w, x + w, F + 4.05, y1, 0, cream); bar(b, f, x - w - .1, x + w + .1, F + 4, F + 4.2, 0, .2, pale); for (const s of BOTH) { const g = wallFrame(s > 0 ? 'right' : 'left', w, x, 0), [a, c] = s > 0 ? [-zf, -8.7] : [8.7, zf]; ashlar(g, a, c, 2, F + 4.05, .03, 1.1, .58); panel(b, g, a, c, F + 4.05, y1, 0, cream); quoin(f, x + s * w, -s, F + 4.3, y1); }
  // Arched doorway, recessed, with timber leaves.
  const r = 1.5, hy = F + 2.15, n = 12, p = (q, i, e) => { const a = i / n * Math.PI; return f(x + Math.cos(a) * q, hy + Math.sin(a) * q, e); };
  panel(b, f, x - r, x + r, F, hy, .06, 0x5f4632); for (let i = 0; i < n; i += 2) addQuad(b, f(x, hy, .06), p(r, i, .06), p(r, i + 1, .06), p(r, i + 2, .06), 0xb79e6e, GLOW);
  for (let i = 0; i < n; i++) { const c = jitter(b, 0xb3a68f, .1); addQuad(b, p(r, i, .3), p(r + .45, i, .3), p(r + .45, i + 1, .3), p(r, i + 1, .3), c); addQuad(b, p(r, i + 1, .06), p(r, i, .06), p(r, i, .3), p(r, i + 1, .3), shade(c, .7)); addQuad(b, p(r + .45, i, .06), p(r + .45, i + 1, .06), p(r + .45, i + 1, .3), p(r + .45, i, .3), c); }
  for (const s of BOTH) for (let k = 0; k < 4; k++) bar(b, f, x + s * (r + .225) - .225, x + s * (r + .225) + .225, F + k * .54 + .01, F + (k + 1) * .54 - .01, .06, .3, jitter(b, 0xb3a68f, .1));
  for (let k = 0; k < 6; k++) panel(b, f, x - r + k * .5 + .02, x - r + (k + 1) * .5 - .02, F + .06, hy - .06, .08, jitter(b, 0x6f4c33, .12)); for (const s of BOTH) { panel(b, f, x + s * .72 - .36, x + s * .72 + .36, F + 1.05, F + 1.85, .1, 0xa9b0a4, GLOW); bar(b, f, x + s * .16 - .03, x + s * .16 + .03, F + .85, F + 1.35, .1, .18, 0xb79a5a); } bar(b, f, x - r, x + r, hy - .07, hy + .07, .06, .16, timber);
  for (let i = 1; i < 6; i++) { const a = p(.3, i * 2, .09), c = p(r, i * 2, .09); addStrut(b, a, c, .035, timber); }
  for (const s of BOTH) win(f, x + s * 3.05, F + 1.1, .85, 2, { d: .03 }); bar(b, f, x - 3, x + 3, F + 4.42, F + 5.62, .02, .16, 0x4a3324); bar(b, f, x - 3.1, x + 3.1, F + 5.6, F + 5.74, .02, .24, timber); signText(b, f, '치즈캐슬', x, F + 4.62, .8, { d: .175, bucket: GLOW, gap: .5, hex: 0xf0dfa9 });
  for (const s of [-2.4, 0, 2.4]) win(f, x + s, F + 6.05, 1.1, 1.75, { arch: false, lit: s === 0 });
  addTri(b, f(x - w, y1), f(x + w, y1), f(x, top), cream); const gb = wallFrame('back', -z0); addTri(b, gb(-x - w, y1), gb(-x + w, y1), gb(-x, top), 0x6f8790); panel(b, gb, -x - w, -x + w, TB - .6, y1, 0, cream); bar(b, f, x - w - .2, x + w + .2, y1 - .1, y1 + .14, 0, .25, pale); addPolyFrustum(b, { cx: x, cz: zf - .2, y0: top - .1, y1: top + .9, r0: .3, r1: .08, sides: 8, hex: pale });
  { const q = (r, i, e) => { const a = i / 20 * 2 * Math.PI; return f(x + Math.cos(a) * r, y1 + 1.1 + Math.sin(a) * r, e); }; for (let i = 0; i < 20; i++) { addQuad(b, q(.62, i, .12), q(.78, i, .12), q(.78, i + 1, .12), q(.62, i + 1, .12), timber); if (i % 2 === 0) addQuad(b, f(x, y1 + 1.1, .08), q(.62, i, .08), q(.62, i + 1, .08), q(.62, i + 2, .08), 0xe9dfc4, GLOW); } addStrut(b, f(x, y1 + 1.1, .11), f(x - .28, y1 + 1.36, .11), .03, 0x2e2621); addStrut(b, f(x, y1 + 1.1, .11), f(x + .2, y1 + 1.55, .11), .024, 0x2e2621); }
  for (const s of BOTH) { const n = 9, P = (t, z, e = 0) => [x + s * (w + .1) * (1 - t), y1 + (top - y1) * t + e, z], z = i => zf - .5 + (z0 - .1 - zf + .5) * i / n, q = (...v) => s > 0 ? v : v.reverse();
    for (let i = 0; i < n; i++) { const lit = b.rng() < .2; addQuad(b, ...q(P(0, z(i)), P(0, z(i + 1)), P(1, z(i + 1)), P(1, z(i))), lit ? 0x8fa3a4 : jitter(b, 0x55707a, .1), lit ? GLOW : 0); } for (let i = 0; i <= n; i++) addStrut(b, P(0, z(i), .03), P(1, z(i), .03), .06, 0xb9bdb8); for (const t of [0, .5]) addStrut(b, P(t, z(0), .04), P(t, z(n), .04), .05, 0xb9bdb8);
    const v = [P(0, zf + .15), P(1, zf + .15), P(1, zf - .5), P(0, zf - .5)].map(a => [a[0], a[1] + .12, a[2]]); addQuad(b, ...(s > 0 ? [v[0], v[3], v[2], v[1]] : v), pale); const k = [P(0, zf + .15, -.2), P(0, zf + .15, .12), P(1, zf + .15, .12), P(1, zf + .15, -.2)]; addQuad(b, ...(s > 0 ? k : k.reverse()), pale); } addBox(b, x - .12, x + .12, top - .02, top + .14, z0 - .1, zf, 0xb9bdb8); }

// East block: deeper than the rest, with the restaurant windows and white roof sheets.
block(12, 26.8, -9.8, 11.3, TE, { left: [[10.6, 11.3]] }); panel(b, wallFrame('left', -12), -9.8, 10.6, TB - .6, TE - .6, 0, cream); bar(b, wallFrame('left', -12), -9.8, 11.3, TE - .62, TE, -.3, .2, pale);
{ const f = wallFrame('front', 11.3), k = wallFrame('back', 9.8), r = wallFrame('right', 26.8), y = TE - .53; for (const x of [14.2, 17.7, 21.1, 24.6]) { win(f, x, F + 1, 2, 2.5, { bars: 3, lit: x < 20 }); win(f, x, F + 4.4, 1.4, 2.2, { arch: false, shut: true }); } for (const x of [15.9, 19.4, 22.9]) bar(b, f, x - .3, x + .3, F + .86, TE - .95, 0, .18, shade(pale, .97)); for (const s of BOTH) quoin(f, s > 0 ? 26.8 : 12, -s, F + .9, TE - 1);
  for (const u of [-8.4, -4.2, 0, 4.2, 8]) { win(r, u, F + 1.1, 1.4, 2.2); win(r, u, F + 4.4, 1.3, 2.1, { arch: false }); win(r, u, F - 3.4, 1.4, 1.9, { arch: false, sur: true, d: .08 }); } for (const u of [-25, -21.5, -18]) win(k, u, F + 4.4, 1.3, 2, { arch: false });
  for (const [x0, x1, z0, z1, h, c] of [[13.4, 25.4, -8.9, -4.2, .25, 0x9fb9ba], [13.4, 18.2, -4, 3.2, .9, sheet], [20.2, 25.6, -4, 7.4, 1.2, sheet], [13, 18.6, 4.2, 9.9, .15, 0xa06a4c], [18.8, 25.2, 7.8, 10.6, .2, 0x6d7a80]]) { addBox(b, x0, x1, y, y + h, z0, z1, c); for (let x = x0 + 1.2; x < x1 - .4; x += 1.2) if (h > .5) addBox(b, x - .03, x + .03, y + h, y + h + .06, z0, z1, shade(c, .85)); } addBox(b, 18.3, 20.1, y, y + .1, -4, 7.4, 0x8a9296); }

// West wing: a dark sheet roof behind a pale terrace roof.
block(-33, -21.5, -3, 8, TW, { roofHex: pale, right: [], tall: true }); { const y = TW - .5, f = wallFrame('front', 8); addQuad(b, [-32.4, y + .15, 3.3], [-21.8, y + .15, 3.3], [-21.8, y + 1.2, -2.4], [-32.4, y + 1.2, -2.4], 0x3f444a); for (let i = 1; i < 10; i++) addStrut(b, [-32.4 + i * 1.06, y + .17, 3.3], [-32.4 + i * 1.06, y + 1.22, -2.4], .04, 0x5a6067); addQuad(b, [-21.8, y, -2.4], [-32.4, y, -2.4], [-32.4, y + 1.2, -2.4], [-21.8, y + 1.2, -2.4], 0x3f444a); for (const [x, s] of [[-32.4, -1], [-21.8, 1]]) { const v = [[x, y, 3.3], [x, y, -2.4], [x, y + 1.2, -2.4]]; addTri(b, ...(s > 0 ? v : v.reverse()), 0x50565c); }
  for (const x of [-30.6, -27.3, -24]) { win(f, x, F + 1.1, 1.4, 2.2); win(f, x, F - 3, 1.3, 1.7, { arch: false, d: .08 }); } const l = wallFrame('left', 33); for (const u of [-.4, 2.8, 6]) { win(l, u, F + 1.1, 1.3, 2.2); win(l, u, F - 3, 1.3, 1.7, { arch: false, d: .08 }); } for (const u of [24, 28, 31]) win(wallFrame('back', 3), u, F + 1.1, 1.3, 2, { arch: false }); }

// Two annexes behind, with low red-brown roofs.
for (const [x0, x1, c] of [[-1.2, 5.8, 0x57443f], [8.6, 17, 0x8a4c3d]]) { const z0 = -14.4, y = F + 3.1; addBox(b, x0, x1, 0, y, z0, -9, shade(cream, .92)); addQuad(b, [x0 - .3, y + .95, -8.9], [x1 + .3, y + .95, -8.9], [x1 + .3, y + .1, z0 - .5], [x0 - .3, y + .1, z0 - .5], c); const n = 7; for (let i = 0; i <= n; i++) { const x = x0 - .28 + (x1 - x0 + .56) * i / n; addStrut(b, [x, y + .97, -8.9], [x, y + .12, z0 - .5], .045, shade(c, .7)); } const f = wallFrame('back', .5 - z0); panel(b, f, -x1 - .3, -x0 + .3, y - .1, y + .1, 0, shade(c, .7)); for (const [x, s] of [[x0 - .3, -1], [x1 + .3, 1]]) { const v = [[x, y - .1, -8.9], [x, y - .1, z0 - .5], [x, y + .1, z0 - .5], [x, y + .95, -8.9]]; addQuad(b, ...(s > 0 ? v : v.reverse()), shade(cream, .85)); } const g = wallFrame('back', -z0); bar(b, g, -(x0 + x1) / 2 - .9, -(x0 + x1) / 2 + .9, F, F + 2.2, .02, .08, timber); }

// Paved terrace with a balustrade and a half-round stair on the axis of the door.
const TA = -20.5, TZE = 23.5, TZ = 17, SX = -5.2, SR = 6.6; addBox(b, TA, TZE, 0, F - .03, 8, TZ, shade(stone, .55)); paving(b, TA + .05, TZE - .05, 11.4, TZ - .4, F, { size: 2, hex: 0x9a9084, bed: false }); addQuad(b, [TA, F - .006, 11.42], [TZE, F - .006, 11.42], [TZE, F - .006, 8.6], [TA, F - .006, 8.6], 0x918879);
{ const f = wallFrame('front', TZ); ashlar(f, TA, SX - SR, 2, F - .2, .02, 1.7, .8); panel(b, f, SX - SR, SX + SR, 0, F - .2, 0, stone); ashlar(f, SX + SR, TZE, 0, F - .2, .02, 1.7, .8); for (const s of BOTH) { const g = wallFrame(s > 0 ? 'right' : 'left', s > 0 ? TZE : -TA); ashlar(g, s > 0 ? -TZ : 8.6, s > 0 ? -8.6 : TZ, 0, F - .2, .02, 1.9, .9); } addBox(b, TA - .05, TZE + .05, F - .2, F + .012, TZ - .4, TZ + .08, pale);
  const run = (g, u0, u1) => { const n = Math.max(1, Math.round((u1 - u0) / 3.4)), a = (u1 - u0) / n; for (let i = 0; i < n; i++) { const p = u0 + i * a; bar(b, g, p + .2, p + a - .2, F + .86, F + 1, -.34, -.08, pale); bar(b, g, p + .2, p + a - .2, F + .02, F + .14, -.34, -.08, pale); const m = 6; for (let k = 0; k < m; k++) { const u = p + .42 + k * (a - .84) / (m - 1), q = g(u, F, -.21); addPolyFrustum(b, { cx: q[0], cz: q[2], y0: F + .13, y1: F + .87, r0: .09, r1: .06, sides: 4, hex: 0xc6bfae, capTop: false }); } } for (let i = 0; i <= n; i++) { const q = g(u0 + i * a, F, -.21); addBox(b, q[0] - .22, q[0] + .22, F, F + 1.12, q[2] - .22, q[2] + .22, stone); addBox(b, q[0] - .28, q[0] + .28, F + 1.12, F + 1.22, q[2] - .28, q[2] + .28, pale); } };
  run(f, TA + .2, SX - SR); run(f, SX + SR, TZE - .2); run(wallFrame('right', TZE), -TZ + .2, -11.6); run(wallFrame('left', -TA), 10.2, TZ - .2);
  // Steps in half rings, each .17 lower and .5 wider in radius.
  const n = 14, S = 16; for (let k = 0; k < S; k++) { if (k > n) break; const R1 = 1.8 + k * .34, y = F - (k + 1) * .17, r0 = k ? 1.8 + (k - 1) * .34 : 0; const P = (r, i) => [SX + Math.cos(i / S * Math.PI) * (r + 1.0), TZ + Math.sin(i / S * Math.PI) * (r + 1.0) * .95]; for (let i = 0; i < S; i++) { const [a, c, d, e] = [P(k ? r0 : -1, i), P(k ? r0 : -1, i + 1), P(R1, i + 1), P(R1, i)], h = shade(0xa3988a, k % 2 ? 1.05 : .94); addQuad(b, [e[0], y, e[1]], [a[0], y, a[1]], [c[0], y, c[1]], [d[0], y, d[1]], h); addQuad(b, [d[0], y - (k === n ? 2.5 : .18), d[1]], [e[0], y - (k === n ? 2.5 : .18), e[1]], [e[0], y, e[1]], [d[0], y, d[1]], shade(h, .85)); } }
  signText(b, f, '임실치즈테마파크', 11.5, F - 1.7, 1.05, { d: .1, hex: 0xe9dcb4, gap: .3 }); }
for (const [x, c] of [[14, 0x9c4636], [20.5, 0xc2a35a], [-16.4, 0x9c4636]]) { const z = 14; addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: F + 2.75, r0: .045, r1: .035, sides: 6, hex: timber }); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * Math.PI, e = (i + 1) / 8 * 2 * Math.PI, p = t => [x + Math.sin(t) * 1.45, F + 2.2, z + Math.cos(t) * 1.45], h = i % 2 ? c : 0xd3c8ad; addTri(b, p(a), p(e), [x, F + 2.8, z], h); addTri(b, p(e), p(a), [x, F + 2.72, z], shade(h, .6)); const lo = v => [v[0], v[1] - .2, v[2]]; addQuad(b, lo(p(a)), lo(p(e)), p(e), p(a), h); }
  addPolyFrustum(b, { cx: x, cz: z, y0: F + .7, y1: F + .76, r0: .55, r1: .55, sides: 12, hex: 0x8a6a4c }); for (const s of BOTH) { addBox(b, x + s * .95 - .2, x + s * .95 + .2, F + .42, F + .47, z - .2, z + .2, 0x7a5a40); addBox(b, x + s * 1.15 - .025, x + s * 1.15 + .025, F, F + .85, z - .2, z + .2, 0x7a5a40); addBox(b, x + s * .77 - .02, x + s * .77 + .02, F, F + .42, z - .18, z + .18, 0x7a5a40); } }
// A wedge of holed cheese as an ornament beside the steps.
{ const x = 3.4, z = 14.4, y = F + .35, h = 1.35, A = [x - 1.35, z + .1], B = [x + 1.15, z + .95], C = [x + 1.15, z - .85], yel = 0xc99f3f; addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: y, r0: 1.75, r1: 1.65, sides: 14, hex: stone }); const v = (p, e) => [p[0], y + e, p[1]];
  addQuad(b, v(A, 0), v(B, 0), v(B, h), v(A, h), yel); addQuad(b, v(B, 0), v(C, 0), v(C, h), v(B, h), 0xb4672f); addQuad(b, v(C, 0), v(A, 0), v(A, h), v(C, h), yel); addTri(b, v(A, h), v(B, h), v(C, h), 0xd6b257);
  const l = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / l, uz = (B[1] - A[1]) / l; for (const [u, t, r] of [[1, .55, .16], [1.55, .95, .2], [1.75, .4, .13], [2.2, .72, .19], [2.4, .25, .1]]) for (let i = 0; i < 10; i += 2) { const q = k => { const a = k / 10 * 2 * Math.PI; return [A[0] + ux * (u + Math.cos(a) * r) - uz * .012, y + t + Math.sin(a) * r, A[1] + uz * (u + Math.cos(a) * r) + ux * .012]; }, o = [A[0] + ux * u - uz * .012, y + t, A[1] + uz * u + ux * .012]; addQuad(b, o, q(i), q(i + 1), q(i + 2), 0x7d5c1f); } }
await finishModel(b, id, { fine: 1, quantum: .002 });
