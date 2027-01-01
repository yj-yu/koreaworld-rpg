// Precision industry promotion tower, Sinchon plaza, Changwon. Published: 25 m,
// concrete with steel parts, 1979, shaped as a missile. The number of fins, the
// stepped base, relief panels and colours are estimated.
import { createLeveled, lathe, ribbon, tube, addPolyFrustum } from '../leveled-kit.mjs';
import { flood, island, prism, turned } from './parts.mjs';

const TAU = Math.PI * 2, CON = 0xd2cfc6, CON2 = 0xb7b3a9, STEEL = 0x98a0a4, STONE = 0xaeaaa0;

export function changwon() {
  const L = createLeveled({ flat: true, emissive: [1, .87, .66], matte: { rough: .78, metal: .03 } }), { b, d } = L;
  island(b, 13, { paved: 8.6, down: -6, sides: 36 });
  for (const [r, y0, y1, h] of [[7, .2, .55, STONE], [6.3, .55, .9, CON2], [5.6, .9, 1.25, STONE]]) addPolyFrustum(b, { y0, y1, r0: r, r1: r, sides: 32, hex: h });
  addPolyFrustum(b, { y0: 1.25, y1: 3.3, r0: 4.2, r1: 3.7, sides: 8, hex: CON2 });
  addPolyFrustum(b, { y0: 3.3, y1: 3.65, r0: 4, r1: 4, sides: 8, hex: CON, capBot: true });
  // Relief panels on the eight sides: gear, work and tool shapes in plain blocks.
  for (let i = 0; i < 8; i++) {
    const a = (i + 1) * TAU / 8, r = 3.72, c = Math.cos(a), s = Math.sin(a);
    turned(b, c * r, s * r, a, .16, 2.25, 1.65, 2.95, 0x7d7a72);
    if (i % 2) { // gear wheel
      const n = 10, R = .48, at = (q, o) => [c * (r + .1) - s * Math.cos(q) * o, 2.3 + Math.sin(q) * o, s * (r + .1) + c * Math.cos(q) * o];
      for (let k = 0; k < n; k++) { const q = k * TAU / n, e = q + TAU / n; d.pushQuad(0, at(q, R * .45), at(q, R), at(e, R), at(e, R * .45), CON, [c, 0, s]); d.pushQuad(0, at(q + .12, R), at(q + .16, R * 1.22), at(e - .2, R * 1.22), at(e - .16, R), CON, [c, 0, s]); }
    } else for (const k of [-1, 0, 1]) turned(d, c * (r + .08) - s * k * .62, s * (r + .08) + c * k * .62, a, .1, .36, 1.8, 2.45 + (k ? 0 : .3), CON);
  }
  // Body with an ogive nose.
  const nose = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [1.28 * Math.sqrt(Math.max(0, 1 - t ** 1.9)) + .02, 18.4 + 5.4 * t]; });
  lathe(b, 0, 0, [[1.75, 3.65], [1.6, 4.6], [1.42, 7.5], [1.3, 12]], CON, { sides: 20 });
  lathe(b, 0, 0, [[1.3, 12], [1.3, 18.4]], CON, { sides: 20 });
  lathe(b, 0, 0, nose, STEEL, { sides: 20 });
  tube(b, [[0, 23.6, 0], [0, 25, 0]], .05, 0x8a9296, { sides: 5 });
  for (const [y, r] of [[8, 1.47], [12, 1.38], [18.2, 1.38]]) lathe(b, 0, 0, [[r - .1, y], [r, y + .04], [r, y + .3], [r - .1, y + .34]], STEEL, { sides: 20 });
  // Four tall fins, swept back, on the diagonals of the plaza.
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + k * TAU / 4, c = Math.cos(a), s = Math.sin(a);
    const P = [[1.3, 3.65], [3.55, 3.65], [3.3, 6.2], [2.45, 11], [1.75, 15.2], [1.32, 16.8]];
    const w = y => .34 - .2 * (y - 3.65) / 13.2, at = ([r, y], z) => [c * r - s * z, y, s * r + c * z];
    for (const z of [-1, 1]) for (let i = 1; i + 1 < P.length; i++) b.pushQuad(0, at([1.2, P[i][1]], z * w(P[i][1])), at(P[i], z * w(P[i][1])), at(P[i + 1], z * w(P[i + 1][1])), at([1.2, P[i + 1][1]], z * w(P[i + 1][1])), CON2, [-s * z, 0, c * z]);
    for (let i = 1; i + 1 < P.length; i++) b.pushQuad(0, at(P[i], -w(P[i][1])), at(P[i + 1], -w(P[i + 1][1])), at(P[i + 1], w(P[i + 1][1])), at(P[i], w(P[i][1])), CON, [c, .2, s]);
    // Board marks of the concrete on both sides.
    for (const z of [-1, 1]) for (const y of [5.2, 6.8, 8.4, 10, 11.6, 13.2]) { const r = y < 6.2 ? 3.35 : 3.3 - (y - 6.2) * .177; ribbon(d, [at([1.5, y], z * (w(y) + .012)), at([r - .1, y], z * (w(y) + .012))], .035, 0x9a968b); }
    // Small upper fins near the nose.
    const q = [[1.28, 16.9], [2.05, 17.1], [1.75, 18.5], [1.28, 19]];
    for (const z of [-.05, .05]) b.pushQuad(0, ...q.map(p => at([p[0], p[1] + .6], z)), STEEL, [-s * z, 0, c * z]);
  }
  for (const y of [5.6, 9.6, 10.8, 13.5, 15, 16.5]) lathe(d, 0, 0, [[y < 7.5 ? 1.57 : y < 12 ? 1.4 : 1.312, y], [y < 7.5 ? 1.56 : y < 12 ? 1.385 : 1.312, y + .035]], 0x9a968b, { sides: 20 });
  // Name stone on the south side and floodlights.
  turned(b, 0, 9.6, 0, 3.4, .7, .1, .5, STONE); turned(b, 0, 9.55, 0, 2.9, .3, .5, 1.5, 0x5b5853);
  turned(d, 0, 9.72, 0, 2.5, .03, .7, 1.3, 0x77736c);
  for (let k = 0; k < 8; k++) { const a = (k + .5) * TAU / 8; flood(b, Math.cos(a) * 7.9, Math.sin(a) * 7.9, .26); }
  for (let i = 0; i < 32; i++) { const a = i * TAU / 32, p = r => [Math.cos(a) * r, .272, Math.sin(a) * r]; ribbon(d, [p(7.02), p(8.55)], .04, 0x8b877d, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
  // Clipped low hedge in four arcs.
  for (let k = 0; k < 4; k++) lathe(b, 0, 0, [[11.8, .15], [11.75, .62], [11, .62], [10.95, .15]], 0x5f6b45, { sides: 9, from: k * TAU / 4 + .22, to: (k + 1) * TAU / 4 - .22 });
  for (let k = 0; k < 8; k++) { const a = Math.floor(k / 2) * TAU / 4 + (k % 2 ? TAU / 4 - .22 : .22), p = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r]; b.pushQuad(0, p(11.8, .15), p(11.75, .62), p(11, .62), p(10.95, .15), 0x5f6b45); }
  return { L };
}
