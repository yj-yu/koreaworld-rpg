// Pohang Canal Hall (2014) at the mouth of the canal: a glass drum that widens upwards on raked
// columns, with straw parasols on its terrace and the foot bridge that starts from its third floor.
// Place, plan circles, bridge line, canopies: aerial view. Front, bands, colours, stairs: photograph
// on korean.visitkorea.or.kr. Estimated: heights (from the photograph with the plan circle), the side
// away from the camera, bridge piers and gradient. The picture on the screen is left blank.
import { createLeveled, ribbon, lathe } from '../leveled-kit.mjs';
import { signText } from '../hangul-mesh.mjs';
import { facing } from './frame.mjs';
import { shade, mix } from './hall.mjs';

const WHITE = 0xcfcfca, CONC = 0xb9b8b1, RUST = 0x9c5038, STEEL = 0x8b9092, TEALR = 0x2f8ea6;

export function build() {
  const L = createLeveled({ flat: 'all', seed: 11, matte: { rough: .42, metal: .12 } }), { b, d } = L, D = Math.PI / 180;
  const F = facing(0, 0, -.51, .86), pt = (a, r, y) => F.p(r * Math.sin(a), y, r * Math.cos(a));
  // Curved sheet between two angles; a is measured from the front towards the right.
  const sheet = (B, a0, a1, r0, r1, y0, y1, n, hex, dir = 1) => { for (let i = 0; i < n; i++) { const p = mix(a0, a1, i / n), q = mix(a0, a1, (i + 1) / n), m = (p + q) / 2; F.quad(B, [pt(p, r0, y0), pt(q, r0, y0), pt(q, r1, y1), pt(p, r1, y1)], typeof hex === 'function' ? hex(i, m) : hex, [Math.sin(m) * dir, 0, Math.cos(m) * dir]); } };
  const ring = (B, r0, r1, y0, y1, n, hex, up, a0 = 0, a1 = 2 * Math.PI) => { for (let i = 0; i < n; i++) { const p = mix(a0, a1, i / n), q = mix(a0, a1, (i + 1) / n); F.quad(B, [pt(p, r0, y0), pt(q, r0, y0), pt(q, r1, y1), pt(p, r1, y1)], hex, [0, up, 0]); } };

  // Glass drum: five bands of blue, teal and clear panes, no two quite alike.
  const G0 = 9.1, G1 = 17.8, R = y => mix(11, 12.6, (y - G0) / (G1 - G0)), N = 64, TAU = 2 * Math.PI;
  const bands = [[0, .21, 0x1c5e96], [.21, .55, 0x24505c], [.55, .66, 0x2b8296], [.66, .917, 0x1f5c9c], [.917, 1, 0x3796a8]];
  bands.forEach(([p, q, hex], j) => { const y0 = mix(G0, G1, p), y1 = mix(G0, G1, q); sheet(b, 0, TAU, R(y0), R(y1), y0, y1, N, i => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453, k = v - Math.floor(v); return shade(hex, .84 + k * .36 + (j === 1 && k > .86 ? .4 : 0)); }); });
  for (const [p] of [...bands, [1]]) { const y = mix(G0, G1, p); sheet(d, 0, TAU, R(y) + .04, R(y) + .04, y - .035, y + .035, 32, 0x24414e); }
  for (let i = 0; i < N; i++) { const a = i / N * TAU, t = F.p(Math.cos(a), 0, -Math.sin(a)), o = F.p(0, 0, 0); ribbon(d, [pt(a, R(G0) + .04, G0), pt(a, R(G1) + .04, G1)], .06, 0x1f3a47, { across: t.map((v, k) => v - o[k]) }); }
  ring(b, 11, 7, G0, G0, 24, 0x6d7276, -1); sheet(b, 0, TAU, R(G0) + .02, R(G0) + .02, G0 - .16, G0, 32, 0x9ea3a3);
  // Terrace, its parapet inside and the round top floor.
  ring(b, 12.1, 7.2, 16.7, 16.7, 32, 0xa39c8f, 1); sheet(b, 0, TAU, 12.1, 12.3, 16.7, G1, 32, 0x4b8b99, -1); ring(b, 12.62, 12.3, G1, G1, 32, 0xc3c8c8, 1);
  sheet(b, 0, TAU, 7.2, 7.4, 16.7, 19.9, 36, i => shade(i % 7 ? 0x2f8195 : 0x2f6a7c, 1 + (i * 5 % 4 - 1.5) * .08));
  for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, o = F.p(0, 0, 0); ribbon(d, [pt(a, 7.26, 16.7), pt(a, 7.44, 19.9)], .06, 0x254a56, { across: F.p(Math.cos(a), 0, -Math.sin(a)).map((v, k) => v - o[k]) }); }
  ring(b, 7.4, 8, 19.85, 19.85, 32, 0xa6a8a4, -1); sheet(b, 0, TAU, 8, 8.05, 19.85, 20.5, 40, WHITE); ring(b, 8.05, 0, 20.5, 20.62, 24, 0xd2d2cd, 1);
  sheet(b, 0, TAU, 2.4, 2.4, 20.5, 22.6, 20, i => shade(0xbfc2c0, 1 - (i % 2) * .06)); ring(b, 2.55, 0, 22.6, 22.75, 12, 0xcacbc6, 1); sheet(b, 0, TAU, 2.55, 2.55, 22.35, 22.6, 16, WHITE);
  F.box(b, .55, .62, 22.7, 26, -.03, .04, 0x7b7f80); F.box(d, -1.4, -.4, 20.6, 21.6, 3.6, 4.6, 0xa9adad); F.box(d, 3.2, 4.6, 20.6, 21.5, -2.6, -1.4, 0xa9adad);
  // Straw parasols along the terrace.
  for (const a of [-59, -32, 0, 32, 64]) { const c = pt(a * D, 9.85, 0);
    lathe(b, c[0], c[2], [[2.15, 18.3], [2.1, 18.55], [1.25, 19.2], [0, 19.95]], 0x7d6650, { sides: 12 }); lathe(b, c[0], c[2], [[2.15, 18.3], [0, 18.75]], 0x4a3a2c, { sides: 8 });
    lathe(d, c[0], c[2], [[.09, 16.7], [.09, 18.9]], 0x6a5540, { sides: 5 }); for (let k = 0; k < 12; k++) { const q = k / 12 * TAU, p = [c[0] + 2.12 * Math.cos(q), 18.5, c[2] + 2.12 * Math.sin(q)]; ribbon(d, [p, [c[0] + .7 * Math.cos(q), 19.56, c[2] + .7 * Math.sin(q)]], .16, 0x927a60, { across: [-Math.sin(q), 0, Math.cos(q)] }); } }
  // Name of the public hall above the middle window band.
  const sg = (s, y, o) => { const a = s / 12.4; return pt(a, R(y) + .07 + o, y); };
  signText(b, sg, '포항운하관', .1, 15.55, 1.05, { hex: 0xe4e2da, w: .13 });

  // White body under the drum with rust red fins, open to the left where the stairs go up.
  const A0 = -16 * D, A1 = 196 * D, bot = 4.4, rb = 10.3;
  sheet(b, A0, A1, rb - .5, 10.85, bot, G0 - .1, 26, i => shade(WHITE, 1 - (i % 2) * .02)); ring(b, rb - .5, 5, bot, bot, 20, 0x90938f, -1, A0, A1);
  for (const [a, s] of [[A0, -1], [A1, 1]]) F.quad(b, [pt(a, rb - .5, bot), pt(a, 5, bot), pt(a, 5, G0), pt(a, 10.85, G0 - .1)], WHITE, [Math.cos(a) * s, 0, -Math.sin(a) * s]);
  const fin = (a, y0, w, B) => { const o = F.p(0, 0, 0), r = y => mix(rb - .5, 10.85, (y - bot) / (G0 - .1 - bot)) + .16; ribbon(B, [pt(a, r(y0), y0), pt(a, r(G0 - .15), G0 - .15)], w, RUST, { across: F.p(Math.cos(a), 0, -Math.sin(a)).map((v, k) => v - o[k]) }); };
  for (let k = 0; k < 6; k++) fin((-14.5 + k * 3) * D, 5.2, .2, b);
  for (let k = 0; k < 62; k++) { const a = (27 + k * 2.55) * D, y = 5.35 + .9 * Math.abs(Math.sin((k + 6) / 14 * Math.PI)); fin(a, y, .26, b); }
  sheet(b, 26 * D, 185 * D, 10.52, 10.9, 6.4, G0 - .12, 22, 0x6f3b2c);
  // Screen box and the strip above it, both without pictures or words.
  const S = facing(...(q => [q[0], q[2]])(pt(9.5 * D, 10.9, 0)), ...(q => { const o = F.p(0, 0, 0); return [q[0] - o[0], q[2] - o[2]]; })(pt(9.5 * D, 1, 0)));
  S.box(b, -2.95, 2.95, 4.35, 8.2, -1.5, .45, 0x2c2f31, { bottom: true }); S.quad(b, [S.p(-2.55, 4.6, .47), S.p(2.75, 4.6, .47), S.p(2.75, 8, .47), S.p(-2.55, 8, .47)], 0x9db8c6, [0, 0, 1]);
  S.quad(d, [S.p(-1.55, 4.75, .49), S.p(1.75, 4.75, .49), S.p(1.75, 7.85, .49), S.p(-1.55, 7.85, .49)], 0xb9d0d8, [0, 0, 1]); S.box(b, -2.6, 2.6, 8.35, 8.85, -.3, .3, 0x5c5e5c);

  // Recessed core with windows, the entrance below and the landing around it.
  sheet(b, 90 * D, 344 * D, 6.6, 6.6, 5.9, G0, 18, i => i % 3 === 1 ? 0x4c6a76 : 0xb4b7b4); for (let i = 0; i < 18; i++) if (i % 3 === 1) { const a = (90 + (i + .5) * 254 / 18) * D; sheet(d, a - .012, a + .012, 6.66, 6.66, 5.9, G0, 1, 0xd5d6d2); sheet(d, a - .12, a + .12, 6.66, 6.66, 7.4, 7.48, 1, 0xd5d6d2); }
  sheet(b, 0, TAU, 5, 5, -2.5, 5.7, 20, i => i % 5 === 2 ? 0x55707a : shade(0xb1b2ad, 1 - (i % 2) * .03)); sheet(d, 0, TAU, 5.04, 5.04, 2.7, 2.78, 20, 0x8b8d89);
  ring(b, 10, 5, 5.9, 5.9, 20, 0x99968e, 1, 150 * D, 330 * D); ring(b, 10, 5, 5.6, 5.6, 14, 0x868985, -1, 150 * D, 330 * D); sheet(b, 150 * D, 330 * D, 10, 10, 5.6, 5.9, 20, CONC);
  sheet(b, 150 * D, 292 * D, 9.95, 9.95, 5.9, 7, 16, 0x3b8092); sheet(d, 150 * D, 292 * D, 9.98, 9.98, 6.96, 7.06, 16, 0xaab4b6);
  // Raked columns: on the open side they lean out towards the drum, on the right they stand under the body.
  const col = (a, r0, r1, y1, r = .43) => { const p = pt(a * D, r0, 0), q = pt(a * D, r1, 0); for (let k = 0; k < 8; k++) { const u = k * TAU / 8, w = u + TAU / 8, e = (c, t, y) => [c[0] + r * Math.cos(t), y, c[2] + r * Math.sin(t)]; b.pushQuad(0, e(p, u, -2.5), e(q, u, y1), e(q, w, y1), e(p, w, -2.5), shade(CONC, .94 + .1 * Math.cos(u - 1)), [Math.cos(u + TAU / 16), 0, Math.sin(u + TAU / 16)]); } };
  for (const a of [-35, -66, -97, -128, -159]) col(a, 8.9, 10.4, G0);
  for (const a of [-3, 26, 50, 74, 100, 128, 156, 184]) col(a, 8.6, 8.8, bot, .42);

  // Wide stairs up to the landing, with glass balustrades.
  const T = facing(...(q => [q[0], q[2]])(F.p(-.6, 0, 9.4)), ...(q => { const o = F.p(0, 0, 0); return [q[0] - o[0], q[2] - o[2]]; })(F.p(.66, 0, .75))), W = 2.7, run = 9.9, n = 18, yS = 5.9;
  for (let i = 0; i < n; i++) { const y = yS * (i + 1) / n, v = -run * i / n; T.quad(b, [T.p(-W, y - yS / n - (i ? 0 : .8), v), T.p(W, y - yS / n - (i ? 0 : .8), v), T.p(W, y, v), T.p(-W, y, v)], 0x8e8a81, [0, 0, 1]); T.quad(b, [T.p(-W, y, v), T.p(W, y, v), T.p(W, y, v - run / n), T.p(-W, y, v - run / n)], 0xa19d93, [0, 1, 0]); }
  for (const s of [W, -W]) {
    T.quad(b, [T.p(s, -.5, .1), T.p(s, .15, .1), T.p(s, yS, -run), T.p(s, yS - 1.1, -run)], 0xb5b4ad, [s, 0, 0]);
    for (const k of [.03, -.03]) T.quad(b, [T.p(s + k, .15, .1), T.p(s + k, 1.2, .1), T.p(s + k, yS + 1.05, -run), T.p(s + k, yS, -run)], 0x2f6470, [k, 0, 0]);
    ribbon(b, [T.p(s, 1.22, .1), T.p(s, yS + 1.08, -run)], .1, 0xb9c0c1, { across: [0, 1, 0] }); for (let i = 1; i < 8; i++) ribbon(d, [T.p(s * 1.02, .15 + (yS - .15) * i / 8, -run * i / 8), T.p(s * 1.02, 1.2 + (yS - .15) * i / 8, -run * i / 8)], .06, 0x9aa3a5, { across: [0, 0, 1] });
  }
  F.quad(b, [F.p(-9.7, 0, 1.2), F.p(-9.7, 5.6, 1.2), F.p(-5, 5.6, 1.2), F.p(-5, 0, 1.2)], 0x9c9e9a, [0, 0, 1]);

  // Foot bridge from the third floor over the road, then along the canal down to its bank.
  const P = [[3.2, -10.6, 10.9, 6.6], [-1, -22.4, 10.9, 5.6], [-5.2, -32.5, 10.9, 4.8], [-11, -42, 10.8, 4.4], [-18, -51.8, 10.6, 4.4], [-26.8, -61.6, 10.3, 4.4], [-36.6, -71.8, 9.8, 4.2], [-46.2, -82.4, 8.8, 4.2], [-51, -92.5, 7.7, 4.2], [-54, -100.5, 6.7, 4], [-54.4, -110.5, 5.2, 4], [-55.4, -122.5, 3.3, 4], [-59, -130.5, 1.7, 4], [-64.3, -137.5, -.2, 4]];
  const X = P.map(([x, z, y, w], i) => { const a = P[Math.max(0, i - 1)], c = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]), m = [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]; return (s, h, k = w / 2) => [x + m[0] * s * k, y + h, z + m[1] * s * k]; });
  const quad = (B, pts, hex, o) => { const e = [0, 1, 2].map(k => pts[1][k] - pts[0][k]), f = [0, 1, 2].map(k => pts[3][k] - pts[0][k]); let m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...m), g = m[0] * o[0] + m[1] * o[1] + m[2] * o[2] < 0 ? -1 : 1; B.pushQuad(0, ...pts, hex, m.map(v => v * g / l)); };
  for (let i = 0; i + 1 < X.length; i++) {
    const p = X[i], q = X[i + 1], out = s => [p(s, 0)[0] - p(0, 0)[0], 0, p(s, 0)[2] - p(0, 0)[2]];
    quad(b, [p(-1, 0), q(-1, 0), q(1, 0), p(1, 0)], i % 2 ? 0xa89f92 : 0xa39a8d, [0, 1, 0]); quad(b, [p(-1, -1.35, 1.3), q(-1, -1.35, 1.3), q(1, -1.35, 1.3), p(1, -1.35, 1.3)], 0x6f7476, [0, -1, 0]);
    for (const s of [1, -1]) {
      quad(b, [p(s, -.4), q(s, -.4), q(s, .12), p(s, .12)], 0xa8adad, out(s)); quad(b, [p(s, -1.35, 1.3), q(s, -1.35, 1.3), q(s, -.4), p(s, -.4)], STEEL, [out(s)[0], -.6, out(s)[2]]);
      for (const k of [1, -1]) quad(b, [p(s, .12, undefined).map((v, c) => v + (c === 1 ? 0 : out(s)[c] * .004 * k)), q(s, .12).map((v, c) => v + (c === 1 ? 0 : out(s)[c] * .004 * k)), q(s, 1.45).map((v, c) => v + (c === 1 ? 0 : out(s)[c] * .004 * k)), p(s, 1.45).map((v, c) => v + (c === 1 ? 0 : out(s)[c] * .004 * k))], i % 2 ? TEALR : shade(TEALR, .94), out(s).map(v => v * k));
      ribbon(b, [p(s, 1.48), q(s, 1.48)], .08, 0xc2c9ca);
      const l = Math.hypot(...[0, 1, 2].map(k => q(0, 0)[k] - p(0, 0)[k])), m = Math.round(l / 2), dir = [0, 1, 2].map(k => k === 1 ? 0 : (q(0, 0)[k] - p(0, 0)[k]) / l);
      for (let k = 0; k < m; k++) { const g = h => p(s, h).map((v, c) => mix(v, q(s, h)[c], k / m) + out(s)[c] * .02); ribbon(d, [g(-.4), g(1.45)], .07, 0xb7bfc0, { across: dir }); }
    }
  }
  const pier = (i, t, y0) => { const c = [0, 1, 2].map(k => mix(X[i](0, 0)[k], X[i + 1](0, 0)[k], t)), a = X[i](0, 0), e = X[i + 1](0, 0), g = facing(c[0], c[2], e[0] - a[0], e[2] - a[2]), y = c[1] - 1.35; g.box(b, -1.1, 1.1, y0, y - 1.1, -.65, .65, CONC); g.quad(b, [g.p(-1.1, y - 1.5, .7), g.p(1.1, y - 1.5, .7), g.p(2, y - .5, .7), g.p(-2, y - .5, .7)], CONC, [0, 0, 1]); g.quad(b, [g.p(-1.1, y - 1.5, -.7), g.p(1.1, y - 1.5, -.7), g.p(2, y - .5, -.7), g.p(-2, y - .5, -.7)], CONC, [0, 0, -1]); g.box(b, -2, 2, y - .5, y, -.75, .75, shade(CONC, 1.05), { bottom: true }); };
  pier(3, .1, -1); pier(6, .5, -3); pier(9, .6, -4); pier(1, .1, -1);

  // White sail canopies on masts beside the quay.
  const C = [[6.6, 12.4], [6, 16.5], [6.1, 20.6], [6.9, 24.7], [8.3, 28.6], [10.6, 32.2]];
  for (let i = 0; i + 1 < C.length; i++) {
    const [x0, z0] = C[i], [x1, z1] = C[i + 1], l = Math.hypot(x1 - x0, z1 - z0), n = [-(z1 - z0) / l * -1, (x1 - x0) / l * -1], w = 5, e = (x, z, k, y) => [x + n[0] * k, y, z + n[1] * k], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    quad(b, [e(x0, z0, 0, 3.4), e(mx, mz, 0, 4.1), e(mx, mz, w, 4.5), e(x0, z0, w, 3.8)], 0xd6d5cf, [0, 1, 0]); quad(b, [e(mx, mz, 0, 4.1), e(x1, z1, 0, 3.4), e(x1, z1, w, 3.8), e(mx, mz, w, 4.5)], 0xcbcac4, [0, 1, 0]);
    for (const k of [.2, w - .2]) ribbon(b, [e(x0, z0, k, -1), e(x0, z0, k, 5.2)], .12, 0xc4c6c4, { across: [.7, 0, .7] });
  }
  L.solid = [[[0, 45, 90, 135, 180, 225, 270, 315].map(a => pt(a * D, 5, 0)), 5.7]];
  for (const [a, r] of [[-35, 8.9], [-66, 8.9], [-97, 8.9], [-128, 8.9], [-159, 8.9], [-3, 8.6], [26, 8.6], [50, 8.6], [74, 8.6], [100, 8.6], [128, 8.6], [156, 8.6], [184, 8.6]]) { const p = pt(a * D, r, 0); L.solid.push([[[-.4, -.4], [.4, -.4], [.4, .4], [-.4, .4]].map(([x, z]) => [p[0] + x, 0, p[2] + z]), 4.4]); }
  return L;
}
