// Busan Port International Passenger Terminal. 280 m by 70 m plan from OSM,
// 26 m high, five floors. The long roof swells and dips like a wave.
import { GLASS, GLOW, tube, slab, walls } from '../leveled-kit.mjs';
import { WHITE, CONC, STEEL, DARK, curtain, plate, prism, frame, lamp } from './common.mjs';

export const F = frame(0, 0, .57919, -.81519); // s north-east along the quay, t to the sea
export const PLAN = [[141.1, -28.8], [132.4, 3.6], [126.8, 28.6], [121.8, 38.1], [-132.9, 38.1], [-139.3, 35.8], [-141.8, 29.7], [-127.4, -30.6], [-121.3, -40], [-67.3, -39.5], [68.7, -34.9], [137.5, -33.5]];
/** Roof height. Low swells over the hall (estimated), level over the roof garden at the north end. */
export const roofY = (s, t) => {
  const g = (m, w) => Math.exp(-(((s - m) / w) ** 2)), k = Math.min(1, Math.max(0, (s - 76) / 18)), e = k * k * (3 - 2 * k);
  return (23 + 3.6 * g(-105, 50) + 2 * g(8, 42) - .0009 * t * t) * (1 - e) + 23.6 * e;
};
// Outer and inner line of the garden frame, from the land side round the north end to the sea side.
const GARDEN = [[[62, -38], [100, -38], [132, -36], [141, -33.5], [145, -27], [143, -14], [136, 16], [132, 31], [127, 37], [118, 38.5], [100, 38.5], [79, 38]], [[70, -36.5], [98, -28.5], [128, -27], [133, -25.5], [135, -22], [133.5, -13], [127, 14], [123.5, 25], [120.5, 28], [115, 29], [100, 28.5], [82, 28]]];

export function build(L) {
  const { b, d } = L, ring = F.ring(PLAN), P = F.P, inv = (x, z) => [x * .57919 - z * .81519, x * .81519 + z * .57919];
  prism(b, ring, -5, .15, CONC, { roof: null });
  walls(ring, (e, i) => {
    const sea = i === 3, land = i === 8 || i === 9 || i === 10, n = Math.max(1, Math.round(e.len / 6.8)), w = e.len / n;
    // Ground floor: stone piers, wide openings; departure floors: ribbon glass
    for (let k = 0; k < n; k++) {
      const a = k * w, c = a + w, on = (k * 3 + i) % 5 === 0;
      if (e.len < 9) { e.quad(b, a, c, .15, 5.4, 0, 0xb9b5ab); continue; }
      e.bar(b, a, a + .8, .15, 5.4, -1.1, 0, 0xbab6ac);
      const service = sea && k % 4 !== 0;
      e.quad(b, a + .8, c, .15, 4.6, -1.1, service ? 0x9ea3a4 : on ? 0x827c6c : 0x3f5763, service ? 0 : on ? GLOW : GLASS); e.quad(b, a + .8, c, 4.6, 5.4, -.4, 0xbab6ac);
      if (service) for (let y = .8; y < 4.4; y += .75) e.quad(d, a + .8, c, y, y + .06, -1.07, 0x83898b);
      else { for (const q of [.4, .7]) e.bar(d, a + w * q, a + w * q + .08, .15, 4.6, -1.1, -.98, STEEL); e.bar(d, a + .8, c, 2.8, 2.9, -1.1, -.98, STEEL); }
    }
    curtain(L, e, { ys: [5.8, 10.9, 16, 20], bay: sea ? 9 : 6.6, seed: 60 + i, lit: .17, band: sea ? 1.3 : .8, bandOut: sea ? .3 : .6, transom: land, tints: [0x4c6b78, 0x547480, 0x456370, 0x5d7e8a] });
    // Clerestory follows the roof wave
    for (let k = 0; k < n; k++) {
      const a = k * w, c = a + w, yy = s => { const p = e.p(s, 0, 0), q = inv(p[0], p[2]); return roofY(...q) - .75; }, ya = yy(a), yc = yy(c), on = (k + i) % 6 === 0, o = -.05;
      b.pushQuad(on ? GLOW : GLASS, e.p(a, 20.3, o), e.p(a, ya, o), e.p(c, yc, o), e.p(c, 20.3, o), on ? 0x787568 : 0x62838e, e.p(1, 0, 1).map((v, m) => v - e.p(1, 0, 0)[m]));
      if (k) e.bar(d, a - .07, a + .07, 20.3, ya, o, .16, WHITE);
    }
  });
  
  // Long white roof, cut square at the south-west and slanted at the garden end. Read from an aerial view.
  const roof = (u, v) => { const a = -127 - 17 * v, c = 95 - 14 * v, s = a + (c - a) * u, k = u * u * u; return [s, -41.2 + 3 * k + (80.2 - 5 * k) * v]; };
  plate(b, (u, v) => { const [s, t] = roof(u, 1 - v); return P(s, roofY(s, t), t); }, 44, 8, 1.1, 0xe0ddd6, 0xb9bbb8);
  const on = (s, t, l = .12) => P(s, roofY(s, t) + l, t);
  // Drainage joints, fine seams and the solar field by the garden.
  for (const [s, to, w] of [[-83, b, .5], [-28, b, .8], [30, b, .8]]) for (let k = 0; k < 6; k++) { const a = -38 + k * 12.4, q = (x, t) => on(x + (a + 38) * -.02, t); to.pushQuad(0, q(s, a), q(s, a + 12.4), q(s + w, a + 12.4), q(s + w, a), 0x9b9a95, [0, 1, 0]); }
  for (let s = -118; s < 78; s += 9.2) for (let k = 0; k < 5; k++) { const a = -37 + k * 14.4; d.pushQuad(0, on(s, a), on(s, a + 14.4), on(s + .14, a + 14.4), on(s + .14, a), 0xc6c3bc, [0, 1, 0]); }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 14; k++) { const t = -29 + k * 3.7, s = 75 + i * 3.2 - t * .2; b.pushQuad(0, on(s, t, .3), on(s, t + 3.2, .3), on(s + 2.7, t + 3.2, .45), on(s + 2.7, t, .45), 0x55595a, [0, 1, 0]); }
  // Curl on the roof, shaped like an eye: a lip that grows from the land side eave and closes round an oval well.
  const px = ([x, y]) => { const X = (x - 550) * .2727 + 7, Z = (y - 550) * .2727 - 9; return [X * .57919 - Z * .81519, X * .81519 + Z * .57919 - 3.5]; };
  const curl = [[538, 396], [500, 440], [472, 498], [462, 560], [474, 636], [484, 696], [468, 738], [440, 748], [411, 735], [397, 700], [388, 645], [392, 596], [414, 556]].map(px);
  curl.forEach((p, i) => { if (!i) return; const q = curl[i - 1], h = x => .15 + 1.9 * Math.min(1, x / 5) * (x > 9 ? (13.5 - x) / 4.5 : 1), a = h(i - 1), c = h(i); b.pushQuad(0, on(q[0], q[1], -.2), on(p[0], p[1], -.2), on(p[0], p[1], c), on(q[0], q[1], a), 0x8fa0a4); const m = (r, l) => { const [cs, ct] = px([432, 660]), n = Math.hypot(r[0] - cs, r[1] - ct); return on(r[0] + (r[0] - cs) / n * 2.6, r[1] + (r[1] - ct) / n * 2.6, l); }; b.pushQuad(0, on(q[0], q[1], a), on(p[0], p[1], c), m(p, .1), m(q, .1), 0xe0ddd6, [0, 1, 0]); });
  const [es, et] = px([433, 684]), oval = r => Array.from({ length: 20 }, (_, i) => { const a = i / 10 * Math.PI; return [es + Math.cos(a) * 11.5 * r, et + Math.sin(a) * 7 * r]; });
  { const o = oval(1), n = oval(.72); for (let i = 0; i < 20; i++) { const k = (i + 1) % 20; b.pushQuad(0, on(o[i][0], o[i][1], .1), on(o[k][0], o[k][1], .1), on(n[k][0], n[k][1], .1), on(n[i][0], n[i][1], .1), 0x7d8a8d, [0, 1, 0]); b.pushQuad(0, on(n[i][0], n[i][1], .1), on(n[k][0], n[k][1], .1), on(n[k][0], n[k][1], 1.1), on(n[i][0], n[i][1], 1.1), 0xc9c7c1); b.pushTri(0, on(es, et, 1.1), on(n[i][0], n[i][1], 1.1), on(n[k][0], n[k][1], 1.1), 0xe0ddd6); } }
  // Roof garden inside a round cornered white frame.
  const band = (R0, R1, y, hex) => { for (let i = 0; i + 1 < R0.length; i++) b.pushQuad(0, P(R0[i][0], y, R0[i][1]), P(R0[i + 1][0], y, R0[i + 1][1]), P(R1[i + 1][0], y, R1[i + 1][1]), P(R1[i][0], y, R1[i][1]), hex, [0, y > 22 ? 1 : -1, 0]); };
  const rim = (R, y0, y1, hex, k = 0) => { for (let i = 0; i + 1 < R.length; i++) b.pushQuad(k, P(R[i][0], y0, R[i][1]), P(R[i + 1][0], y0, R[i + 1][1]), P(R[i + 1][0], y1, R[i + 1][1]), P(R[i][0], y1, R[i][1]), hex); };
  const [OUT, IN] = GARDEN; band(OUT, IN, 23.6, 0xe0ddd6); band(OUT, IN, 21.6, 0xb9bbb8); rim(OUT, 21.6, 23.6, 0xdcd9d2); rim(IN, 21.6, 23.6, 0xdcd9d2); rim(IN, 16, 21.6, 0x4f6a75, GLASS);
  slab(b, F.ring([...IN, [82, 28], [94, -27]]), 16, 0x9b8a78); { b.pushQuad(GLASS, P(94, 16, -28), P(80, 16, 30), P(80, 21.6, 30), P(94, 21.6, -28), 0x455f69); }
  for (const [s, t, r, h, hex] of [[112, 2, 12.5, .5, 0xa56a4a], [112, 2, 9.4, .7, 0x8f7660], [105, 0, 5, 1.2, 0x55707c], [98, 14, 4, .7, 0xa56a4a], [121, 20, 6, .35, 0x8a8a5c], [126, -10, 5, .35, 0x8a8a5c]]) { const c = F.xz(s, t), o = Array.from({ length: 16 }, (_, i) => [c[0] + Math.cos(i / 8 * Math.PI) * r, c[1] + Math.sin(i / 8 * Math.PI) * r]); prism(b, o, 16, 16 + h, hex); }
  // Eave light line on the land side
  const line = Array.from({ length: 45 }, (_, i) => { const [s, t] = roof(i / 44, 0); return P(s, roofY(s, t) - .4, t - .08); }); tube(b, line, .1, 0xaeb0a9, { sides: 4, bucket: GLOW });

  // Land side: drop off canopy and raised walkway to the departure floor
  const cb = F.box;
  cb(b, -46, 40, 5.5, 6, -53, -38.2, WHITE, 0, { bottom: true }); cb(b, -46.2, 40.2, 5.3, 6.25, -53.3, -53, 0x40758c, 0, { bottom: true });
  for (let s = -42; s < 40; s += 13) for (const t of [-50.5, -44]) { const p = P(s, 0, t); tube(b, [[p[0], -2, p[2]], [p[0], 5.5, p[2]]], .28, WHITE, { sides: 8 }); }
  for (let s = -39; s < 38; s += 6.5) cb(b, s, s + 2.6, 5.44, 5.5, -47.6, -47.2, 0xa7a498, GLOW, { bottom: true, top: false });
  cb(b, -46, 40, .15, .3, -46.5, -38.4, 0x9b978e); for (let s = -44; s < 40; s += 3) cb(d, s, s + .05, .3, .305, -46.4, -41, 0x7f7b73);
  for (let s = -40; s < 40; s += 9) { cb(d, s, s + 2.2, .7, .8, -45.4, -44.9, 0x7f8f97, 0, { bottom: true }); cb(d, s + .3, s + .4, .3, .7, -45.4, -44.9, DARK); cb(d, s + 1.8, s + 1.9, .3, .7, -45.4, -44.9, DARK); }
  for (let s = -44; s < 40; s += 4) { const p = P(s, .3, -53.6); tube(d, [p, [p[0], 1, p[2]]], .1, STEEL, { sides: 4 }); }
  // Walkway bridge at the south-west, with stair tower
  cb(b, -88, -84, 9.9, 10.5, -66, -37, CONC, 0, { bottom: true }); cb(b, -88, -84, 13.4, 13.7, -66, -37, WHITE, 0, { bottom: true });
  for (const s of [-88, -84.1]) { cb(b, s, s + .1, 10.5, 13.4, -65.9, -38, 0x5a7985, GLASS); for (let t = -65.8; t < -38; t += 3.4) cb(b, s - .05, s + .15, 10.5, 13.4, t, t + .15, WHITE, 0, { top: false }); }
  cb(b, -89.5, -82.5, -4, 14.6, -71, -66, 0xc4c1b8); cb(b, -88.6, -83.4, 1, 13.2, -71.06, -71, 0x506e7a, GLASS); for (let y = 3; y < 13; y += 2.4) cb(b, -88.6, -83.4, y, y + .16, -71.16, -71.06, WHITE); for (const s of [-87, -85]) cb(d, s - .05, s + .05, 1, 13.2, -71.18, -71.06, WHITE);
  for (const s of [-87.3, -84.7]) { const p = P(s, 0, -52); tube(b, [[p[0], -3, p[2]], [p[0], 9.9, p[2]]], .32, CONC, { sides: 8 }); }
  // Sea side: one covered bridge to the raised walkway along the quay (its height is estimated).
  cb(b, 62, 74, 8.6, 9.1, 37, 60, CONC, 0, { bottom: true }); cb(b, 62, 74, 12.2, 12.6, 37, 60, 0xdcd9d2, 0, { bottom: true });
  for (const s of [62.1, 73.8]) { cb(b, s, s + .1, 9.1, 12.2, 38, 60, 0x557582, GLASS, { top: false }); for (let t = 39; t < 60; t += 3) cb(b, s - .06, s + .16, 9.1, 12.2, t, t + .2, WHITE, 0, { top: false }); }
  for (const s of [64, 72]) for (const t of [46, 57]) { const p = P(s, 0, t); tube(b, [[p[0], -4, p[2]], [p[0], 8.6, p[2]]], .35, CONC, { sides: 7 }); }
  // South-west head: end stairs and terrace rail
  for (const [s, t] of [[-60, -57], [-20, -57], [20, -57], [56, -52], [100, -50]]) { const p = F.xz(s, t); lamp(d, p[0], p[1], 0, 7); }
}
