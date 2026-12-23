// Busan Tower, Yongdusan Park. Section radii follow the earlier photo study in
// audit/regional-landmarks/busan-tower.md. The hall plan is the OSM footprint.
import { GLASS, GLOW, addBox, lathe, tube, railing, slab, walls, surface } from '../leveled-kit.mjs';
import { WHITE, CONC, STONE, STEEL, curtain, prism, offsetRing, lamp, stairs } from './common.mjs';

export const HALL = [[46.9, 39.4], [.5, 59.3], [-.1, 57.7], [-3.4, 59.1], [-9.2, 44.3], [-12, 7.1], [-6.9, -1.8], [26.3, -15.6], [32, -16.3], [43.6, -10.3], [53.4, 9.2], [57.2, 10.7], [54, 21.4], [48.4, 19.5], [39.6, 23.5]];
export const TOP = 5.6;
const RED = 0x8e463a;
const oct = (r, i) => { const a = (i + .5) * Math.PI / 4; return [Math.cos(a) * r, Math.sin(a) * r]; };

export function build(L) {
  const { b, d } = L;
  // Hall under the terrace, two floors showing where the hill drops to the south
  prism(b, HALL, -11, TOP, 0xbdb7ab, { roof: 0xa9a59c });
  walls(HALL, (e, i) => {
    if (e.len < 3) return;
    e.bar(b, -.1, e.len + .1, TOP - .7, TOP + .25, 0, .35, WHITE);
    e.bar(b, 0, e.len, .1, .45, 0, .14, 0x8e897f);
    const n = Math.max(1, Math.round(e.len / 4.4)), w = e.len / n;
    for (let k = 0; k < n; k++) for (const [y, h] of [[1, 3.2], [-3.4, 2.6]]) {
      const a = k * w + .55, c = (k + 1) * w - .55, on = (k * 7 + i * 3 + (y > 0 ? 1 : 0)) % 6 === 0;
      e.quad(b, a, c, y, y + h, .03, on ? 0x7a766a : 0x486069, on ? GLOW : GLASS);
      e.bar(d, a - .12, c + .12, y - .14, y, 0, .22, WHITE); e.bar(d, a - .12, c + .12, y + h, y + h + .1, 0, .16, WHITE);
      for (const t of [0, .5, 1]) e.bar(d, a + (c - a) * t - .05, a + (c - a) * t + .05, y, y + h, .03, .12, 0x6d757a);
    }
    for (let k = 0; k <= n; k++) e.bar(b, Math.max(0, k * w - .3), Math.min(e.len, k * w + .3), -5, TOP - .7, 0, .16, 0xcbc5b9);
  });
  const rail = offsetRing(HALL, -.3).map(([x, z]) => [x, TOP + .25, z]);
  railing(d, [[10, TOP + .25, -8.4], ...rail.slice(7), ...rail.slice(0, 5), [-11.4, TOP + .25, 13]], { gap: 2.6, bars: 2, hex: 0x868d90 });
  addBox(b, 22, 31, TOP, TOP + 2.7, 16, 24, 0xc6c1b6); addBox(b, 21.6, 31.4, TOP + 2.7, TOP + 2.95, 15.6, 24.4, WHITE, 0, { bottom: true });
  addBox(b, 24.6, 28.4, TOP + .1, TOP + 2.3, 24, 24.06, 0x486069, GLASS);
  for (const [x, z] of [[-4, 40], [14, 46], [36, 36], [44, 4], [28, -9], [-5, 21]]) lamp(d, x, z, TOP, 3.6);
  for (const [x, z] of [[10, 38], [24, 32], [36, 10]]) { addBox(d, x - 1, x + 1, TOP + .38, TOP + .46, z - .25, z + .25, 0x86613f, 0, { bottom: true }); for (const k of [-.8, .8]) addBox(d, x + k - .06, x + k + .06, TOP, TOP + .38, z - .2, z + .2, 0x55595c); }

  // Tower lobby: 16 sided glazed drum with an upper ring on the terrace
  const P = (r, y, hex, o = {}) => lathe(b, 0, 0, [[r, y[0]], [r, y[1]]], hex, { sides: 16, hard: true, ...o });
  const Y = TOP;
  lathe(b, 0, 0, [[11, -8], [11, Y + .3], [9.2, Y + .3]], STONE, { sides: 16, hard: true });
  P(9.2, [Y + .3, Y + 3.3], 0x486069, { bucket: GLASS });
  lathe(b, 0, 0, [[9.2, Y + 3.05], [9.9, Y + 3.1], [9.9, Y + 3.8], [7.2, Y + 3.8]], WHITE, { sides: 16, hard: true });
  P(7.2, [Y + 3.8, Y + 5.5], 0x486069, { bucket: GLASS });
  lathe(b, 0, 0, [[7.2, Y + 5.45], [7.7, Y + 5.5], [7.7, Y + 6], [5, Y + 6.1]], WHITE, { sides: 16, hard: true });
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    tube(b, [[c * 9.35, Y + .3, s * 9.35], [c * 9.35, Y + 3.2, s * 9.35]], .2, WHITE, { sides: 5 });
    tube(d, [[c * 7.25, Y + 3.8, s * 7.25], [c * 7.25, Y + 5.5, s * 7.25]], .1, WHITE, { sides: 4 });
    const m = a + Math.PI / 16, r = 9.2 * Math.cos(Math.PI / 16) + .04;
    tube(d, [[Math.cos(m) * r, Y + .3, Math.sin(m) * r], [Math.cos(m) * r, Y + 3.1, Math.sin(m) * r]], .05, STEEL, { sides: 4 });
    addBox(d, Math.cos(m) * 9.55 - .16, Math.cos(m) * 9.55 + .16, Y + 3.02, Y + 3.08, Math.sin(m) * 9.55 - .16, Math.sin(m) * 9.55 + .16, 0xffe2b4, GLOW, { bottom: true });
  }

  // Shaft: smooth concrete, tapering, with casting joints and a narrow slot of windows
  const R = y => 4.25 + (3.8 - 4.25) * (y - Y - 6.6) / (95.7 - Y - 6.6);
  lathe(b, 0, 0, [[5.3, Y + 6], [5.2, Y + 6.5], [4.25, Y + 7]], 0xcfccc4, { sides: 32 });
  lathe(b, 0, 0, [[4.25, Y + 7], [R(40), 40], [R(68), 68], [3.8, 95.7]], WHITE, { sides: 32 });
  for (let y = 18; y < 95; y += 5.5) lathe(d, 0, 0, [[R(y) + .015, y - .05], [R(y) + .015, y + .05]], 0xb1aea6, { sides: 32 });
  for (const q of [0, 1, 2, 3]) {
    const a = q * Math.PI / 2 + Math.PI / 4, t = [-Math.sin(a), Math.cos(a)];
    for (let y = 22; y < 92; y += 11) {
      const p = (s, yy) => [Math.cos(a) * (R(yy) + .03) + t[0] * s, yy, Math.sin(a) * (R(yy) + .03) + t[1] * s];
      b.pushQuad(GLASS, p(-.3, y), p(-.3, y + 1.8), p(.3, y + 1.8), p(.3, y), 0x3f525b, [Math.cos(a), 0, Math.sin(a)]);
    }
  }
  // Up-lights on the terrace ring
  for (let i = 0; i < 8; i++) { const [x, z] = oct(6.4, i); addBox(b, x - .22, x + .22, Y + 6.02, Y + 6.35, z - .22, z + .22, 0x9a968a, GLOW); }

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
