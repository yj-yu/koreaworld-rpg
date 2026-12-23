// Jagalchi Market hall, Nampo-dong. Footprint from OSM, 147 m along the quay.
import { GLASS, GLOW, addBox, tube, ribbon, slab, walls, edge } from '../leveled-kit.mjs';
import { WHITE, CONC, DARK, STEEL, curtain, plate, prism, offsetRing, lamp } from './common.mjs';

export const RING = [[-70.2, 28.7], [-64, 23], [-32.4, 13.1], [-22.1, 3.9], [19.4, -8], [76.6, -10.5], [74.2, 13.9], [34.6, 18.1], [-58.4, 44.5], [-65.6, 43.6]];
/** Street and end walls: pale stone with ribbed bands and louvres, teal glass corners with blue floor bands. From a photo. */
function stone({ b, d }, e, i) {
  if (e.len < 9) { e.quad(b, 0, e.len, 5.9, 25.2, 0, 0xcdc9c0); return; }
  const g = Math.min(11, e.len * .28), s0 = i % 2 ? g : 0, s1 = i % 2 ? e.len : e.len - g;
  e.quad(b, s0, s1, 5.9, 25.2, 0, 0xcdc9c0);
  for (let y = 7.2, k = 0; y < 24.6; y += 1.75, k++) { e.quad(b, s0, s1, y, y + .62, .04, 0xaaa79f); for (const h of [.14, .32, .5]) e.quad(d, s0, s1, y + h, y + h + .07, .07, 0x8d8a83); }
  for (let y = 6.6; y < 25; y += 1.75) e.quad(d, s0, s1, y, y + .05, .03, 0xa29f97);
  for (let s = s0 + 5; s < s1 - 6; s += 13.5) for (const y of [8, 13.4, 18.8]) { e.quad(b, s, s + 4.6, y, y + 4.2, .09, 0x6d6a64); for (let q = y + .15; q < y + 4.1; q += .5) e.quad(d, s, s + 4.6, q, q + .22, .13, 0xa19e96); }
  const a = i % 2 ? 0 : e.len - g, c = a + g, n = Math.round(g / 1.9), w = g / n;
  for (const [y0, y1] of [[5.9, 9.4], [11.2, 15.6], [17.4, 25.6]]) { for (let k = 0; k < n; k++) e.quad(b, a + k * w, a + (k + 1) * w, y0, y1, .3, [0x7fb0b0, 0x6fa3a6, 0x8dbab7][(k * 2 + Math.round(y0)) % 3], GLASS); for (let k = 0; k <= n; k++) e.bar(d, a + k * w - .05, a + k * w + .05, y0, y1, .3, .42, 0xc9ccca); for (let y = y0 + 1.4; y < y1 - .5; y += 1.4) e.quad(d, a, c, y, y + .08, .38, 0xc9ccca); }
  for (const y of [9.4, 15.6]) { e.bar(b, a, c, y, y + 1.8, 0, .55, 0x2f4f94); e.quad(d, a, c, y + .85, y + .95, .57, 0x24407c); }
}

export function build(L) {
  const { b, d } = L, ys = [6.2, 10.9, 15.6, 20.3, 25];
  prism(b, RING, -4, .25, CONC, { roof: 0x8f8c86 });
  // Upper floors, glass with white floor lines
  walls(RING, (e, i) => {
    const front = i === 6 || i === 7;
    if (front) curtain(L, e, { ys, bay: 3.2, seed: 11 + i, lit: .16, band: .7, bandOut: .5 });
    else stone(L, e, i);
    // Ground floor: open stalls behind columns on the quay, glazed shops elsewhere
    const n = Math.max(1, Math.round(e.len / 6.4)), w = e.len / n, dep = front ? -3.2 : -.35;
    for (let k = 0; k < n; k++) {
      const a = k * w;
      if (e.len < 12) { e.quad(b, 0, e.len, .25, 5.9, 0, 0xc4c1b9); break; }
      e.quad(b, a, a + w, 4.6, 5.9, front ? -.1 : 0, front ? 0x2f6f86 : 0xc4c1b9);
      e.bar(b, a, a + .7, .25, 5.9, dep, .02, WHITE);
      if (front) {
        e.quad(b, a + .7, a + w, .25, 3.4, dep, k % 3 === 1 ? 0x827c6c : 0x39525e, k % 3 === 1 ? GLOW : GLASS);
        e.quad(b, a + .7, a + w, 3.4, 4.6, dep, 0xb7b9b6);
        for (const t of [.33, .66]) e.bar(d, a + w * t, a + w * t + .1, .25, 3.4, dep, dep + .1, STEEL);
        e.bar(d, a + .9, a + w - .2, .25, 1.05, dep + .3, dep + 1.3, 0x7ea0a8); // fish tank counters
        e.quad(d, a + .9, a + w - .2, 1.06, 1.35, dep + 1.3, 0x5d8f9b, GLASS);
        e.bar(d, a + 1.4, a + w - .8, 4.78, 5.62, -.1, .06, WHITE);
      } else {
        e.quad(b, a + .7, a + w, .25, 4.6, dep, 0x3d5965, GLASS);
        for (const t of [.4, .7]) e.bar(d, a + w * t, a + w * t + .1, .25, 4.6, dep, dep + .1, STEEL);
        e.bar(d, a + .7, a + w, 2.7, 2.82, dep, dep + .12, STEEL);
      }
    }
    if (front) {
      e.bar(b, 0, e.len, 5.55, 5.85, .3, 2.6, WHITE);
      for (let s = 3; s < e.len; s += 6.4) { e.quad(d, s, s + 1.6, 5.53, 5.535, 1, WHITE); d.pushQuad(GLOW, e.p(s, 5.53, 1.2), e.p(s, 5.53, 1.6), e.p(s + 1.8, 5.53, 1.6), e.p(s + 1.8, 5.53, 1.2), 0xfff0d2, [0, -1, 0]); }
    }
  });
  slab(b, RING, 25.2, 0x77787a);
  // Terrace along the street, screened by a pale lattice of louvres.
  walls(offsetRing(RING, -.3), (e, i) => { if (i === 6 || i === 7 || e.len < 5) return; const n = Math.max(1, Math.round(e.len / 3.4)), w = e.len / n;
    for (const y of [25.2, 26.9, 28.6]) e.bar(b, 0, e.len, y, y + .22, -.12, .12, 0xdad7cf);
    for (let k = 0; k <= n; k++) e.bar(b, Math.min(e.len - .25, k * w), Math.min(e.len, k * w + .25), 25.4, 28.6, -.12, .12, 0xdad7cf, 0, { top: false });
    for (let k = 0; k < n; k++) for (let y = 25.7; y < 28.5; y += .42) if (y < 26.7 || y > 27.2) e.quad(d, k * w + .25, (k + 1) * w, y, y + .2, 0, 0xb9b6ad); });
  const inner = offsetRing([[-60, 28.5], [-32.4, 16], [-20, 7], [19.4, -3], [71, -6], [70, 11], [34, 14.5], [-57, 40]], -2.2);
  walls(inner, (e, i) => curtain(L, e, { ys: [25.2, 29.2], bay: 5.6, seed: 40 + i, lit: .2, band: .5 }));
  slab(b, inner, 29.2, 0x8a8b8b);
  // Folded white sail roof over the harbour half. Plan points come from an aerial view with the roof lean taken off;
  // heights are estimated from its light and shade.
  const Q = (x, y, h) => [(x - 550) * .1545 + .14 * h, h, (y - 550) * .1545 - .2 * h], mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
  const line = (P, t) => { const x = Math.min(P.length - 1.0001, t * (P.length - 1)), i = Math.floor(x); return mix(P[i], P[i + 1], x - i); };
  const LOW = [Q(65, 880, 28), Q(240, 855, 29.5), Q(440, 792, 32), Q(560, 762, 33.5), Q(740, 722, 35), Q(900, 690, 35.5), Q(970, 662, 36), Q(1010, 622, 37), Q(1034, 560, 38.5)];
  const CREASE = [Q(68, 876, 28.2), Q(230, 790, 31), Q(440, 775, 34), Q(556, 740, 37), Q(730, 690, 39), Q(860, 635, 40), Q(970, 574, 41), Q(1003, 566, 40.5), Q(1034, 556, 39)];
  const EDGE = [Q(230, 790, 31), Q(330, 735, 34), Q(430, 680, 36.5), Q(535, 622, 39), Q(640, 565, 41)], FOOT = [Q(230, 790, 31), Q(311, 782, 32.2), Q(390, 777, 33.2), Q(480, 765, 34.8), Q(556, 740, 37)];
  const NORTH = [Q(640, 565, 31), Q(750, 566, 31.3), Q(860, 568, 32), Q(970, 572, 33)], TOP = [CREASE[3], CREASE[4], CREASE[5], CREASE[6]];
  const sheet = (A, B, nu, nv, t, hex, under) => plate(b, (u, v) => { const p = mix(line(A, u), line(B, u), v); return [p[0], p[1] + .5 * Math.sin(v * Math.PI), p[2]]; }, nu, nv, t, hex, under);
  sheet(CREASE, LOW, 24, 3, .9, 0xe2dfd8, 0xc6c4bd); sheet(EDGE, FOOT, 12, 4, .9, 0xe2dfd8, 0xc6c4bd); sheet(NORTH, TOP, 9, 4, .7, 0x8f9da6, 0xaeb0ae);
  b.pushQuad(0, NORTH[0], CREASE[3], [CREASE[3][0], 36.4, CREASE[3][2]], [EDGE[4][0], 40.4, EDGE[4][2]], 0xc6c4bd);
  // Panel joints on the top and the underside, and the leaning struts that hold the wing tips.
  for (const [A, B, n, h] of [[CREASE, LOW, 24, .06], [EDGE, FOOT, 14, .06], [NORTH, TOP, 9, .06]]) for (let k = 1; k < n; k++) { const pts = [0, .33, .66, 1].map(v => { const p = mix(line(A, k / n), line(B, k / n), v); return [p[0], p[1] + .5 * Math.sin(v * Math.PI) + h, p[2]]; }); ribbon(k % 4 ? d : b, pts, .14, 0xa9a8a3, { across: [1, 0, .2] }); ribbon(d, pts.map(p => [p[0], p[1] - 1.02, p[2]]), .12, 0x9f9e99, { across: [1, 0, .2] }); }
  for (const p of [EDGE[2], EDGE[3], EDGE[4], CREASE[6], CREASE[7], LOW[7], LOW[1], LOW[2]]) for (const k of [-2.6, 2.6]) { const f = [Math.max(-58, Math.min(70, p[0] + k - 3)), 25.2, p[2] + (p[2] < 10 ? 5 : -4)]; tube(b, [f, [p[0], p[1] - .9, p[2]]], .26, 0xdad7cf, { sides: 6 }); }
  { const g = [...LOW.slice(1)]; ribbon(b, g.map(p => [p[0], p[1] - .95, p[2] - .3]), .16, 0xb9bfc2, { across: [0, 0, 1], bucket: GLOW }); }
  // Glass stair towers breaking the quay front, with a round clock-like blank sign
  for (const [i, s, w] of [[7, 30, 9], [7, 74, 7]]) {
    const e = edge(RING[i], RING[i + 1], -1), k = e.p(1, 0, 1).map((v, m) => v - e.p(1, 0, 0)[m]), out = k[2] > 0 ? 1 : -1;
    const g = edge(RING[i], RING[i + 1], -out);
    const f = g.p(1, 0, 1)[2] - g.p(1, 0, 0)[2] > 0 ? g : e;
    f.bar(b, s, s + w, 5.85, 28.6, 0, 1.7, WHITE);
    for (let y = 7; y < 27; y += 2.7) f.quad(b, s + .6, s + w - .6, y, y + 2.3, 1.74, 0x5d8794, GLASS);
    for (let y = 7; y < 27; y += 2.7) for (const t of [.36, .64]) f.bar(d, s + w * t, s + w * t + .08, y, y + 2.3, 1.74, 1.84, WHITE);
  }
  // Quay side steps, lamps and roof plant
  const e = edge(RING[7], RING[8]), sg = e.p(1, 0, 1)[2] > e.p(1, 0, 0)[2] ? 1 : -1;
  for (const s of [8, 48, 88]) { const p = e.p(s, 0, 4.2 * sg); lamp(d, p[0], p[2], 0, 5); }
  for (const [x, z] of [[-45, 24], [10, 3], [50, -2]]) { addBox(b, x - 3, x + 3, 29.55, 31.2, z - 1.6, z + 1.6, 0x9ca1a3); for (const k of [-1.5, 1.5]) tube(d, [[x + k, 31.2, z], [x + k, 31.5, z]], .7, DARK, { sides: 8 }); }
}
