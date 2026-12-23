// Jagalchi Market hall, Nampo-dong. Footprint from OSM, 147 m along the quay.
import { GLASS, GLOW, addBox, addStrut, tube, railing, slab, walls, edge } from '../leveled-kit.mjs';
import { WHITE, CONC, DARK, STEEL, curtain, plate, prism, offsetRing, lamp, stairs } from './common.mjs';

export const RING = [[-70.2, 28.7], [-64, 23], [-32.4, 13.1], [-22.1, 3.9], [19.4, -8], [76.6, -10.5], [74.2, 13.9], [34.6, 18.1], [-58.4, 44.5], [-65.6, 43.6]];
export function build(L) {
  const { b, d } = L, ys = [6.2, 10.9, 15.6, 20.3, 25];
  prism(b, RING, -4, .25, CONC, { roof: 0x8f8c86 });
  // Upper floors, glass with white floor lines
  walls(RING, (e, i) => {
    const front = i === 6 || i === 7;
    curtain(L, e, { ys, bay: front ? 3.2 : 4.2, seed: 11 + i, lit: front ? .16 : .1, band: front ? .7 : 1.5, bandOut: front ? .5 : .15 });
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
  slab(b, RING, 25.2, 0xa5a39c);
  // Harbour viewing deck: parapet rail and set back glazed top floors under the wings
  const rail = offsetRing(RING, -.35).map(([x, z]) => [x, 25.2, z]);
  railing(d, [...rail, rail[0]], { gap: 3, bars: 3, hex: 0xb8bfc2 });
  const inner = offsetRing([[-62, 28.5], [-32.4, 14.5], [-20, 4.6], [19.4, -7], [73, -9], [71, 11], [34, 14.5], [-57, 40]], -2.2);
  walls(inner, (e, i) => curtain(L, e, { ys: [25.2, 29.4], bay: 4.6, seed: 40 + i, lit: .2, band: .5 }));
  slab(b, inner, 29.55, 0x9b9a94);
  // Three gulls. s runs along the quay, wings lift from a low body to raised tips.
  const F = [[-63.5, 47], [-31, 38], [1.5, 28.6], [34, 19.7], [55, 17], [77, 14.6]], B = [[-67, 23.5], [-38, 13.6], [-10, .6], [18, -9], [48, -11.4], [78.5, -12.6]];
  const on = (A, t) => { const k = Math.min(A.length - 2, Math.floor(t * (A.length - 1))), f = t * (A.length - 1) - k; return [0, 1].map(m => A[k][m] * (1 - f) + A[k + 1][m] * f); };
  for (const [a, c, H, seed] of [[0, .345, 8.2, 1], [.3275, .6725, 11, 2], [.655, 1, 8.8, 3]]) {
    const mid = seed === 2 ? .46 : seed === 1 ? .6 : .4;
    const y = (u, v) => {
      const t = u < mid ? (mid - u) / mid : (u - mid) / (1 - mid);
      const wing = Math.sin(Math.min(1, t * 1.06) * Math.PI / 2) ** .8 * .86 + t ** 4 * .16;
      return 30.6 + wing * H * (.35 + .65 * v ** 1.3) + (1 - t) * v * .8;
    };
    const fn = (u, v) => {
      const t = Math.abs(u - mid) / Math.max(mid, 1 - mid), s = a + (c - a) * u, f = on(F, s), k = on(B, s), q = .02 + (1.08 + .1 * (1 - t)) * v - t * .1 * v;
      return [k[0] + (f[0] - k[0]) * q, y(u, v), k[1] + (f[1] - k[1]) * q];
    };
    plate(b, (u, v) => fn(u, 1 - v), 22, 6, (u, v) => .5 + .5 * (1 - v), WHITE, 0xc9cac6);
    // Body rib, struts and underside lights
    for (const u of [.08, .24, .42, .6, .78, .93]) {
      const p = fn(u, .8), q = fn(u, .72); addStrut(b, [q[0], 29.5, q[2]], [p[0], p[1] - .7, p[2]], .17, WHITE);
      const g = fn(u, .15); addStrut(b, [g[0], 29.5, g[2]], [g[0], g[1] - .5, g[2]], .15, WHITE);
    }
    for (let k = 1; k < 11; k++) { const pts = []; for (let j = 0; j <= 5; j++) { const p = fn(k / 11, .06 + j * .18); pts.push([p[0], p[1] + .03, p[2]]); } tube(d, pts, .05, 0xb3b5b3, { sides: 3 }); }
    const line = []; for (let k = 0; k <= 22; k++) { const p = fn(k / 22, 1); line.push([p[0], p[1] - .95, p[2]]); } tube(b, line, .09, 0xb9bfc2, { sides: 4, bucket: GLOW });
  }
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
