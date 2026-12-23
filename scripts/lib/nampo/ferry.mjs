// Busan Port International Passenger Terminal. 280 m by 70 m plan from OSM,
// 26 m high, five floors. The long roof swells and dips like a wave.
import { GLASS, GLOW, addStrut, tube, railing, slab, walls } from '../leveled-kit.mjs';
import { WHITE, CONC, STEEL, DARK, curtain, plate, prism, frame, stairs, lamp } from './common.mjs';

export const F = frame(0, 0, .57919, -.81519); // s north-east along the quay, t to the sea
export const PLAN = [[141.1, -28.8], [132.4, 3.6], [126.8, 28.6], [121.8, 38.1], [-132.9, 38.1], [-139.3, 35.8], [-141.8, 29.7], [-127.4, -30.6], [-121.3, -40], [-67.3, -39.5], [68.7, -34.9], [137.5, -33.5]];
/** Roof height. Three swells, tallest at the south-west head, dipping to the land side. */
export const roofY = (s, t) => {
  const u = (s + 150) / 300, head = Math.exp(-(((u - .13) / .16) ** 2)), mid = Math.exp(-(((u - .52) / .13) ** 2)), tail = Math.exp(-(((u - .93) / .1) ** 2));
  return 21.6 + 5.6 * head + 4.6 * mid + 4.4 * tail + 1.1 * Math.cos(t / 46 * 1.5) - .028 * (t < 0 ? -t : t * .4);
};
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
    if (land) for (let s = 6; s < e.len - 3; s += 12.4) { // raking white columns carry the eave
      const f = e.p(s, .15, 4.2), g = e.p(s, 0, 5.2), q = inv(g[0], g[2]); tube(b, [f, [g[0], roofY(...q) - .7, g[2]]], u => .42 - .14 * u, WHITE, { sides: 7 });
      const h = e.p(s, 16, .4), m = [f[0] + (g[0] - f[0]) * .74, 16, f[2] + (g[2] - f[2]) * .74]; addStrut(b, h, m, .13, WHITE);
    }
  });
  slab(b, ring, 20.1, 0x8f9290);
  // Wave roof with a rounded, tapering outline
  const half = u => { const s = u * 2 - 1, q = 1 - Math.abs(s) ** 14; return .2 + .8 * Math.max(0, q) ** .5; };
  const roof = (u, v) => { const s = -147 + 294 * u, h = half(u), t = -.8 + (v * 2 - 1) * (44.3 + (s < 0 ? 1.2 : -1.4)) * h, sk = -.12 * t; return [s + sk + (s > 0 ? 2 : -2), t]; };
  plate(b, (u, v) => { const [s, t] = roof(u, 1 - v); return P(s, roofY(s, t), t); }, 56, 10, .75, 0xcfd1cf, 0xb9bbb8);
  // Skylight slots along the swells and standing seams
  const strip = (to, s0, s1, t0, t1, lift, hex, k = 0, n = 6) => { for (let i = 0; i < n; i++) { const a = s0 + (s1 - s0) * i / n, c = s0 + (s1 - s0) * (i + 1) / n, q = (s, t) => P(s, roofY(s, t) + lift, t); to.pushQuad(k, q(a, t1), q(c, t1), q(c, t0), q(a, t0), hex); } };
  for (const [s0, s1] of [[-112, -72], [-22, 28], [74, 116]]) for (const t of [-20, -6.5, 7, 20.5]) { strip(b, s0, s1, t - .3, t + 2.6, .22, 0xc0c3c1); strip(b, s0 + .6, s1 - .6, t + .2, t + 2.1, .36, 0x5c7884, GLASS); for (const q of [t - .3, t + 2.6]) for (let i = 0; i < 6; i++) { const a = s0 + (s1 - s0) * i / 6, c = s0 + (s1 - s0) * (i + 1) / 6; b.pushQuad(0, P(a, roofY(a, q) - .3, q), P(a, roofY(a, q) + .22, q), P(c, roofY(c, q) + .22, q), P(c, roofY(c, q) - .3, q), 0xb2b5b3); } }
  for (let s = -128; s < 129; s += 7.8) for (let k = 0; k < 7; k++) { const a = -39 + k * 11.1, c = a + 11.1, q = (x, t) => P(x, roofY(x, t) + .13, t); d.pushQuad(0, q(s, a), q(s, c), q(s + .16, c), q(s + .16, a), 0xa7aaa8); }
  // Eave light line on the land side
  const line = Array.from({ length: 45 }, (_, i) => { const [s, t] = roof(.03 + .94 * i / 44, 0); return P(s, roofY(s, t) - .4, t - .08); }); tube(b, line, .1, 0xaeb0a9, { sides: 4, bucket: GLOW });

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
  // Sea side: boarding gallery on posts with three passenger bridges, clear of the mapped pier hall
  cb(b, -108, 32, 8.6, 9, 38.3, 43.4, CONC, 0, { bottom: true }); cb(b, -108, 32, 12.2, 12.5, 38.3, 43.6, WHITE, 0, { bottom: true });
  for (let s = -108, k = 0; s < 32; s += 7, k++) { cb(b, s, s + 6.7, 9, 12.2, 43.2, 43.3, k % 5 === 2 ? 0x787568 : 0x557582, k % 5 === 2 ? GLOW : GLASS, { top: false }); cb(b, s + 6.7, s + 7, 9, 12.2, 43.1, 43.45, WHITE, 0, { top: false }); if (k % 2 === 0) { const p = P(s + .2, 0, 42.6); tube(b, [[p[0], -4, p[2]], [p[0], 8.6, p[2]]], .3, CONC, { sides: 7 }); } }
  for (const s of [-92, -57, -22]) {
    cb(b, s, s + 3.4, 7.8, 8.2, 43.4, 58, STEEL, 0, { bottom: true }); cb(b, s, s + 3.4, 10.9, 11.2, 43.4, 58, 0xc9cbc8, 0, { bottom: true }); for (const q of [s, s + 3.3]) cb(b, q, q + .1, 8.2, 10.9, 43.4, 58, 0x5a7985, GLASS, { top: false });
    for (let t = 44; t < 58; t += 2.8) for (const q of [s - .06, s + 3.3]) cb(d, q, q + .16, 8.2, 10.9, t, t + .16, WHITE, 0, { top: false });
    cb(b, s - .5, s + 3.9, 7.6, 11.5, 58, 62, 0x40758c, 0, { bottom: true }); cb(b, s, s + 3.4, 8.3, 10.8, 62, 62.05, 0x3a464c);
    for (const q of [s + .2, s + 3.2]) addStrut(b, P(q, -3, 59.8), P(q, 7.7, 59.8), .22, STEEL); cb(b, s - .4, s + 3.8, .1, 1, 59, 60.6, 0xa9823c, 0, { bottom: true });
  }
  // South-west head: end stairs and terrace rail
  for (const [s, t] of [[-60, -57], [-20, -57], [20, -57], [56, -52], [100, -50]]) { const p = F.xz(s, t); lamp(d, p[0], p[1], 0, 7); }
}
