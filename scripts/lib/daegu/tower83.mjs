// 83 Tower on the Duryu hill: octagonal concrete shaft, tiered observation head, steel mast.
import { createLeveled, addBox, addStrut, addPolyFrustum, windowGrid, railing, slab, walls, GLASS, GLOW, tube } from '../leveled-kit.mjs';
import { ngon, loft, grow, plate, curtain, steps } from './shapes.mjs';

export function tower83() {
  const L = createLeveled({ matte: { rough: .82, metal: .02 }, emissive: [1, .84, .6] }), { b, d } = L;
  const C = { con: 0xcfccc4, conS: 0xb9b6ae, dark: 0x7b7f81, rim: 0xd6d4cd, base: 0xbfb6a7, stone: 0x9c9488, glass: 0x35505f, red: 0xb5483c };
  // Podium: map outline 34 x 58 m, three storeys.
  const pod = [[32.65, 8.1], [8.85, 32.4], [-32.65, -8.1], [-8.85, -32.5]];
  walls(pod, (e, i) => {
    e.quad(b, 0, e.len, -12, .5, .12, C.stone);
    b.pushQuad(0, e.p(0, .5, 0), e.p(0, .5, .12), e.p(e.len, .5, .12), e.p(e.len, .5, 0), C.stone, [0, 1, 0]);
    const long = e.len > 40, mid = e.len / 2, open = 7;
    if (long) {
      for (const [a, z] of [[0, mid - open], [mid + open, e.len]]) windowGrid(L, e, { s0: a, s1: z, y0: .5, y1: 12.6, rows: 3, cols: 6, wall: C.base, glass: C.glass, frame: 0xd2cec4, glow: 0x7f8885, pierW: .3, spandrel: .34, depth: .22, lit: (c, r) => (c * 5 + r * 3 + i) % 7 === 0, mullions: 1 });
      curtain(L, e, { s0: mid - open, s1: mid + open, y0: .1, y1: 11.4, bay: 2.33, rows: 4, glass: C.glass, lit: (c, r) => r === 0 && c > 0 && c < 5 });
      e.quad(b, mid - open, mid + open, 11.4, 12.6, 0, C.base);
      e.bar(b, mid - open - .8, mid + open + .8, 4.3, 4.75, 0, 4.2, C.rim);
      for (const s of [mid - open, mid - 2.4, mid + 2.4, mid + open]) e.bar(b, s - .28, s + .28, -3, 4.3, 3.3, 3.86, C.con);
      e.bar(b, mid - open - .8, mid + open + .8, -3, .06, .12, 4.4, C.stone);
      for (let k = 0; k < 5; k++) e.bar(d, mid - 5.2 + k * 2.6 - .5, mid - 5.2 + k * 2.6 + .5, 4.24, 4.3, 1.6, 2.6, 0xfff0d0, GLOW);
    } else windowGrid(L, e, { y0: .5, y1: 12.6, rows: 3, cols: 9, wall: C.base, glass: C.glass, frame: 0xd2cec4, glow: 0x7f8885, pierW: .34, spandrel: .34, depth: .22, lit: (c, r) => (c + r * 4 + i) % 6 === 0 });
    e.bar(b, -.25, e.len + .25, 12.6, 13.5, -.35, .3, C.rim);
    e.quad(b, 0, e.len, 12.9, 13.5, -.35, C.conS);
    e.bar(d, 0, e.len, 8.35, 8.6, 0, .14, C.rim); e.bar(d, 0, e.len, 4.45, 4.65, 0, .14, C.rim);
  });
  slab(b, grow(pod, -.3), 12.9, 0xa3a19a);
  // Roof plant on the two ends.
  for (const [x, z] of [[-22, -12], [-13, -20], [21, 12], [14, 21]]) { addBox(b, x - 2, x + 2, 12.9, 15.1, z - 1.6, z + 1.6, 0xb0b2b0); for (let k = 0; k < 3; k++) addBox(d, x - 1.8, x + 1.8, 13.2 + k * .55, 13.4 + k * .55, z - 1.68, z + 1.68, 0x82878a); }
  // Drum and the eight flared feet of the shaft.
  const drum = ngon(14.2);
  walls(drum, (e, i) => curtain(L, e, { y0: 12.9, y1: 17.4, bay: 2.2, rows: 1, glass: C.glass, lit: c => (c + i) % 3 === 0 }));
  plate(b, ngon(15.2), 17.4, 18.2, C.conS, { rim: C.rim });
  const shaftR = y => y < 46 ? 6.7 + 5.7 * ((46 - y) / 28) ** 2 : y > 104 ? 6.7 + 2.7 * ((y - 104) / 14) ** 1.7 : 6.7;
  const cuts = [18.2, 22, 27, 33, 39, 46, 60, 75, 90, 104, 108, 112, 115, 118];
  // Eight corner piers with dark glazed slots between them.
  for (let k = 0; k + 1 < cuts.length; k++) {
    const y0 = cuts[k], y1 = cuts[k + 1], A = ngon(shaftR(y0)), B = ngon(shaftR(y1));
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8, at = (P, t) => P[i].map((v, m) => v + (P[j][m] - v) * t), am = (i + 1) * Math.PI / 4, n = [Math.cos(am), Math.sin(am)];
      const pt = (P, y, t, o) => { const p = at(P, t); return [p[0] - n[0] * o, y, p[1] - n[1] * o]; };
      const N = [n[0], (shaftR(y0) - shaftR(y1)) * .92 / (y1 - y0), n[1]];
      const q = (t0, t1, o, hex, bk = 0) => b.pushQuad(bk, pt(A, y0, t0, o), pt(B, y1, t0, o), pt(B, y1, t1, o), pt(A, y0, t1, o), hex, N);
      q(0, .3, 0, C.con); q(.7, 1, 0, C.con); q(.3, .7, .9, C.dark); q(.43, .57, .82, C.glass, GLASS); if (y0 >= 46) q(.485, .515, .74, 0xd8d2c0, GLOW);
      for (const [t, s] of [[.3, 1], [.7, -1]]) b.pushQuad(0, pt(A, y0, t, 0), pt(B, y1, t, 0), pt(B, y1, t, .9), pt(A, y0, t, .9), C.conS, [-n[1] * s, 0, n[0] * s]);
    }
  }
  // Tie beams across the slots, one lamp line per tie.
  for (const y of [33, 46, 60, 75, 90, 104]) for (let i = 0; i < 8; i++) {
    const P = ngon(shaftR(y)), j = (i + 1) % 8, am = (i + 1) * Math.PI / 4, n = [Math.cos(am), Math.sin(am)], at = (t, o, yy) => { const p = P[i].map((v, m) => v + (P[j][m] - v) * t); return [p[0] - n[0] * o, yy, p[1] - n[1] * o]; };
    b.pushQuad(0, at(.3, .15, y - .6), at(.3, .15, y + .6), at(.7, .15, y + .6), at(.7, .15, y - .6), C.conS, [n[0], 0, n[1]]);
    b.pushQuad(0, at(.3, .15, y + .6), at(.3, .9, y + .6), at(.7, .9, y + .6), at(.7, .15, y + .6), C.conS, [0, 1, 0]);
    b.pushQuad(0, at(.3, .15, y - .6), at(.3, .9, y - .6), at(.7, .9, y - .6), at(.7, .15, y - .6), C.conS, [0, -1, 0]);
    b.pushQuad(GLOW, at(.33, .12, y - .12), at(.33, .12, y + .12), at(.67, .12, y + .12), at(.67, .12, y - .12), 0xffe6b8, [n[0], 0, n[1]]);
  }
  // Joint lines of the slip form.
  for (let y = 50; y < 104; y += 4.5) { const P = ngon(6.72); for (let i = 0; i < 8; i++) for (const [t0, t1] of [[0, .3], [.7, 1]]) { const j = (i + 1) % 8, p = P[i].map((v, m) => v + (P[j][m] - v) * t0), q = P[i].map((v, m) => v + (P[j][m] - v) * t1), am = (i + 1) * Math.PI / 4; d.pushQuad(0, [p[0], y, p[1]], [p[0], y + .12, p[1]], [q[0], y + .12, q[1]], [q[0], y, q[1]], C.conS, [Math.cos(am), 0, Math.sin(am)]); } }
  // Observation head: lotus-like flare, then tiers with deep eaves as on an octagonal stone pagoda.
  const oct = (r0, y0, r1, y1, hex, bk = 0) => loft(b, ngon(r0), y0, ngon(r1), y1, hex, bk);
  const cap = (r, y, hex, r1 = 0) => slab(b, ngon(r), y, hex, r1 ? { holes: [ngon(r1)] } : {});
  oct(9.4, 118, 13.4, 121.6, C.conS); oct(13.4, 121.6, 13.9, 122.5, C.rim);
  for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; addStrut(b, [Math.cos(a) * 9.2, 117, Math.sin(a) * 9.2], [Math.cos(a) * 13.7, 121.9, Math.sin(a) * 13.7], .42, C.con); }
  const tier = (r0, y0, r1, y1, n, on) => {
    loft(b, ngon(r0), y0, ngon(r1), y1, C.glass, GLASS);
    const A = ngon(r0 + .06), B = ngon(r1 + .06);
    for (let i = 0; i < 8; i++) for (let k = 0; k < n; k++) {
      const j = (i + 1) % 8, f = (P, t, y) => [P[i][0] + (P[j][0] - P[i][0]) * t, y, P[i][1] + (P[j][1] - P[i][1]) * t], am = (i + 1) * Math.PI / 4, N = [Math.cos(am), -(r1 - r0) / (y1 - y0), Math.sin(am)];
      const w = .012; b.pushQuad(0, f(A, k / n - (k ? w : 0), y0), f(B, k / n - (k ? w : 0), y1), f(B, k / n + w, y1), f(A, k / n + w, y0), C.rim, N);
      if (on(i, k)) b.pushQuad(GLOW, f(A, (k + .12) / n, y0 + .25), f(B, (k + .12) / n, y1 - .5), f(B, (k + .88) / n, y1 - .5), f(A, (k + .88) / n, y0 + .25), 0x8d9490, N);
      if (k) { const m = (k - .5) / n; d.pushQuad(0, f(A, m - .006, y0), f(B, m - .006, y1), f(B, m + .006, y1), f(A, m + .006, y0), C.rim, N); }
    }
  };
  const eave = (r, y, hIn) => { oct(r - 1.7, y, r, y + .55, C.conS); oct(r, y + .55, r, y + 1.15, C.rim); oct(r, y + 1.15, r - hIn, y + 2, C.con); };
  tier(13.2, 122.5, 14.6, 126.2, 5, (i, k) => (i * 3 + k) % 4 !== 1); cap(13.9, 122.5, C.conS, 13);
  eave(17, 126.2, 2.8);
  tier(14, 128.2, 15.2, 132, 5, (i, k) => (i + k) % 3 !== 0);
  eave(18.4, 132, 5);
  tier(12.4, 134, 12.8, 137.2, 4, (i, k) => (i * 2 + k) % 5 === 0);
  eave(15, 137.2, 4.6);
  oct(9.6, 139.2, 9.2, 143.4, C.con);
  for (let i = 0; i < 8; i++) { const am = (i + 1) * Math.PI / 4, c = Math.cos(am), s = Math.sin(am), r = 9.6 * Math.cos(Math.PI / 8) + .02, p = (o, y) => [c * (r - (y - 139.2) * .088) - s * o, y, s * (r - (y - 139.2) * .088) + c * o]; for (const o of [-2, 0, 2]) b.pushQuad(GLASS, p(o - .6, 140), p(o - .6, 142.6), p(o + .6, 142.6), p(o + .6, 140), C.glass, [c, 0, s]); }
  eave(11.4, 143.4, 3.6);
  oct(7, 145.4, 6.6, 149, C.con); eave(8.2, 149, 3); oct(4.6, 151, 4.2, 153, C.conS); cap(4.2, 153, C.conS);
  // Railings on the roof steps and lamps under the main eaves.
  for (const [r, y] of [[16.6, 127.4], [18, 133.2], [14.6, 138.4]]) { const P = ngon(r); for (let i = 0; i < 8; i++) { const p = P[i], q = P[(i + 1) % 8]; for (const h of [.5, 1]) addStrut(d, [p[0], y + h, p[1]], [q[0], y + h, q[1]], .045, 0xaab0b2); addStrut(d, [p[0], y - .1, p[1]], [p[0], y + 1.05, p[1]], .06, 0xaab0b2); } }
  for (const [r, y] of [[17.03, 126.98], [18.43, 132.78], [15.03, 137.98]]) loft(b, ngon(r), y, ngon(r), y + .16, 0xffe6b8, GLOW);
  // Mast: 49 m of steel lattice, then a pole; red and white bands.
  const lv = [153, 158, 163, 168, 173, 178, 183], w = y => 1.75 - (y - 153) * .034;
  for (let k = 0; k + 1 < lv.length; k++) { const y0 = lv[k], y1 = lv[k + 1], a = w(y0), c = w(y1), hex = k % 2 ? 0xd6d4cd : C.red; for (let i = 0; i < 4; i++) { const S = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = S[i], q = S[(i + 1) % 4]; addStrut(b, [p[0] * a, y0, p[1] * a], [p[0] * c, y1, p[1] * c], .19, hex); addStrut(b, [p[0] * a, y0, p[1] * a], [q[0] * c, y1, q[1] * c], .1, hex); addStrut(b, [p[0] * c, y1, p[1] * c], [q[0] * c, y1, q[1] * c], .1, hex); addStrut(d, [q[0] * a, y0, q[1] * a], [p[0] * c, y1, p[1] * c], .08, hex); } addBox(d, -c, c, y1 - .1, y1, -c, c, 0x9aa09f); }
  for (let k = 0; k < 4; k++) addPolyFrustum(b, { y0: 183 + k * 4.75, y1: 183 + (k + 1) * 4.75, r0: .62 - k * .13, r1: .62 - k * .13, sides: 8, hex: k % 2 ? 0xd6d4cd : C.red });
  for (const y of [168.2, 183.2, 201.4]) addBox(b, -.3, .3, y, y + .6, -.3, .3, 0xff8a6a, GLOW);
  for (const [x, z, y] of [[1.9, 0, 160], [-1.9, .4, 162], [0, 1.9, 165]]) addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + 1.8, r0: .5, r1: .5, sides: 8, hex: 0xc9cbc9 });
  return L;
}
