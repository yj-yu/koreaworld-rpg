// Mokpo Bukhang (North Port): the auction hall of the southwest region eco
// friendly fisheries complex on the port's reclaimed quay. Boats land here for
// an indoor auction; sorting, cold storage and offices share the site, which
// is reported as four storeys and 14,366 m2 of floor in all. The plan
// is the largest quayside record of the row, 132 by 23.8 m. Which record holds
// the auction hall, facade, roof, heights and materials are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2020, [.6, .56, .46]), id = 'fport-mokpo-bukhang';
const G = 1.5, F = G + .12, U = 66, V = 11.9, W = 8.75, XC = 48, L2 = F + 6.2, YF = F + 16.9, YR = F + 14.3, TOP = F + 19.6, FL = 3.7;
const white = 0xb9bcb9, silver = 0x98a1a4, grey = 0x7b8487, dark = 0x3b464c, frame = 0x5a666c, glass = 0x436271, teal = 0x2f6f78, navy = 0x2b4a63, stone = 0x85827c;
const f = wallFrame('front', V), r = wallFrame('back', V), L = wallFrame('left', U), R = wallFrame('right', U);
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
function cassette(g, u0, u1, y0, y1, d, hex, w, h) { const nx = Math.max(1, Math.round((u1 - u0) / w)), ny = Math.max(1, Math.round((y1 - y0) / h)), a = (u1 - u0) / nx, c = (y1 - y0) / ny; panel(b, g, u0, u1, y0, y1, d, shade(hex, .5)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) panel(b, g, u0 + i * a + .02, u0 + (i + 1) * a - .02, y0 + j * c + .02, y0 + (j + 1) * c - .02, d + .02, jitter(b, hex, .045)); }

addBox(b, -U, U, 0, F, -V, V, stone); addBox(b, -U, U, 0, G + .06, V, V + 7, 0x7b7a75);
for (let i = 0; i < 22; i++) for (let j = 0; j < 2; j++) { const a = -U + i * 6, z = V + j * 3.5; addQuad(b, [a + .02, G + .08, z + 3.48], [a + 5.98, G + .08, z + 3.48], [a + 5.98, G + .08, z + .02], [a + .02, G + .08, z + .02], jitter(b, 0x86847e, .06)); }
for (let i = 0; i < 22; i++) { const a = -U + i * 6; addQuad(b, [a, G + .1, V + 5.6], [a + 4, G + .1, V + 5.6], [a + 4, G + .1, V + 5.4], [a, G + .1, V + 5.4], 0xa08738); }

// Auction hall: twelve sectional doors under a hung canopy, office ribbon above.
const word = ['입고', '선어', '활어', '경매장', '갈치', '조기', '민어', '낙지', '꽃게', '병어', '포장', '출고'];
for (let i = 0; i < 12; i++) {
  const u0 = -U + i * W, u1 = u0 + W, c = (u0 + u1) / 2;
  const mid = i === 6;
  if (!mid) { // sectional door, or a lit view inside
    const open = i % 4 === 3; bar(b, f, c - 3.2, c - 2.95, F, F + 4.45, 0, .2, frame); bar(b, f, c + 2.95, c + 3.2, F, F + 4.45, 0, .2, frame); bar(b, f, c - 3.2, c + 3.2, F + 4.2, F + 4.45, 0, .2, frame);
    if (open) { const D = 5, y1 = F + 4.2, g = wallFrame('front', V - D, c); panel(b, g, -2.95, 2.95, F, y1, 0, 0x9fa9a8); slab(c - 2.95, c + 2.95, y1, y1 + .1, V - D, V, 0x8b9393); addBox(b, c - 2.95, c + 2.95, F, F + .015, V - D, V, 0x6f8780); for (const s of BOTH) { const q = [[c + s * 2.95, F, V], [c + s * 2.95, F, V - D], [c + s * 2.95, y1, V - D], [c + s * 2.95, y1, V]]; addQuad(b, ...(s < 0 ? q : q.reverse()), 0xa5adab); } for (const z of [1.2, 3.4]) slab(c - 2, c + 2, y1 - .16, y1 - .06, V - z - .12, V - z + .12, 0xfff2da, GLOW); for (let k = 0; k < 8; k++) { const x = c - 2.1 + (k % 4) * 1.35, z = V - 3.6 + (k >> 2) * 1.5, h = .22 * (1 + (k * 5 + i) % 3); addBox(b, x - .42, x + .42, F, F + h, z - .3, z + .3, jitter(b, k % 3 ? 0x3c667f : 0x9d957f, .08)); addQuad(b, [x - .36, F + h + .012, z + .24], [x + .36, F + h + .012, z + .24], [x + .36, F + h + .012, z - .24], [x - .36, F + h + .012, z - .24], jitter(b, 0xa6b6ba, .08)); } panel(b, g, -1.4, 1.4, F, F + 2.9, .04, 0x6f7d82); }
    else for (let k = 0; k < 7; k++) { panel(b, f, c - 2.95, c + 2.95, F + k * .6, F + k * .6 + .56, .06, jitter(b, 0x8a979b, .04)); panel(b, f, c - 2.95, c + 2.95, F + k * .6 + .56, F + k * .6 + .6, .03, 0x4b565b); if (k === 3) for (const u of [-2, -.7, .7, 2]) panel(b, f, c + u - .45, c + u + .45, F + k * .6 + .1, F + k * .6 + .46, .075, 0x7e9aa3, GLOW); }
    for (const [a, e] of [[u0, c - 3.2], [c + 3.2, u1]]) { cassette(f, a, e, F + 1, L2 - .1, 0, white, 1.3, 1.6); panel(b, f, a, e, F, F + 1, .03, stone); } cassette(f, c - 3.2, c + 3.2, F + 5.3, L2 - .1, 0, white, 3.2, .8); bar(b, f, c - 3.2, c + 3.2, F + 4.45, F + 5.3, 0, .2, 0x3f5d6a);
    for (const s of BOTH) { addPolyFrustum(b, { cx: c + s * 3.45, cz: V + .7, y0: G, y1: G + 1.1, r0: .11, r1: .11, sides: 6, hex: 0xa08738 }); }
    signText(b, f, word[i], c, F + 4.6, .56, { d: .23, bucket: GLOW, gap: .3, hex: 0xe6e2d5 });
  }
  // Two upper floors: ribbon windows behind white fins.
  for (const y of [L2, L2 + FL]) { cassette(f, u0, u1, y, y + 1.1, .1, silver, 3, 1.1); curtainWall(b, f, u0, u1, y + 1.1, y + FL, { cols: 5, rows: 1, glass, frame, lit: .4, d: .02, bar: .06, depth: .08 }); }
  panel(b, f, u0, u1, L2 + 2 * FL, YF, .1, white); for (let k = 0; k < 5; k++) bar(b, f, u0 + k * 1.75 - .07, u0 + k * 1.75 + .07, L2 + .9, L2 + 2 * FL + .3, .1, .62, k ? white : teal);
}
for (const k of [1, 2]) bar(b, f, -U, XC - 9, L2 + k * FL + .02, L2 + k * FL + .16, .1, .62, white); bar(b, f, -U, XC - 9, L2 - .16, L2 + .1, .02, .5, teal);
// Hung canopy with tie rods.
for (const [a, c] of [[-U, -14.1], [-4.2, 39]]) { slab(a, c, F + 5.25, F + 5.45, V, V + 3.6, silver); bar(b, wallFrame('front', V + 3.6), a, c, F + 5.15, F + 5.55, 0, .06, teal); const n = Math.round((c - a) / 9); for (let i = 0; i <= n; i++) { const x = Math.min(c - .3, Math.max(a + .3, a + i * (c - a) / n)); addStrut(b, [x, L2 + .8, V + .1], [x, F + 5.45, V + 3.3], .035, grey); if (i < n) slab(x + 2.5, x + 6, F + 5.17, F + 5.25, V + 1.7, V + 2, 0xfff0d2, GLOW); } }

// Entrance tower between the doors: glass blade with a slanted crown.
{ const c = -9.13, h = 4.9, Q = V + 3, g = wallFrame('front', Q, c), y = u => TOP + 1 + u * .32; for (const s of BOTH) { const e = c + s * h, q = [[e, F, Q], [e, F, V - 5], [e, y(s * h), V - 5], [e, y(s * h), Q]]; addQuad(b, ...(s > 0 ? q : q.reverse()), white); }
  addQuad(b, [c - h, y(-h), Q], [c + h, y(h), Q], [c + h, y(h), V - 5], [c - h, y(-h), V - 5], teal); { const e = wallFrame('back', -(V - 5), c); addQuad(b, e(-h, F + 12, 0), e(h, F + 12, 0), e(h, y(-h), 0), e(-h, y(h), 0), white); }
  curtainWall(b, g, -h + .6, h - .6, F + 3.3, TOP - 3.4, { cols: 5, rows: 6, glass, frame, lit: .55, d: 0, bar: .08, depth: .14 }); for (const s of BOTH) bar(b, g, s * (h - .3) - .3, s * (h - .3) + .3, F, TOP - 3.4, 0, .22, white);
  addQuad(b, g(-h, TOP - 3.4, .16), g(h, TOP - 3.4, .16), g(h, y(h), .16), g(-h, y(-h), .16), navy); addQuad(b, g(-h, y(-h), .16), g(h, y(h), .16), g(h, y(h), 0), g(-h, y(-h), 0), teal); addQuad(b, g(-h, TOP - 3.4, 0), g(h, TOP - 3.4, 0), g(h, TOP - 3.4, .16), g(-h, TOP - 3.4, .16), dark); for (const s of BOTH) { const q = [g(s * h, TOP - 3.4, 0), g(s * h, y(s * h), 0), g(s * h, y(s * h), .16), g(s * h, TOP - 3.4, .16)]; addQuad(b, ...(s < 0 ? q.reverse() : q), navy); }
  signText(b, g, '목포 북항', 0, TOP - 2.5, 1.75, { d: .19, bucket: GLOW, gap: .14, hex: 0xeeeadd, w: .13 });
  panel(b, g, -h + .6, h - .6, F, F + 2.6, .02, 0x86a1a8, GLOW); for (let k = 0; k <= 6; k++) { const u = -h + .6 + k * (2 * h - 1.2) / 6; bar(b, g, u - .05, u + .05, F, F + 2.6, .02, .14, frame); } for (const u of [-.32, .24]) bar(b, g, u, u + .06, F + .85, F + 1.6, .14, .22, 0xb6b9b5); slab(c - h - .4, c + h + .4, F + 2.7, F + 3.1, Q, V + 5.6, white); slab(c - h - .44, c + h + .44, F + 2.82, F + 2.94, Q, V + 5.64, teal); for (let k = 0; k < 4; k++) slab(c - 3.2 + k * 2 - .15, c - 3.2 + k * 2 + .45, F + 2.66, F + 2.705, V + 4, V + 4.3, 0xfff0d2, GLOW); addBox(b, c - h - .4, c + h + .4, 0, F - .02, V, V + 5.7, 0x97948c); }

// Name along the upper band.
bar(b, f, 5.5, 31, YF - 2.85, YF - .45, .1, .7, navy); signText(b, f, '수산종합지원단지', 18.3, YF - 2.5, 1.7, { d: .72, bucket: GLOW, gap: .75, hex: 0xeeeadd, w: .13 }); bar(b, f, -49, -29, YF - 2.85, YF - .45, .1, .7, teal); signText(b, f, '수산물 위판장', -39, YF - 2.5, 1.7, { d: .72, bucket: GLOW, gap: .75, hex: 0xeeeadd, w: .15 });

// Cold store at the right end: tall, windowless, with a fish on the wall.
{ const x0 = XC - 9, c = (x0 + U) / 2, h = (U - x0) / 2, g = wallFrame('front', V + .5, c); addBox(b, x0, U, F, TOP, -V, V + .5, 0x86949a); addBox(b, x0 - .12, U + .1, TOP, TOP + .35, -V - .1, V + .65, teal);
  for (const [q, w] of [[g, h], [wallFrame('right', U), V], [wallFrame('back', V, c), h]]) { const n = Math.round(w / 1.5), a = 2 * w / n; for (let i = 0; i < n; i++) panel(b, q, -w + i * a + .03, -w + (i + 1) * a - .03, F + 1.1, TOP - .05, .03, jitter(b, 0x9ba7aa, .05)); panel(b, q, -w, w, F, F + 1.1, .03, stone); }
  const P = (x, y) => [x * 1.15, F + 10.6 + y * 1.15], T = (q, hex, d = .06) => { const p = q.map(([x, y]) => { const [u, v] = P(x, y); return g(u, v, d); }); for (let i = 1; i < p.length - 1; i++) addTri(b, p[0], p[i], p[i + 1], hex); };
  const N = 14, top = x => 1.9 * Math.sin(Math.PI * (x + 6) / 11.4) ** .8; for (let i = 0; i < N; i++) { const a = -5.9 + i * 10.6 / N, e = a + 10.6 / N, ta = top(a), te = top(e); T([[a, 0], [e, 0], [e, te], [a, ta]], navy); T([[a, -ta * .9], [e, -te * .9], [e, 0], [a, 0]], shade(0x5d8ea0, 1 + (i % 2) * .08)); }
  T([[4.4, -.35], [7.4, -2.5], [6.6, 0], [4.4, .35]], navy); T([[4.4, .35], [6.6, 0], [7.4, 2.5]], navy); T([[-1.6, 1.8], [1.9, 1.7], [1.2, 3], [-.6, 2.9]], navy, .055); T([[-2.4, -.4], [-.2, -1.1], [-.9, .1]], 0x8fb0b8, .075); T([-4.6].flatMap(x => [0, 1, 2, 3, 4, 5].map(k => [x + .3 * Math.cos(k * Math.PI / 3), .5 + .3 * Math.sin(k * Math.PI / 3)])), 0xc6c9c0, .075);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) { const a = -9.6 + i * 1.6, y = x => -4.2 - k * .75 + .28 * Math.sin(x * .9 + k); T([[a, y(a)], [a + 1.6, y(a + 1.6)], [a + 1.6, y(a + 1.6) + .3], [a, y(a) + .3]].map(([x, z]) => [x, z]), k % 2 ? teal : navy); }
  for (const u of [-6.4, 6.4]) { bar(b, g, u - 1.7, u + 1.7, F, F + 3, .03, .2, 0x4e5a60); panel(b, g, u - 1.45, u + 1.45, F + .05, F + 2.8, .21, 0xa7afad); bar(b, g, u + 1.1, u + 1.2, F + 1, F + 1.7, .21, .32, dark); } signText(b, g, '저온창고', 0, F + 1.35, .85, { d: .05, gap: .3, hex: 0x2c5064 });
  for (const x of [46, 52, 58]) { addBox(b, x - 1.6, x + 1.6, TOP + .35, TOP + 1.9, -6, -2, silver); for (const s of BOTH) addPolyFrustum(b, { cx: x + s * .8, cz: -4, y0: TOP + 1.9, y1: TOP + 2.15, r0: .6, r1: .6, sides: 10, hex: 0x4d585d }); } }

// Roof rising to the quay, deep eave on raking struts.
{ const x1 = XC - 9, zf = V + 2.8, zr = -V - .4, k = (YF - YR) / (2 * V), y = z => YF + (z - V) * k, n = 21, a = (x1 + U + .4) / n; for (let i = 0; i < n; i++) { const x0 = -U - .4 + i * a, x = x0 + a; addQuad(b, [x0, y(zf) + .3, zf], [x - .1, y(zf) + .3, zf], [x - .1, y(zr) + .3, zr], [x0, y(zr) + .3, zr], jitter(b, 0x6e7f86, .05)); addQuad(b, [x - .1, y(zf) + .34, zf], [x, y(zf) + .34, zf], [x, y(zr) + .34, zr], [x - .1, y(zr) + .34, zr], 0x55646b); }
  bar(b, wallFrame('front', zf), -U - .4, x1, y(zf) - .1, y(zf) + .36, 0, .05, white); addQuad(b, [-U - .4, y(V), V], [x1, y(V), V], [x1, y(zf) - .1, zf], [-U - .4, y(zf) - .1, zf], 0x8b9496); bar(b, wallFrame('back', -zr), -x1, U + .4, y(zr) - .3, y(zr) + .32, 0, .1, silver);
  const e = -U - .4; addQuad(b, [e, y(zr) - .15, zr], [e, y(zf) - .1, zf], [e, y(zf) + .36, zf], [e, y(zr) + .36, zr], white);
  for (let i = 0; i <= 11; i++) { const x = -U + .3 + i * 8.7; if (i === 6 || i === 7 || x > x1 || (x > -50 && x < -28) || (x > 4 && x < 32)) continue; for (const s of BOTH) if (x + s * .9 > -U && x + s * .9 < x1) addStrut(b, [x, L2 + 2 * FL + .1, V + .5], [x + s * .9, y(zf) - .15, zf - .35], .07, white); }
  for (const x of [-52, -36, -20, 10, 26]) { addBox(b, x - 3, x + 3, y(-3), y(-3) + 1.5, -6, -2, silver); for (const s of BOTH) addPolyFrustum(b, { cx: x + s * 1.5, cz: -4, y0: y(-3) + 1.5, y1: y(-3) + 1.72, r0: .8, r1: .8, sides: 10, hex: 0x4d585d }); } }
// Left end and the back, which stands close against lower sheds.
cassette(L, -V, V, F + 1, L2, 0, white, 3, 1.75); panel(b, L, -V, V, F, F + 1, .03, stone); { const y = z => YF + (z - V) * (YF - YR) / (2 * V), n = 8, a = 2 * V / n; for (let i = 0; i < n; i++) { const u = -V + i * a; addQuad(b, L(u + .02, L2, .02), L(u + a - .02, L2, .02), L(u + a - .02, y(u + a), .02), L(u + .02, y(u), .02), jitter(b, silver, .05)); } panel(b, L, -V, V, L2, YR, 0, dark); }
for (const u of [-7, 0, 7]) for (const y of [L2, L2 + FL]) curtainWall(b, L, u - 2.4, u + 2.4, y + 1.1, y + 3.2, { cols: 3, rows: 1, glass, frame, lit: .4, d: .04, bar: .06, depth: .1 }); bar(b, L, 5, 7, F, F + 2.6, .04, .16, frame); panel(b, L, 5.1, 6.9, F + .04, F + 2.5, .17, 0x6f7f85); signText(b, L, '목포 북항', -3.5, F + 2.6, 1.5, { d: .05, hex: 0x2c5064, gap: .3, w: .13 });
{ const n = 12, a = (XC - 9 + U) / n; for (let i = 0; i < n; i++) { const u = -(XC - 9) + i * a; panel(b, r, u + .03, u + a - .03, F + 1, L2 + 5.6, .02, jitter(b, white, .04)); panel(b, r, u, u + a, F, F + 1, .02, stone); panel(b, r, u, u + a, L2 + 5.6, YR, 0, 0x7d9199); if (i % 2) { bar(b, r, u + 1.6, u + a - 1.6, L2 + .4, L2 + 2, .02, .12, frame); panel(b, r, u + 1.75, u + a - 1.75, L2 + .55, L2 + 1.85, .13, glass); } bar(b, r, u - .06, u + .06, F, YR, 0, .16, grey); } }

// Quay gear: box stacks, pallet trucks, lamps, bollards.
const tone = [0x3c667f, 0x9d957f, 0x3c667f, 0x774a3b]; for (const [x, z, k] of [[-58, 5, 5], [-56.9, 5.1, 3], [-40, 5, 4], [-22, 4.9, 6], [-20.9, 5, 4], [6, 5, 5], [7.1, 5.1, 5], [24, 5, 3], [33, 5, 6]]) for (let j = 0; j < k; j++) addBox(b, x - .45 - .02 * (j % 2), x + .45 + .02 * (j % 2), G + .08 + j * .3, G + .36 + j * .3, V + z - .32, V + z + .32, jitter(b, tone[k % 4], .12));
for (const x of [-48, -28, 14, 44]) { addPolyFrustum(b, { cx: x, cz: V + 6.4, y0: G, y1: G + 6.6, r0: .1, r1: .06, sides: 7, hex: grey }); addStrut(b, [x, G + 6.5, V + 6.4], [x, G + 6.7, V + 5], .05, grey); slab(x - .15, x + .15, G + 6.62, G + 6.74, V + 4.5, V + 5.1, 0xffeccb, GLOW); }
await finishModel(b, id, { fine: 1, quantum: .004 });
