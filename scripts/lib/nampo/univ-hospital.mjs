// Pusan National University Hospital, Ami-dong. Blocks read from an aerial view with the roof lean taken off (reference only):
// long north ward slab, lower treatment blocks and a glazed spine behind, two part tower to the south-east, helipad tower to
// the south, and a round entrance hall under a disc roof at the north-east corner. Heights and facades are estimated.
import { GLASS, GLOW, addStrut, lathe, slab, tube, walls } from '../leveled-kit.mjs';
import { WHITE, frame, prism, curtain, lamp } from './common.mjs';
import { bandGrid } from './punched.mjs';
import { lettering } from './jamo.mjs';

const IVORY = 0xcdc7b9, TILE = 0xbcb4a4, GREY = 0x9fa4a5, TEAL = 0x3f7480, GREEN = 0x6b9871, GRAVEL = 0x9d9a90, FL = 3.8, K = .03;
const R = frame(0, 0, 1, K); // s east, t south
const rect = (a, c, p, q) => R.ring([[a, p], [c, p], [c, q], [a, q]]);
/** [west, east, north, south, floors] of each block. */
export const BLOCKS = { ward: [-52, 21, -64, -39, 10], spine: [-27, -18.5, -39, 38, 3], mid: [-18.5, 24, -39, 0, 4], low: [-18.5, 24, 2, 23, 4], east: [36, 51, 11, 55, 7], west: [23.5, 36, 23, 66, 6], pad: [-34, 10, 43.5, 67, 8] };
const H = n => .3 + n * FL;

export function build(L) {
  const { b, d } = L, bx = R.box;
  const tower = (key, { wall = IVORY, pier = TILE, bay = 5.4, seed = 0, heads = [], top = GREEN, hide = [] } = {}) => {
    const [a, c, p, q, f] = BLOCKS[key], ring = rect(a, c, p, q), y1 = H(f);
    prism(b, ring, -10, .3, 0x9b978d, { roof: null });
    walls(ring, (e, i) => { // 0 north, 1 east, 2 south, 3 west
      if (hide.includes(i)) return;
      const ys = Array.from({ length: f + 1 }, (_, k) => H(k));
      if (heads.includes(i)) { // blank tiled end with one window strip
        const u = e.len * .4, v = e.len * .6; e.quad(b, 0, u, .3, y1, 0, wall); e.quad(b, v, e.len, .3, y1, 0, wall);
        for (let k = 0; k < f; k++) { e.quad(b, u, v, H(k), H(k) + 1.2, -.05, TEAL); const on = (k + seed) % 4 === 1; e.quad(b, u, v, H(k) + 1.2, H(k + 1), -.2, on ? 0x6f6b5c : 0x4a5f69, on ? GLOW : GLASS); for (const [g, h] of [[0, u], [v, e.len]]) e.quad(d, g, h, H(k + 1) - .05, H(k + 1) + .03, .02, 0xaaa496); }
      } else {
        bandGrid(L, e, { ys, n: Math.max(2, Math.round(e.len / bay)), band: .42, wall, pier, pierW: .8, pierOut: .1, every: 2, lit: (k, g) => (k * 7 + g * 5 + i * 3 + seed) % 13 < 2 });
        for (let g = 1; g < f; g++) e.quad(d, 0, e.len, H(g) - .05, H(g) + .05, .03, 0xaaa496);
      }
      e.bar(b, 0, e.len, y1, y1 + 1.2, -.3, .3, wall); e.bar(d, 0, e.len, y1 + .4, y1 + .7, .3, .38, GREY);
    });
    slab(b, ring, y1 + .1, top); return y1 + .1;
  };
  const patch = (y, a, c, p, q, hex) => bx(b, a, c, y, y + .12, p, q, hex), hut = (y, a, c, p, q, h, hex = IVORY) => { bx(b, a, c, y, y + h, p, q, hex); bx(b, a - .3, c + .3, y + h, y + h + .3, p - .3, q + .3, TILE, 0, { bottom: true }); };
  const fans = (y, list) => { for (const [s, t] of list) { bx(b, s - 1.9, s + 1.9, y, y + 2, t - 1.5, t + 1.5, 0xb3b5b2); for (const k of [-.9, .9]) { const p = R.P(s + k, 0, t); tube(d, [[p[0], y + 2, p[2]], [p[0], y + 2.3, p[2]]], .7, 0x5e6466, { sides: 8 }); } } };

  // North ward slab with roof garden, tank row and plant.
  let y = tower('ward', { heads: [1, 3], bay: 5.2, top: GRAVEL });
  patch(y, -50, -31, -62, -53, GREEN); patch(y, 9, 20, -52, -41, GREEN); patch(y, -28, 7, -51, -42, 0xaaa697); hut(y, -27, -8, -61.5, -55.5, 3.4); hut(y, -7, 19, -62, -56, 2.6, TILE); fans(y, [[-46, -44], [-41, -44], [-36, -44]]);
  for (let k = 0; k < 4; k++) { const p = R.P(-43 + k * 3.4, 0, -50); tube(b, [[p[0], y, p[2]], [p[0], y + 2.1, p[2]]], 1.3, WHITE, { sides: 9 }); }
  // Lower blocks and the glazed spine between them.
  y = tower('mid', { seed: 3, hide: [0], bay: 6 }); patch(y, -8, 2, -36, -22, 0x8fb5ae); hut(y, 4, 20, -34, -26, 2.8, TILE); fans(y, [[-14, -8], [-14, -13], [16, -10]]);
  y = tower('low', { seed: 6, bay: 6, top: 0x8f8f89 }); patch(y, -11, 4, 5, 19, WHITE); hut(y, 7, 18, 7, 17, 3, 0x8aa0a4);
  y = tower('spine', { seed: 1, wall: 0x9fb0ac, pier: 0x8b9d9a, hide: [0], top: 0x86aaa2 });
  for (let t = -36; t < 37; t += 3) bx(d, -27, -18.5, y, y + .22, t, t + .25, 0xc4cdc9);
  // South-east tower in two parts.
  y = tower('east', { seed: 4, heads: [0, 2] }); hut(y, 40, 46, 30, 41, 3.4); fans(y, [[47, 18], [47, 23]]); patch(y, 37.5, 41, 13, 28, 0x9a9a92);
  y = tower('west', { seed: 8, heads: [0, 2], hide: [] }); fans(y, [[27, 34], [27, 40], [32, 40]]); hut(y, 30, 35, 46, 55, 3);
  // Helipad tower: plain painted square with ring and bars, plant on the west part.
  y = tower('pad', { seed: 10, bay: 5 }); patch(y, -14.5, 9, 47.5, 66, 0x5f9a68); patch(y, -33, -15.5, 45, 66, GRAVEL); fans(y, [[-25, 60], [-20, 60], [-25, 64], [-20, 64]]); hut(y, -11, -3, 44, 48, 3.2, WHITE); hut(y, -32, -27, 46, 60, 2.8, TILE);
  { const c = [-2.5, 57], ln = (s0, t0, s1, t1) => addStrut(b, R.P(s0, y + .15, t0), R.P(s1, y + .15, t1), .13, 0xd6d3c4); for (let i = 0; i < 24; i++) { const u = i / 12 * Math.PI, v = (i + 1) / 12 * Math.PI; ln(c[0] + 6 * Math.cos(u), c[1] + 6 * Math.sin(u), c[0] + 6 * Math.cos(v), c[1] + 6 * Math.sin(v)); } ln(c[0] - 1.4, c[1] - 2, c[0] - 1.4, c[1] + 2); ln(c[0] + 1.4, c[1] - 2, c[0] + 1.4, c[1] + 2); ln(c[0] - 1.4, c[1], c[0] + 1.4, c[1]); }
  // Link bridge between the two southern towers.
  bx(b, 10, 23.5, 8, 11.6, 49, 53, 0x5a7985, GLASS, { bottom: true }); bx(b, 10, 23.5, 11.6, 12, 48.8, 53.2, WHITE); bx(b, 10, 23.5, 7.6, 8, 48.8, 53.2, WHITE, 0, { bottom: true });

  // Round entrance hall: glass drum under a wide pale disc with a raised eye.
  const [cx, , cz] = R.P(47.5, 0, -36.5), S = 40, r = 8.6, D = 11.6;
  lathe(b, cx, cz, [[r + .3, -8], [r + .3, .35]], 0xa9a59b, { sides: S }); lathe(b, cx, cz, [[r, .3], [r, 8.4]], 0x4f7480, { sides: S, bucket: GLASS });
  lathe(b, cx, cz, [[r - .1, 8.3], [D - .3, 8.5], [D, 8.8], [D, 9.7], [D - .7, 10], [2.4, 10.5], [2.2, 11.1], [0, 11.5]], 0xc3c5c3, { sides: S }); lathe(b, cx, cz, [[D + .02, 9.1], [D + .06, 9.35]], 0xb4ad97, { sides: S, bucket: GLOW });
  for (const q of [4.5, 7, 9.4]) tube(d, Array.from({ length: S }, (_, i) => [cx + q * Math.cos(i / S * 2 * Math.PI), 10.5 - (q - 2.4) * .058 + .03, cz + q * Math.sin(i / S * 2 * Math.PI)]), .05, 0x9a9d9b, { sides: 3, closed: true });
  for (let i = 0; i < S; i++) { const a = i / S * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); tube(i % 2 ? d : b, [[cx + (r + .06) * c, .3, cz + (r + .06) * s], [cx + (r + .06) * c, 8.4, cz + (r + .06) * s]], .08, WHITE, { sides: 4 }); if (i % 5 === 0) tube(b, [[cx + (D - 1) * c, -6, cz + (D - 1) * s], [cx + (D - 1) * c, 8.6, cz + (D - 1) * s]], .28, WHITE, { sides: 7 }); }
  for (const h of [3.1, 5.8]) lathe(b, cx, cz, [[r + .1, h], [r + .1, h + .25]], WHITE, { sides: S });
  lathe(b, cx, cz, [[r + .12, .35], [r + .12, 2.9]], 0xb0a586, { sides: 7, from: -.35, to: .35, bucket: GLOW });
  // Glass lobby between the ward slab and the round hall, and the low glazed walkway along the road.
  { const g = rect(21, 40, -46, -37.5); prism(b, g, -8, .3, 0x9b978d, { roof: null }); walls(g, (e, i) => { if (i === 1 || i === 3) return; curtain(L, e, { ys: [.3, 4.4, 8.6], bay: 2.7, band: .6, bandOut: .2, tints: [0x55707b, 0x5f7a85, 0x4e6872], lit: .2, glow: 0x6f6b5c, seed: 31, transom: false }); }); slab(b, g, 8.9, 0xc3c5c3); }
  bx(b, 56, 63, 4, 4.3, 38, 74, 0x93aba9, GLASS, { bottom: true }); for (let t = 38; t <= 74; t += 6) { for (const s of [56.2, 62.6]) { bx(b, s, s + .25, -8, 4, t - .12, t + .13, WHITE, 0, { top: false }); } bx(b, 56, 63, 4.3, 4.45, t - .12, t + .13, WHITE); }
  // Hospital name on the east head of the ward slab and on the south-east tower.
  walls(rect(...BLOCKS.ward.slice(0, 4)), (e, i) => { if (i === 1) lettering(b, '부산대학교병원', 2.1, (x, v) => e.p(e.len / 2 + x * dir(e), 34.6 + v, .3), TEAL, { weight: .15 }); });
  walls(rect(...BLOCKS.east.slice(0, 4)), (e, i) => { if (i === 1) lettering(b, '부산대학교병원', 2.2, (x, v) => e.p(e.len / 2 + x * dir(e), H(7) + 1.5 + v, .1), TEAL, { weight: .15 }); });
  for (const [s, t] of [[60, -20], [60, 0], [56, 20]]) { const p = R.xz(s, t); lamp(d, p[0], p[1], 0, 4.6); }
}
// Letters must read left to right from outside whichever way the edge runs.
function dir(e) { const o = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]); return e.dx * o[2] - e.dz * o[0] > 0 ? 1 : -1; }
