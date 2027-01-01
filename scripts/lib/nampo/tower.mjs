// Busan Tower, Yongdusan Park. Section radii follow the earlier photo study in
// audit/regional-landmarks/busan-tower.md. The hall plan is the OSM footprint. Fronts of hall, base house and pavilion are read by eye
// from a tourism office photo seen from the south (tong.visitkorea.or.kr, reference only).
import { GLASS, GLOW, ribbon, addBox, lathe, tube, railing, slab, walls, surface } from '../leveled-kit.mjs';
import { WHITE, STONE, STEEL, curtain, prism, offsetRing, lamp, frame } from './common.mjs';

// Origin is the shaft foot, read from an aerial view: 6 m east and 16 m south of the earlier guess.
export const HALL = [[46.9, 39.4], [.5, 59.3], [-.1, 57.7], [-3.4, 59.1], [-9.2, 44.3], [-12, 7.1], [-6.9, -1.8], [26.3, -15.6], [32, -16.3], [43.6, -10.3], [53.4, 9.2], [57.2, 10.7], [54, 21.4], [48.4, 19.5], [39.6, 23.5]].map(([x, z]) => [+(x - 6).toFixed(1), +(z - 16).toFixed(1)]);
export const TOP = 5.6;
const RED = 0x8e463a;
const oct = (r, i) => { const a = (i + .5) * Math.PI / 4; return [Math.cos(a) * r, Math.sin(a) * r]; };

export function build(L) {
  const { b, d } = L;
  // Hall under the terrace, beige, with its front to the square on the lower south side
  const BEIGE = 0xc3b08f, PIER = 0xcdbb9b;
  prism(b, HALL, -11, TOP, BEIGE, { roof: 0xaaa195 });
  walls(HALL, (e, i) => {
    if (e.len < 3) return;
    e.bar(b, -.1, e.len + .1, TOP - .9, TOP + .3, 0, .4, 0xcfc0a4);
    if (i === 0) { // front: s runs from the east end to the west end
      const bay = (s0, s1, dark) => { e.bar(b, s0 - .35, s0 + .35, -7, TOP - .9, 0, .45, PIER); if (dark) { e.quad(b, s0 + 1.1, s1 - .8, 0, 3.7, .05, 0x3f474a, GLASS); e.quad(b, s0 + .8, s1 - .5, -4.6, -1.2, .05, 0x34444c, GLASS); e.bar(d, s0 + .9, s1 - .6, 3.7, 3.85, 0, .2, PIER); } else { e.quad(b, s0 + .7, s1 - .7, -.4, 4, .06, 0xb9a583); e.quad(b, s0 + .7, s1 - .7, -4.8, -1.1, .06, 0xad9a7a); e.bar(d, s0 + .5, s1 - .5, -.75, -.45, 0, .3, PIER); e.bar(d, s0 + .6, s1 - .6, 4, 4.15, 0, .18, PIER); } };
      for (let k = 0; k < 3; k++) { bay(1 + k * 4.6, 5.6 + k * 4.6, true); bay(35.6 + k * 4.8, 40.4 + k * 4.8, false); }
      // Dark panel wall in the middle over a glazed entrance.
      e.bar(b, 14.9, 35.2, -1.6, TOP + .1, 0, .62, 0x596066); for (let k = 1; k < 8; k++) e.quad(d, 14.9 + k * 2.54 - .03, 14.9 + k * 2.54 + .03, -1.6, TOP + .1, .64, 0x474e54); for (const y of [.8, 3.2]) e.quad(d, 14.9, 35.2, y, y + .05, .64, 0x474e54);
      for (let k = 0; k < 8; k++) { const on = k % 3 === 1; e.quad(b, 15.1 + k * 2.5, 17.5 + k * 2.5, -6, -1.7, .05, on ? 0x7a766a : 0x2f4552, on ? GLOW : GLASS); e.bar(d, 15 + k * 2.5, 15.12 + k * 2.5, -6, -1.7, 0, .18, 0x8b9296); }
      e.bar(b, 14.9, 35.2, -1.95, -1.6, 0, 1.6, 0x6b7277);
      return;
    }
    const n = Math.max(1, Math.round(e.len / 5)), w = e.len / n;
    for (let k = 0; k < n; k++) for (const [y, h] of [[1.2, 2.4]]) {
      const a = k * w + .8, c = (k + 1) * w - .8, on = (k * 7 + i * 3) % 6 === 0;
      e.quad(b, a, c, y, y + h, .03, on ? 0x7a766a : 0x486069, on ? GLOW : GLASS); e.bar(d, a - .12, c + .12, y - .14, y, 0, .22, PIER); e.quad(d, (a + c) / 2 - .05, (a + c) / 2 + .05, y, y + h, .1, 0x6d757a);
    }
    for (let k = 0; k <= n; k++) e.bar(b, Math.max(0, k * w - .3), Math.min(e.len, k * w + .3), -5, TOP - .9, 0, .2, PIER);
  });
  const rail = offsetRing(HALL, -.3).map(([x, z]) => [x, TOP + .25, z]);
  railing(d, [...rail.slice(7), ...rail.slice(0, 5), [-17.4, TOP + .25, -3]], { gap: 4, bars: 2, hex: 0x868d90 });
  for (const [x, z] of [[-7, 26], [8, 30], [30, 20], [41, -8], [-14, 14]]) lamp(d, x, z, TOP, 3.6);
  const Y = TOP;
  // Base house of the shaft: beige block of three storeys, recessed middle with a balcony, wide flared white deck on top. Heights scaled from the photo.
  const G = frame(0, 0, .886, -.464), BH = 11.4, M = [-9, 8.6], W = [-6.6, 6.8], WALL = 0xcbc1ae;
  const body = G.ring([[M[0], W[0]], [M[1], W[0]], [M[1], W[1]], [M[0], W[1]]]);
  prism(b, body, Y - .6, Y + BH, WALL, { roof: null });
  walls(body, (e, i) => {
    const m = e.len / 2, front = i === 2, r = front || i === 0 ? 3.1 : 0;
    e.bar(b, 0, e.len, Y - .1, Y + .5, 0, .16, 0xa59c8b);
    for (const y of [2.1, 6.7]) for (const s of r ? [[1.4, m - r - 1.2], [m + r + 1.2, e.len - 1.4]] : [[2, m - 1], [m + 1, e.len - 2]]) {
      e.quad(b, s[0], s[1], Y + y, Y + y + 1.15, .03, 0x3f5059, GLASS); e.bar(b, s[0] - .15, s[1] + .15, Y + y - .16, Y + y, 0, .2, 0xb7ad9b);
      for (let k = 1; k < 3; k++) { const x = s[0] + (s[1] - s[0]) * k / 3; e.quad(d, x - .04, x + .04, Y + y, Y + y + 1.15, .08, 0x8f979c); } e.bar(d, s[0] - .1, s[1] + .1, Y + y + 1.15, Y + y + 1.28, 0, .12, 0xb7ad9b);
    }
    for (let k = 1; k < 5; k++) e.quad(d, 0, e.len, Y + k * 2.3 - .02, Y + k * 2.3 + .02, .012, 0xb0a693);
    if (!r) return;
    e.quad(b, m - r, m + r, Y + .1, Y + 3.4, .04, 0x33424a, GLASS); e.quad(b, m - r, m + r, Y + 3.4, Y + 4.6, .05, 0x8f8778); e.quad(b, m - r, m + r, Y + 4.6, Y + 7.2, .04, 0x40545e, GLASS); e.quad(b, m - r, m + r, Y + 7.4, Y + 10.1, .05, front ? 0x7a766a : 0x557077, front ? GLOW : GLASS);
    for (const s of [m - r, m + r]) e.bar(b, s - .3, s + .3, Y, Y + BH, 0, .5, 0xd2c9b7);
    e.bar(b, m - r, m + r, Y + 4.4, Y + 5.6, 0, 1.15, WHITE); e.bar(b, m - r, m + r, Y + 10.1, Y + 10.5, 0, .4, WHITE);
    for (let k = 1; k < 5; k++) { const x = m - r + 2 * r * k / 5; e.quad(d, x - .05, x + .05, Y + .1, Y + 3.4, .1, 0x8f979c); e.quad(d, x - .05, x + .05, Y + 7.4, Y + 10.1, .1, 0xaeb3b3); }
  });
  // Flared deck, its white balustrade, a smaller tier and the round gallery at the shaft foot.
  const D0 = [[-13.2, -10], [12.8, -10], [12.8, 10], [-13.2, 10]], deckRing = G.ring(D0), low = G.ring([[M[0], W[0]], [M[1], W[0]], [M[1], W[1]], [M[0], W[1]]]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.pushQuad(0, [low[i][0], Y + BH - 1, low[i][1]], [low[j][0], Y + BH - 1, low[j][1]], [deckRing[j][0], Y + BH + .1, deckRing[j][1]], [deckRing[i][0], Y + BH + .1, deckRing[i][1]], 0xbfbbb1); }
  prism(b, deckRing, Y + BH + .1, Y + BH + .9, WHITE, { roof: 0xc9c5bb });
  const tier = G.ring([[-9.6, -7], [9.2, -7], [9.2, 7.2], [-9.6, 7.2]]); prism(b, tier, Y + BH + .8, Y + BH + 2, WHITE, { roof: 0xc6c2b8 });
  for (const [ring, y] of [[offsetRing(deckRing, -.35), Y + BH + .9], [offsetRing(tier, -.3), Y + BH + 2]]) walls(ring, e => { e.bar(b, 0, e.len, y + .85, y + 1.05, -.1, .1, WHITE); const n = Math.round(e.len / 2.2); for (let k = 0; k <= n; k++) e.quad(b, Math.max(0, e.len * k / n - .16), Math.min(e.len, e.len * k / n + .16), y, y + .85, 0, WHITE); for (const h of [.3, .58]) e.quad(d, 0, e.len, y + h, y + h + .07, 0, 0xcfcdc6); });
  lathe(b, 0, 0, [[5.6, Y + BH + 2], [5.2, Y + BH + 2.7], [4.7, Y + BH + 3.6]], 0xd0cdc5, { sides: 24 }); lathe(b, 0, 0, [[4.4, Y + BH + 3.6], [5.7, Y + BH + 3.75], [5.7, Y + BH + 4.05], [4.2, Y + BH + 4.05]], WHITE, { sides: 24 });
  lathe(b, 0, 0, [[5.6, Y + BH + 4.75], [5.6, Y + BH + 4.9]], WHITE, { sides: 24 }); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; tube(d, [[Math.cos(a) * 5.6, Y + BH + 4, Math.sin(a) * 5.6], [Math.cos(a) * 5.6, Y + BH + 4.9, Math.sin(a) * 5.6]], .05, WHITE, { sides: 3 }); }
  // Octagonal pavilion east of the tower: open ground floor on pale posts, two galleries with red rails, deep green roof with white ridges.
  const [px, pz] = [27, -10.5], O = (r, i, y) => { const a = (i + .5) * Math.PI / 4 + .1; return [px + Math.cos(a) * r, y, pz + Math.sin(a) * r]; };
  const eight = (r0, y0, r1, y1, hex, k = 0, to = b) => { for (let i = 0; i < 8; i++) to.pushQuad(k, O(r0, i, y0), O(r1, i, y1), O(r1, i + 1, y1), O(r0, i + 1, y0), hex); };
  const REDW = 0x8f3a34, F1 = Y + 4.2, F2 = Y + 9, EA = Y + 13.6;
  eight(9.8, Y - .5, 9.8, Y + .3, STONE); eight(9.8, Y + .3, 0, Y + .3, 0xb3aea3); eight(4.2, Y + .3, 4.2, F1, 0x7b7f7e);
  for (const f of [F1, F2]) {
    eight(9.5, f - .45, 9.5, f, 0x6d2f2b); eight(5, f - .45, 9.5, f - .45, 0x5b6a60); eight(9.5, f, 6.6, f, 0x857a6c);
    eight(6.6, f, 6.6, f + 3.3, 0x40565d, GLASS); eight(6.65, f + 3.3, 6.65, f + 4.35, 0x7a352f);
    // Rail panel with a top bar; close up the spindles.
    eight(9.4, f + .1, 9.4, f + .62, REDW); eight(9.42, f + 1.02, 9.42, f + 1.16, 0xa2443c);
    for (let i = 0; i < 8; i++) { const p = O(9.4, i, 0), q = O(9.4, i + 1, 0); for (let m = 0; m < 9; m++) { const t = m / 9, x = p[0] + (q[0] - p[0]) * t, z = p[2] + (q[2] - p[2]) * t; ribbon(m % 3 ? d : b, [[x, f + .6, z], [x, f + 1.05, z]], .1, 0xa2443c, { across: [q[0] - p[0], 0, q[2] - p[2]].map(v => v / 7.2) }); } }
  }
  for (let i = 0; i < 8; i++) {
    tube(b, [O(8.8, i, Y + .3), O(8.8, i, F1 - .4)], .34, 0xc2beb4, { sides: 6 }); tube(b, [O(8.8, i, F1), O(8.8, i, EA)], .24, 0x7d302b, { sides: 5 });
    b.pushQuad(0, O(8.85, i, EA - .9), O(8.85, i, EA), O(8.85, i + 1, EA), O(8.85, i + 1, EA - .9), 0x3d6e62);
    const pm = O(6.66, i, 0), qm = O(6.66, i + 1, 0); for (const f of [F1, F2]) for (let m = 0; m < 4; m++) { const t = m / 4; ribbon(d, [[pm[0] + (qm[0] - pm[0]) * t, f, pm[2] + (qm[2] - pm[2]) * t], [pm[0] + (qm[0] - pm[0]) * t, f + 3.3, pm[2] + (qm[2] - pm[2]) * t]], .16, REDW, { across: [qm[0] - pm[0], 0, qm[2] - pm[2]].map(v => v / 5.1) }); }
    // Roof panel: concave slope, eave line lifted at the corners.
    const f = (u, v) => { const r = 11.6 * (1 - v) + .7 * v, y = EA + .1 + 6 * Math.pow(v, 1.3) + .8 * Math.pow(Math.abs(2 * u - 1), 3) * (1 - v), p = O(r, i, 0), q = O(r, i + 1, 0); return [p[0] + (q[0] - p[0]) * u, y, p[2] + (q[2] - p[2]) * u]; };
    surface(b, f, 6, 4, (u, v) => v < .05 ? 0x2f7a72 : 0x2a5f5b);
    surface(b, (u, v) => { const p = f(1 - u, 0), k = v * .3; return [p[0] + (px - p[0]) * k, p[1] - .35 * v - .02, p[2] + (pz - p[2]) * k]; }, 6, 1, 0x4c7a6c);
    for (const w of [0, 1]) { const rg = [0, .25, .5, .75, 1].map(v => { const p = f(0, v); return [p[0], p[1] + .16, p[2]]; }), a = (i + .5) * Math.PI / 4 + .1; ribbon(b, rg, w ? .5 : .42, 0xd9dbd6, { across: w ? [-Math.sin(a), 0, Math.cos(a)] : [0, 1, 0] }); }
    for (let m = 1; m < 12; m++) ribbon(d, [0, .3, .6].map(v => { const p = f(m / 12, v); return [p[0], p[1] + .05, p[2]]; }), .09, 0x3c7a73);
  }
  lathe(b, px, pz, [[.9, EA + 5.9], [1, EA + 6.5], [.4, EA + 6.9], [.55, EA + 7.4], [0, EA + 8.3]], 0xc9ccc8, { sides: 8 });
  // Timber lattice canopy and small sheds on the south side of the terrace.
  const T = frame(26.4, 8.4, .895, -.446);
  for (let k = 0; k <= 8; k++) { T.box(k % 2 ? d : b, -7.5, 7.5, Y + 3, Y + 3.16, -5 + k * 1.25 - .07, -5 + k * 1.25 + .07, 0x9a7350, 0, { bottom: true }); T.box(k % 2 ? d : b, -7.5 + k * 1.875 - .06, -7.5 + k * 1.875 + .06, Y + 2.84, Y + 3, -5, 5, 0x8c6746, 0, { bottom: true }); }
  for (const s of [-7, 0, 7]) for (const t of [-4.6, 4.6]) T.box(b, s - .11, s + .11, Y, Y + 2.9, t - .11, t + .11, 0x84603f);
  const K = frame(13, 20, .905, -.425); K.box(b, -6.5, 6.5, Y, Y + 2.7, -5, 4.2, 0x6fa3a6); K.box(b, -6.9, 6.9, Y + 2.7, Y + 2.9, -.6, 4.6, 0x4a6a9c); K.box(b, -6.9, 6.9, Y + 2.7, Y + 2.9, -5.4, -.6, WHITE);
  for (let k = 0; k < 5; k++) K.box(b, -5.8 + k * 2.4, -3.9 + k * 2.4, Y + .5, Y + 2.2, 4.2, 4.24, 0x486069, GLASS);

  // Shaft: smooth concrete, tapering, with casting joints and a narrow slot of windows
  const S0 = Y + BH + 4, R = y => 4.25 + (3.8 - 4.25) * (y - S0) / (95.7 - S0);
  lathe(b, 0, 0, [[4.25, S0], [R(55), 55], [3.8, 95.7]], WHITE, { sides: 32 });
  for (let y = 26; y < 95; y += 5.5) lathe(d, 0, 0, [[R(y) + .015, y - .05], [R(y) + .015, y + .05]], 0xb1aea6, { sides: 32 });
  // The photo shows a plain white shaft, so only two small slots on the north side remain.
  for (const y of [44, 72]) for (const s of [0]) { const z = -R(y) - .03; b.pushQuad(GLASS, [s - .3, y, z], [s - .3, y + 1.6, z], [s + .3, y + 1.6, z], [s + .3, y, z], 0x3f525b, [0, 0, -1]); }
  // Up-lights on the terrace ring
  for (let i = 0; i < 8; i++) { const [x, z] = oct(6.5, i); addBox(b, x - .22, x + .22, Y + BH + 2, Y + BH + 2.32, z - .22, z + .22, 0x9a968a, GLOW); }

  // Collar and the canopy-like head: octagon leaning outwards, deep eaves, stepped roof
  lathe(b, 0, 0, [[3.8, 95.7], [4.05, 95.85], [4.05, 96.25], [4.65, 97.5], [5.6, 98.2], [6.7, 99.1]], WHITE, { sides: 32 });
  const ring = (r0, y0, r1, y1, hex, o = {}) => { for (let i = 0; i < 8; i++) { const a = oct(r0, i), c = oct(r1, i), e = oct(r1, i + 1), f = oct(r0, i + 1); (o.to || b).pushQuad(o.bucket || 0, [a[0], y0, a[1]], [c[0], y1, c[1]], [e[0], y1, e[1]], [f[0], y0, f[1]], typeof hex === 'function' ? hex(i) : hex); } };
  ring(6.5, 98.9, 7.9, 99.6, WHITE); ring(7.9, 99.6, 8, 100.2, WHITE); ring(8, 100.2, 7.75, 100.3, WHITE);
  const cab = y => 7.75 + (9.65 - 7.75) * (y - 100.3) / 7.5;
  for (const [y0, y1, hex, k] of [[100.3, 100.8, 0xc3b9a8, 0], [100.8, 102.7, 0, 1], [102.7, 104.7, RED, 0], [104.7, 107.5, 0, 1], [107.5, 107.8, WHITE, 0]])
    if (!k) ring(cab(y0), y0, cab(y1), y1, hex);
    else for (let i = 0; i < 8; i++) for (let m = 0; m < 5; m++) {
      const mix = (r, t) => { const p = oct(r, i), q = oct(r, i + 1); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
      const A = mix(cab(y0) - .1, m / 5), B = mix(cab(y1) - .1, m / 5), C = mix(cab(y1) - .1, (m + 1) / 5), D = mix(cab(y0) - .1, (m + 1) / 5), on = y0 > 104 ? (i + m) % 5 < 2 : (i * 5 + m) % 4 === 0;
      b.pushQuad(on ? GLOW : GLASS, [A[0], y0, A[1]], [B[0], y1, B[1]], [C[0], y1, C[1]], [D[0], y0, D[1]], on ? 0x76736a : 0x3e5a69);
      if (m) tube(d, [[A[0], y0, A[1]], [B[0], y1, B[1]]], .06, WHITE, { sides: 4 });
      if (y0 > 104) { const H = mix(cab(105.7) - .02, m / 5), K = mix(cab(105.7) - .02, (m + 1) / 5); tube(d, [[H[0], 105.7, H[1]], [K[0], 105.7, K[1]]], .04, WHITE, { sides: 3 }); }
    }
  for (const y of [100.8, 102.7, 104.7]) ring(cab(y) + .1, y - .1, cab(y) + .12, y + .1, WHITE);
  for (let i = 0; i < 8; i++) {
    const a = oct(cab(100.2) + .02, i), c = oct(cab(107.8) + .02, i);
    tube(b, [[a[0], 100.2, a[1]], [c[0], 107.8, c[1]]], .22, WHITE, { sides: 6 });
    const g = oct(4.1, i), h = oct(7.7, i); tube(d, [[g[0], 96.6, g[1]], [oct(5.9, i)[0], 97.9, oct(5.9, i)[1]], [h[0], 99.5, h[1]]], .14, WHITE, { sides: 5 });
  }
  // Eave with lifted corners
  const lift = (r, y, up) => (u, i) => { const p = oct(r, i), q = oct(r, i + 1), k = Math.abs(u * 2 - 1) ** 2.4; return [p[0] + (q[0] - p[0]) * u, y + up * k, p[1] + (q[1] - p[1]) * u]; };
  const strip = (f, g, hex, to = b, n = 6) => { for (let i = 0; i < 8; i++) surface(to, (u, v) => { const p = f(u, i), q = g(u, i); return p.map((x, m) => x + (q[m] - x) * v); }, n, 1, hex); };
  const e0 = lift(9.65, 107.8, 0), e1 = lift(10.4, 107.95, .45), e2 = lift(10.5, 108.75, .5), e3 = lift(9.6, 109, .15), e4 = lift(5.7, 109.35, 0);
  strip(e1, e0, WHITE); strip(e2, e1, WHITE); strip(e3, e2, WHITE); strip(e4, e3, 0xb9b7ae);
  for (let i = 0; i < 8; i++) { const a = oct(10.45, i), c = oct(5.8, i); tube(d, [[a[0], 109.3, a[1]], [oct(9.6, i)[0], 109.2, oct(9.6, i)[1]], [c[0], 109.4, c[1]]], .13, WHITE, { sides: 5 }); }
  ring(5.7, 109.3, 5.7, 110.2, 0xc3b9a8); ring(6, 110.2, 6, 110.55, WHITE); ring(5.7, 110.15, 6, 110.2, WHITE); ring(6, 110.55, 4.7, 110.7, WHITE); ring(4.7, 110.7, 4.7, 111.2, WHITE);
  // Concave roof, light room and finial
  const prof = [[4.7, 111.2], [3.3, 111.9], [2.35, 112.8], [1.75, 113.8], [1.45, 114.9]];
  for (let k = 0; k < 4; k++) ring(prof[k][0], prof[k][1], prof[k + 1][0], prof[k + 1][1], 0xcac7be);
  for (let i = 0; i < 8; i++) tube(d, prof.map(([r, y]) => { const p = oct(r + .03, i); return [p[0], y, p[1]]; }), .08, WHITE, { sides: 4 });
  lathe(b, 0, 0, [[1.4, 114.9], [1.4, 115.75]], 0xa09c8e, { sides: 12, bucket: GLOW });
  lathe(b, 0, 0, [[1.4, 115.7], [2, 115.8], [2, 116.1], [1.2, 116.4], [.7, 116.6], [.95, 117.4], [.8, 118.1], [.35, 118.7], [.3, 119.2], [.06, 120]], WHITE, { sides: 14 });
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; tube(d, [[Math.cos(a) * 1.43, 114.9, Math.sin(a) * 1.43], [Math.cos(a) * 1.43, 115.75, Math.sin(a) * 1.43]], .06, STEEL, { sides: 4 }); }
}
