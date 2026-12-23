// Andong station (opened December 2020 beside the bus terminal): glazed hall under a
// broad curved tile-pattern roof, two lower wings and a flat rear concourse. Front faces east.
import { createLeveled, addBox, addPolyFrustum, addStrut, GLASS, GLOW, edge } from '../leveled-kit.mjs';
import { C, place, giwaRoof, outEdges, masonry, steps, tone } from './hanok.mjs';
import { facade } from './facade.mjs';

export const SPEC = { ry: 1.6205 };
/** Place name in plain strokes. Unit cells, y up. */
const NAME = [
  { ring: [[.32, .72, .2]], bar: [[.68, .8, .38, 1], [.8, .95, .64, .75], [.16, .28, .02, .34], [.16, .84, .02, .13]] },
  { ring: [[.5, .17, .17]], bar: [[.2, .8, .86, .96], [.2, .31, .6, .96], [.2, .8, .6, .7], [.45, .56, .46, .62], [.08, .92, .38, .48]] },
  { ring: [[.32, .72, .2]], bar: [[.7, .82, .4, 1], [.52, .72, .78, .87], [.52, .72, .58, .67], [.2, .82, .24, .34], [.7, .82, 0, .34]] },
];
export function station() {
  const L = createLeveled({ matte: { rough: .72, metal: 0 }, glass: { rough: .14, metal: .45 }, emissive: [1, .87, .66], seed: 9 });
  const ST = 0xbdb6a8, BASE = 0x8f8b84, WD = 0x87684c, ME = 0x57585a;
  place(L, SPEC, L => {
    const { b, d } = L;
    outEdges(-38.2, 38.2, -20.5, 20.5).forEach((e, i) => masonry(b, e, { y0: -3, y1: .14, course: 1.6, len: 6, hex: BASE, seed: 3 + i }));
    b.pushQuad(0, [-38.2, .15, -20.5], [-38.2, .15, 20.5], [38.2, .15, 20.5], [38.2, .15, -20.5], 0xaaa59b);
    for (let i = 0; i < 12; i++) d.pushQuad(0, [-36 + i * 6.5, .158, 13], [-36 + i * 6.5, .158, 20.4], [-35.8 + i * 6.5, .158, 20.4], [-35.8 + i * 6.5, .158, 13], 0x8f8a81);
    // Hall: glass sheet, timber fins grouped like a lattice door, slim floor band.
    const X = 19, Z0 = -8, Z1 = 14, top = 12.2;
    outEdges(-X, X, Z0, Z1).forEach((e, i) => {
      if (i === 2) { facade(L, e, { y0: 7, y1: top, floors: 1, bay: 4.2, wall: ST, seed: 4 }); return; }
      const y = i ? 7.6 : .15; e.quad(b, 0, e.len, y, top, -.3, 0x4c616c, GLASS);
      const n = Math.round(e.len / (i ? 3.7 : 3.8)); for (let k = 0; k <= n; k++) { const s = e.len * k / n; e.bar(b, Math.max(0, s - .16), Math.min(e.len, s + .16), y, top, -.3, .22, k % n ? ME : ST);
        if (k < n) for (const t of [.25, .5, .75]) { const m = e.len * (k + t) / n; e.bar(d, m - .05, m + .05, y, top, -.3, -.12, WD); } }
      if (!i) { e.bar(b, 0, e.len, 5.2, 5.75, -.3, .16, ST); for (const v of [3.2, 7.6, 9.9]) e.bar(b, 0, e.len, v, v + .13, -.3, -.08, WD);
        // Lattice belt under the eave.
        e.quad(b, 0, e.len, top - 1.3, top, .02, 0x9a7c5c); for (let k = 0; k <= 38; k++) e.bar(d, k - .05 + (k ? 0 : .05), Math.min(e.len, k + .05), top - 1.2, top - .1, .02, .1, 0x6b5039); for (const v of [.4, .8]) e.quad(d, 0, e.len, top - v - .04, top - v + .04, .11, 0x6b5039);
        // Lit entrance vestibules.
        for (const k of [0, 2, 5, 7, 9]) e.quad(b, e.len * k / n + .2, e.len * (k + 1) / n - .2, 3.35, 5.15, -.27, 0xe5cb9b, GLOW);
        for (const s of [11.4, 22.8]) { e.quad(b, s - .1, s + 3.9, .2, 3.1, -.26, 0xefd9ae, GLOW); } }
      e.bar(b, 0, e.len, top, top + .7, -.3, .3, WD);
    });
    for (const s of [-1, 1]) { const x = s * 5.7; addBox(b, x - 2.6, x + 2.6, 3.15, 3.5, Z1, Z1 + 2.6, ME, 0, { bottom: true }); for (const q of [-1, 1]) { b.pushQuad(GLASS, [x + q * 2.4, .16, Z1], [x + q * 2.4, .16, Z1 + 2.2], [x + q * 2.4, 3.15, Z1 + 2.2], [x + q * 2.4, 3.15, Z1], 0x647a84); } addBox(d, x - .05, x + .05, .16, 3.15, Z1 + 2.14, Z1 + 2.2, ME); for (const q of [-1.2, 1.2]) addBox(d, x + q - .03, x + q + .03, 1, 1.3, Z1 + 2.2, Z1 + 2.27, 0xb8bbbb); }
    // Tall round columns with branching arms under the front eave.
    for (let i = 0; i < 6; i++) { const x = -17 + i * 6.8, z = 18.2; addPolyFrustum(b, { cx: x, cz: z, y0: .1, y1: .7, r0: .8, r1: .62, sides: 10, hex: C.granite }); addPolyFrustum(b, { cx: x, cz: z, y0: .7, y1: 11, r0: .44, r1: .38, sides: 10, hex: ST, capTop: false });
      for (const [a, c] of [[-1.6, 0], [1.6, 0], [0, -1.5], [0, 1.1]]) addStrut(b, [x, 10.1, z], [x + a, 12.1, z + c], .14, WD); addBox(b, x - .2, x + .2, 12, 12.5, Z1 - .2, 19.6, WD, 0, { bottom: true }); }
    addBox(b, -19.4, 19.4, 12.05, 12.55, 17.95, 18.45, WD, 0, { bottom: true });
    place(L, { z: 3.6 }, L => giwaRoof(L, { X: 23.4, Z: 17, y: 12.9, h: 6.6, g: .5, lift: 1.1, ridgeLift: .5, wx: 19, wz: 10.6, nu: 8, gap: 1.25, ribW: .2, vo: .8, flat: true, rafters: 1.5, rafterR: .13, soffit: 0xa1835f, rafter: 0x74583f, gable: 0xa89a83, ridgeH: .7, ridgeW: .6, ornament: .8, tile: 0x4b5054 }));
    // Wings.
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? -36.5 : X, x1 = s < 0 ? -X : 36.5;
      outEdges(x0, x1, -8, 11).forEach((e, i) => { if ((s < 0 && i === 1) || (s > 0 && i === 3) || i === 2) return; e.quad(b, 0, e.len, .1, .9, .08, BASE); facade(L, e, { y0: .7, y1: 7.6, floors: 2, bay: 3.5, wall: ST, pier: .9, band: 1.3, seed: 12 + s + i, lit: .3 }); e.bar(b, 0, e.len, 7.6, 8.3, -.2, .25, WD); });
      place(L, { x: (x0 + x1) / 2 + s * .6, z: 1.5 }, L => giwaRoof(L, { X: 11.2, Z: 12.2, y: 8.3, h: 3.3, g: .42, lift: .7, ridgeLift: .3, wx: 8.4, wz: 9.5, nu: 6, gap: 1.25, ribW: .2, vo: .6, flat: true, rafters: 1.7, rafterR: .12, soffit: 0xa1835f, rafter: 0x74583f, gable: 0xa89a83, ridgeH: .5, ridgeW: .5, ornament: .5, tile: 0x4b5054 }));
    }
    // Rear concourse toward the platforms, flat roof with plant screens.
    outEdges(-36.5, 36.5, -20, -8).forEach((e, i) => { if (i === 0) return; facade(L, e, { y0: .15, y1: 6.9, floors: 1, bay: 5.2, wall: ST, pier: .8, band: 1.5, seed: 30 + i, lit: .3 }); });
    b.pushQuad(0, [-36.5, 6.9, -20], [-36.5, 6.9, -8], [36.5, 6.9, -8], [36.5, 6.9, -20], 0x8c8f8f, [0, 1, 0]); addBox(b, -36.7, 36.7, 6.7, 7.5, -20.2, -19.8, ST, 0, { bottom: true }); for (const s of [-1, 1]) addBox(b, s * 36.5 - .2, s * 36.5 + .2, 6.7, 7.5, -20, -8, ST);
    for (const [x, w] of [[-26, 5], [-6, 3], [12, 6], [28, 3]]) { addBox(b, x - w / 2, x + w / 2, 6.9, 8.5, -16.5, -13, 0x9a9d9c); for (let k = 0; k < 4; k++) d.pushQuad(0, [x - w / 2 + .1, 7.15 + k * .32, -16.52], [x + w / 2 - .1, 7.15 + k * .32, -16.52], [x + w / 2 - .1, 7.25 + k * .32, -16.52], [x - w / 2 + .1, 7.25 + k * .32, -16.52], 0x6c6f70, [0, 0, -1]); }
    // Name in lit strokes on the band over the doors.
    const u = 1.9, yN = 5.95, zN = Z1 + .5; addBox(b, -3.6, 3.6, 5.7, 8.05, Z1 - .1, Z1 + .32, 0x3a3f43, 0, { bottom: true });
    NAME.forEach((c, i) => { const x0 = -3.25 + i * 2.2; for (const [a, e, v, w] of c.bar) b.pushQuad(GLOW, [x0 + a * u, yN + v * u, zN - .12], [x0 + e * u, yN + v * u, zN - .12], [x0 + e * u, yN + w * u, zN - .12], [x0 + a * u, yN + w * u, zN - .12], 0xefe6d2, [0, 0, 1]);
      for (const [a, v, r] of c.ring) for (let k = 0; k < 12; k++) { const p = (j, q) => [x0 + (a + Math.cos(j * Math.PI / 6) * q) * u, yN + (v + Math.sin(j * Math.PI / 6) * q) * u, zN - .11]; b.pushQuad(GLOW, p(k, r - .09), p(k, r + .01), p(k + 1, r + .01), p(k + 1, r - .09), 0xefe6d2, [0, 0, 1]); } });
    // Bollards and benches on the forecourt edge.
    for (let i = 0; i < 9; i++) { const x = -32 + i * 8; if (Math.abs(x) < 3) continue; addPolyFrustum(d, { cx: x, cz: 20, y0: .15, y1: .95, r0: .11, r1: .1, sides: 6, hex: 0x6a6d6f }); }
    for (const s of [-1, 1]) for (const k of [23, 30]) { addBox(b, s * k - 1.1, s * k + 1.1, .5, .62, 16.6, 17.2, WD, 0, { bottom: true }); for (const q of [-.8, .8]) addBox(b, s * k + q - .1, s * k + q + .1, .15, .5, 16.7, 17.1, BASE); }
    steps(b, -20, 20, 20.5, 21.5, -.5, .15, 3, 0xaaa59b);
  });
  return { L };
}
