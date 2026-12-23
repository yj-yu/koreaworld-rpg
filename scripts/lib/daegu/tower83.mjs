// 83 Tower on the Duryu hill: plain octagonal concrete shaft on a two step octagonal base, bowl shaped observation
// head with green ribbed roof skirts, red and white mast. Forms, colours and proportions read from an aerial view.
import { createLeveled, addBox, addStrut, addPolyFrustum, slab, walls, GLASS, GLOW, tube } from '../leveled-kit.mjs';
import { ngon, loft, grow, plate, curtain, steps, edge, mix } from './shapes.mjs';

export function tower83() {
  const L = createLeveled({ matte: { rough: .82, metal: .02 }, emissive: [1, .84, .6] }), { b, d } = L;
  const C = { con: 0xd2cdbf, conS: 0xb3b1a9, dark: 0x5e6466, rim: 0xd6d4cd, base: 0xb9b0a0, stone: 0x8f8a80, glass: 0x35505f, red: 0xb5483c, grn: 0x4f8a6c, grnD: 0x3f7259, band: 0xb4bab8 };
  const K = 1 / Math.cos(Math.PI / 8), oct = r => ngon(r * K); // r = distance to the flat sides
  // Base: lower step 34 m across with an entrance, upper step 27 m with a green roof.
  const wing = [[-16.5, -8.5], [-23, -8], [-28, -1], [-9, 20], [-6.5, 17], [-16.8, 6.8]];
  walls(wing, e => { e.quad(b, 0, e.len, -12, 7.4, 0, C.base); e.bar(b, 0, e.len, 7, 8, 0, .2, C.rim); for (let y = 1; y < 7; y += 1.5) e.quad(d, 0, e.len, y, y + .04, .02, C.conS); }); slab(b, wing, 7.6, 0xb8b09d);
  const low = oct(17), up = oct(13);
  walls(low, (e, i) => {
    e.quad(b, 0, e.len, -12, .6, .15, C.stone); e.quad(b, 0, e.len, .6, 10, -.1, C.dark);
    for (const [y0, y1] of [[1.2, 4.3], [5.4, 8.6]]) curtain(L, e, { s0: .5, s1: e.len - .5, y0, y1, bay: 2.2, rows: 1, glass: C.glass, lit: k => (k * 3 + i + y0) % 4 < 1, depth: .16 });
    for (const y of [.6, 4.3, 8.6]) e.bar(b, 0, e.len, y, y + (y > 8 ? 1.4 : 1), 0, .3, y > 8 ? C.rim : C.base); e.bar(b, -.12, e.len + .12, 10, 10.9, -.5, .35, C.rim); e.quad(b, 0, e.len, 10, 10.9, -.5, C.conS);
    for (let k = 0; k <= 5; k++) { const c = Math.min(e.len - .25, Math.max(.25, e.len * k / 5)); e.bar(k % 5 ? d : b, c - .25, c + .25, .6, 8.6, 0, .4, C.base); }
  });
  slab(b, grow(low, -.4), 10.1, 0xb8b09d, { holes: [grow(up, .02)] });
  walls(up, (e, i) => { e.quad(b, 0, e.len, 10, 15, -.06, C.base); curtain(L, e, { s0: .6, s1: e.len - .6, y0: 10.7, y1: 13.6, bay: 1.9, rows: 1, glass: C.glass, lit: k => (k + i) % 3 === 0 }); e.bar(b, -.1, e.len + .1, 14.4, 15.7, -.35, .3, C.rim); e.quad(b, 0, e.len, 15, 15.7, -.35, C.conS); for (const h of [.35, .7, 1.05]) e.quad(d, 0, e.len, 15.7 + h, 15.75 + h, 0, 0xaab0b2); const n = 6; for (let k = 0; k <= n; k++) e.quad(d, e.len * k / n - .04, e.len * k / n + .04, 15.7, 16.8, .02, 0xaab0b2); });
  slab(b, grow(up, -.3), 15.05, C.grn);
  for (const [x, z, w, q] of [[-8.6, -2, 1.4, 1.8], [-6.8, 3.4, 1.1, .8], [7, -4.4, .8, 1.2], [8.6, 1.6, .7, .7]]) { addBox(b, x - w, x + w, 15, 16.7, z - q, z + q, C.band); for (let k = 0; k < 3; k++) addBox(d, x - w - .04, x + w + .04, 15.3 + k * .45, 15.45 + k * .45, z - q - .04, z + q + .04, 0x82878a); }
  // Entrance hall on the south-east side toward the fountain court.
  { const e = walls(low, () => {}), c = Math.SQRT1_2, T = (u, v) => [c * u - c * v, c * u + c * v], box = (u0, u1, v0, v1, y0, y1, hex, top = hex, k = 0) => { const r = [T(u0, v0), T(u1, v0), T(u1, v1), T(u0, v1)]; walls(r, g => g.quad(b, 0, g.len, y0, y1, 0, hex, k)); slab(b, r, y1, top); return r; };
    const r = box(16.5, 24.5, -5, 5, -12, .3, C.stone); walls([T(17, -4.6), T(23.6, -4.6), T(23.6, 4.6), T(17, 4.6)], (g, i) => { if (i < 3) curtain(L, g, { y0: .3, y1: 4.6, bay: 1.5, rows: 2, glass: 0x2f4450, lit: (k, q) => q === 0 && k % 2 === 0 }); }); box(16.4, 25.4, -5.6, 5.6, 4.6, 5.3, 0x6b7072, 0x5c6266); const q = [T(16.4, -5.6), T(25.4, -5.6), T(25.4, 5.6), T(16.4, 5.6)]; slab(b, q, 4.6, C.conS, { down: true }); const g = edge(T(24.5, -5), T(24.5, 5), 1); steps(b, g.p(0, 0, 1)[0] > g.p(0, 0)[0] ? g : edge(T(24.5, 5), T(24.5, -5), 1), 0, 10, .3, 4, { hex: 0xb4aea2 }); }
  // Shaft: eight plain faces with fine lift joints, narrow light slots, lamps near the foot.
  const sr = y => 5.15 - (y - 15) * .0035, S0 = oct(sr(15)), S1 = oct(sr(108)); loft(b, S0, 15, S1, 108, C.con); loft(b, oct(5.5), 15, oct(5.5), 16.6, C.rim); slab(b, oct(5.5), 16.6, C.rim);
  for (let y = 21; y < 104; y += 4.2) { const p = oct(sr(y) + .02); for (let i = 0; i < 8; i++) { const [q, r] = [p[i], p[(i + 1) % 8]]; d.pushQuad(0, [q[0], y, q[1]], [q[0], y + .1, q[1]], [r[0], y + .1, r[1]], [r[0], y, r[1]], C.conS, [q[0] + r[0], 0, q[1] + r[1]]); } }
  for (let i = 0; i < 8; i += 2) for (let y = 24; y < 100; y += 12.6) { const a = i * Math.PI / 4, n = [Math.cos(a), Math.sin(a)], r = sr(y) + .04, p = (o, v) => [n[0] * r - n[1] * o, v, n[1] * r + n[0] * o]; b.pushQuad(0, p(-.35, y), p(-.35, y + 2.2), p(.35, y + 2.2), p(.35, y), C.dark, [n[0], 0, n[1]]); }
  // Bowl: window bands between stepped rings that widen upward.
  const ringBand = (r0, y0, r1, y1, hex, k = 0) => loft(b, oct(r0), y0, oct(r1), y1, hex, k);
  ringBand(5, 100, 5.4, 103.5, C.con); ringBand(5.4, 103.5, 8.4, 106.5, C.conS);
  const B = [[8.4, 106.5], [10.4, 111], [12.2, 115.5], [13.5, 120]];
  B.forEach(([r, y], i) => { const r1 = r + [1, 1, .8, .7][i], y1 = y + 4.5, o = r + .45; ringBand(o - .2, y - .1, o, y, C.conS); ringBand(o, y, o, y + 1.35, C.band); ringBand(o, y + 1.35, r + .1, y + 1.6, C.rim); loft(b, oct(r + .1), y + 1.6, oct(r1), y1, C.glass, GLASS);
    const a = oct(r + .16), c = oct(r1 + .06), n = 4 + i; for (let k = 0; k < 8; k++) for (let j = 0; j < n; j++) { const f = (P, t, h) => { const m = mix(P[k], P[(k + 1) % 8], t); return [m[0], h, m[1]]; }, N = [Math.cos((k + 1) * Math.PI / 4), -.2, Math.sin((k + 1) * Math.PI / 4)]; (j ? d : b).pushQuad(0, f(a, j / n, y + 1.6), f(c, j / n, y1), f(c, j / n + .035, y1), f(a, j / n + .035, y + 1.6), C.rim, N); if ((k * 3 + j + i) % 5 === 0) b.pushQuad(GLOW, f(a, (j + .15) / n, y + 1.8), f(c, (j + .15) / n, y1 - .2), f(c, (j + .9) / n, y1 - .2), f(a, (j + .9) / n, y + 1.8), 0x7c8078, N); } });
  ringBand(14.2, 124.4, 14.9, 124.6, C.conS); ringBand(14.9, 124.6, 14.9, 126.6, C.band); slab(b, oct(14.9), 126.6, C.rim, { holes: [oct(14)] });
  // Green roof skirts with white ribs.
  const skirt = (r0, y0, r1, y1, ribs) => { ringBand(r0, y0, r1, y1, C.grn); const a = oct(r0), c = oct(r1); for (let i = 0; i < 8; i++) for (let k = 0; k < ribs; k++) { const t = (k + .5) / ribs, p = mix(a[i], a[(i + 1) % 8], t), q = mix(c[i], c[(i + 1) % 8], t); addStrut(b, [p[0], y0 + .1, p[1]], [q[0], y1 + .1, q[1]], .13, C.rim); } for (let i = 0; i < 8; i++) addStrut(b, [a[i][0], y0 + .08, a[i][1]], [c[i][0], y1 + .08, c[i][1]], .1, C.rim); };
  ringBand(14, 126.6, 14, 126.1, C.grnD); skirt(14, 126.1, 10, 131.5, 3);
  ringBand(10, 131.5, 10, 134.6, C.glass, GLASS); ringBand(10.6, 134.4, 10.8, 134.6, C.conS); ringBand(10.8, 134.6, 10.8, 136.8, C.band); slab(b, oct(10.8), 136.8, C.rim, { holes: [oct(10)] }); { const p = oct(10.05); for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) { const q = mix(p[i], p[(i + 1) % 8], k / 4), r = mix(p[i], p[(i + 1) % 8], k / 4 + .05), N = [q[0], 0, q[1]]; b.pushQuad(0, [q[0], 131.5, q[1]], [q[0], 134.5, q[1]], [r[0], 134.5, r[1]], [r[0], 131.5, r[1]], C.rim, N); if ((i + k) % 3 === 0) { const u = mix(p[i], p[(i + 1) % 8], k / 4 + .23); b.pushQuad(GLOW, [r[0] * 1.002, 131.8, r[1] * 1.002], [r[0] * 1.002, 134.2, r[1] * 1.002], [u[0] * 1.002, 134.2, u[1] * 1.002], [u[0] * 1.002, 131.8, u[1] * 1.002], 0x7c8078, N); } } }
  skirt(10, 136.4, 7, 141.5, 2);
  ringBand(7, 141.5, 6.8, 150.6, C.band); for (const y of [143, 146.2]) { ringBand(7.02, y, 7, y + 2, C.glass, GLASS); const p = oct(7.06); for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) { const q = mix(p[i], p[(i + 1) % 8], k / 3), r = mix(p[i], p[(i + 1) % 8], k / 3 + .06); d.pushQuad(0, [q[0], y, q[1]], [q[0], y + 2, q[1]], [r[0], y + 2, r[1]], [r[0], y, r[1]], C.rim, [q[0], 0, q[1]]); } }
  ringBand(7.3, 150.4, 7.5, 150.6, C.conS); ringBand(7.5, 150.6, 7.5, 152.8, C.rim); slab(b, oct(7.5), 152.8, C.rim, { holes: [oct(6.9)] }); ringBand(6.9, 152.4, 1.6, 153.4, C.grn);
  for (const [r, y] of [[14.95, 125.5], [10.85, 135.6]]) loft(b, oct(r), y, oct(r), y + .22, 0xffe6b8, GLOW);
  // Red steel around the foot of the mast.
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2; addStrut(i % 2 ? d : b, [Math.cos(a) * 3, 153, Math.sin(a) * 3], [Math.cos(a) * .9, 158, Math.sin(a) * .9], .12, C.red); }
  // Mast: 49 m of steel lattice, then a pole; red and white bands.
  const lv = [153, 158, 163, 168, 173, 178, 183], w = y => 1.75 - (y - 153) * .034;
  for (let k = 0; k + 1 < lv.length; k++) { const y0 = lv[k], y1 = lv[k + 1], a = w(y0), c = w(y1), hex = k % 2 ? 0xd6d4cd : C.red; for (let i = 0; i < 4; i++) { const S = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = S[i], q = S[(i + 1) % 4]; addStrut(b, [p[0] * a, y0, p[1] * a], [p[0] * c, y1, p[1] * c], .19, hex); addStrut(b, [p[0] * a, y0, p[1] * a], [q[0] * c, y1, q[1] * c], .1, hex); addStrut(b, [p[0] * c, y1, p[1] * c], [q[0] * c, y1, q[1] * c], .1, hex); addStrut(d, [q[0] * a, y0, q[1] * a], [p[0] * c, y1, p[1] * c], .08, hex); } addBox(d, -c, c, y1 - .1, y1, -c, c, 0x9aa09f); }
  for (let k = 0; k < 4; k++) addPolyFrustum(b, { y0: 183 + k * 4.75, y1: 183 + (k + 1) * 4.75, r0: .62 - k * .13, r1: .62 - k * .13, sides: 8, hex: k % 2 ? 0xd6d4cd : C.red });
  for (const y of [168.2, 183.2, 201.4]) addBox(b, -.3, .3, y, y + .6, -.3, .3, 0xff8a6a, GLOW);
  for (const [x, z, y] of [[1.9, 0, 160], [-1.9, .4, 162], [0, 1.9, 165]]) addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + 1.8, r0: .5, r1: .5, sides: 8, hex: 0xc9cbc9 });
  const r1 = r => r.map(p => p.map(v => +v.toFixed(1)));
  L.coll = [{ pts: r1(low), h: 10.2 }, { pts: r1(up), h: 15.1 }, { pts: r1(wing), h: 7.6 }, { pts: r1(oct(5.3)), h: 153 }, { pts: r1([[8.2, 15.3], [15.3, 8.2], [21, 13.9], [13.9, 21]]), h: 5 }];
  return L;
}
