// Andong station (opened December 2020 beside the bus terminal): a hall under a railway viaduct with two
// island platforms on top (Maeil Shinmun, 2020-11-06). An aerial view gives the platform roofs: two long
// pale bands that join into one wide roof over the middle. The rails belong to the map, so platforms and
// roofs follow its viaduct, 7 m above the ground under it. Estimated: every height, the hall's walls and
// size, the east front with its canopy, stairs and fittings; the roofs stop 50 m short in the south.
// Local frame: x across the tracks (east), z along them (south); y = 0 at 90.9 m.
import { createLeveled, addBox, addPolyFrustum, GLASS, GLOW, edge } from '../leveled-kit.mjs';
import { place, outEdges } from './hanok.mjs';
import { facade } from './facade.mjs';

export const SPEC = { x: 1.8, ry: .0455 };
// Ground under the west and east platforms every 10 m from z = -70, relative to y = 0.
const GW = [-1.3, -1.3, -1.2, -.9, -.6, -.3, 0, .1, .1, 0, -.5, -1.5, -2.7, -4.1, -5.1, -5.7, -5.9, -5.8], GE = [-1.9, -1.9, -1.7, -1.6, -1.5, -1.2, -.6, -.2, -.1, -.6, -1.2, -2.2, -3.5, -4.8, -5.6, -5.8, -5.4, -4.7];
const read = (g, z) => { const u = Math.max(0, Math.min(16.999, (z + 70) / 10)), i = Math.floor(u); return g[i] + (g[i + 1] - g[i]) * (u - i); };
export const rail = (z, side) => 7 + (side < 0 ? read(GW, z) : side > 0 ? read(GE, z) : (read(GW, z) + read(GE, z)) / 2);
export const HALL = { x0: -17.5, x1: 19.5, z0: -36, z1: 36, top: 4.7 }, ROOF = { z0: -66, m0: -4, m1: 47, z1: 100 };
/** Place name in plain strokes. Unit cells, y up. */
const NAME = [
  { ring: [[.32, .72, .2]], bar: [[.68, .8, .38, 1], [.8, .95, .64, .75], [.16, .28, .02, .34], [.16, .84, .02, .13]] },
  { ring: [[.5, .17, .17]], bar: [[.2, .8, .86, .96], [.2, .31, .6, .96], [.2, .8, .6, .7], [.45, .56, .46, .62], [.08, .92, .38, .48]] },
  { ring: [[.32, .72, .2]], bar: [[.7, .82, .4, 1], [.52, .72, .78, .87], [.52, .72, .58, .67], [.2, .82, .24, .34], [.7, .82, 0, .34]] },
];
export function station() {
  const L = createLeveled({ matte: { rough: .72, metal: 0 }, glass: { rough: .14, metal: .45 }, emissive: [1, .87, .66], seed: 9 });
  const ST = 0xc4beb1, BASE = 0x8f8b84, WD = 0x87684c, ME = 0x6c7173, PALE = 0xc3ccc8, SEAM = 0x8f9c99;
  place(L, SPEC, L => {
    const { b, d } = L, { x0, x1, z0, z1, top } = HALL;
    const flat = (k, a, c, u, v, y, hex) => k.pushQuad(0, [a, y, u], [a, y, v], [c, y, v], [c, y, u], hex, [0, 1, 0]);
    // Hall under the viaduct: stone piers and glass, the east side is the front.
    outEdges(x0, x1, z0, z1).forEach((e, i) => {
      e.quad(b, 0, e.len, -4, .15, .06, BASE); const front = i === 1;
      facade(L, e, { y0: .15, y1: top, floors: 1, bay: front ? 6 : i === 3 ? 9 : 7.4, wall: ST, pier: front ? .7 : 1.6, band: .9, seed: 5 + i, lit: front ? .4 : .15 }); e.bar(b, 0, e.len, top, top + .35, -.3, .25, ME);
    });
    flat(b, x0, x1, z0, z1, top + .3, 0x8c8f8f); flat(b, x1, x1 + 8, -30, 30, .08, 0xaaa59b); for (let i = 0; i < 12; i++) flat(d, x1, x1 + 8, -29.8 + i * 5.4, -29.6 + i * 5.4, .095, 0x8f8a81);
    for (const e of outEdges(x1 - .1, x1 + 8, -30, 30)) if (e.p(e.len / 2, 0, 1)[0] !== x1 - 1.1) e.quad(b, 0, e.len, -5, .08, 0, BASE);
    // East front: a tall glass bay with timber fins rises beside the tracks, a broad canopy runs before it.
    const G = [x1 + 1.4, -13, 13], yt = 13.6; outEdges(x1 - 1.6, G[0], G[1], G[2]).forEach((e, i) => {
      if (i === 3) { e.quad(b, 0, e.len, top, yt, 0, ST); return; }
      e.quad(b, 0, e.len, .15, yt, -.2, 0x4c616c, GLASS); const n = i === 1 ? 10 : 1; for (let k = 0; k <= n; k++) { const s = e.len * k / n; e.bar(b, Math.max(0, s - .14), Math.min(e.len, s + .14), .1, yt, -.2, .2, k % n ? ME : ST); if (k < n) for (const t of [.25, .5, .75]) { const m = e.len * (k + t) / n; e.bar(d, m - .05, m + .05, 5.2, yt, -.2, .05, WD); } }
      for (const v of [4.6, 7.6, 10.6]) e.bar(b, 0, e.len, v, v + .3, -.2, .1, v < 5 ? ST : WD); e.bar(b, 0, e.len, yt, yt + .6, -.3, .3, WD);
      if (i === 1) { for (const k of [1, 3, 6, 8]) e.quad(b, e.len * k / n + .2, e.len * (k + 1) / n - .2, 4.95, 7.4, -.17, 0xe5cb9b, GLOW); for (const k of [2, 4, 5, 7]) e.quad(b, e.len * k / n + .2, e.len * (k + 1) / n - .2, .2, 3.2, -.17, 0xefd9ae, GLOW); }
    });
    flat(b, x1 - 1.6, G[0], G[1], G[2], yt + .5, 0x7d8383);
    addBox(b, x1, x1 + 5.4, 4, 4.45, -33, 33, WD, 0, { bottom: true }); addBox(b, x1 - .1, x1 + 5.7, 4.45, 4.62, -33.3, 33.3, 0x5b6062); for (let i = 0; i < 9; i++) { const z = -31 + i * 7.75; addPolyFrustum(b, { cx: x1 + 4.6, cz: z, y0: -3, y1: 4, r0: .28, r1: .24, sides: 8, hex: ST, capTop: false }); addBox(d, x1, x1 + 5, 3.75, 4, z - .1, z + .1, WD, 0, { bottom: true }); }
    // Name in lit strokes on the tall bay.
    place(L, { x: G[0] + .3, ry: Math.PI / 2 }, L => { const { b } = L, u = 2.2, yN = 8, zN = .22; addBox(b, -3.9, 3.9, 7.75, 10.45, -.35, .1, 0x3a3f43, 0, { bottom: true });
      NAME.forEach((c, i) => { const x0 = -3.6 + i * 2.5; for (const [a, e, v, w] of c.bar) b.pushQuad(GLOW, [x0 + a * u, yN + v * u, zN - .1], [x0 + e * u, yN + v * u, zN - .1], [x0 + e * u, yN + w * u, zN - .1], [x0 + a * u, yN + w * u, zN - .1], 0xefe6d2, [0, 0, 1]);
        for (const [a, v, r] of c.ring) for (let k = 0; k < 12; k++) { const p = (j, q) => [x0 + (a + Math.cos(j * Math.PI / 6) * q) * u, yN + (v + Math.sin(j * Math.PI / 6) * q) * u, zN - .09]; b.pushQuad(GLOW, p(k, r - .09), p(k, r + .01), p(k + 1, r + .01), p(k + 1, r - .09), 0xefe6d2, [0, 0, 1]); } }); });
    // Platforms: two islands, 8 m wide, edges marked, following the rails.
    const cut = [ROOF.z0, -50, -36, -20, ROOF.m0, 10, 28, ROOF.m1, 60, 73, 86, ROOF.z1];
    for (const s of [-1, 1]) for (let i = 0; i + 1 < cut.length; i++) {
      const [u, v] = [cut[i], cut[i + 1]], [p, q] = [rail(u, s) + .9, rail(v, s) + .9], a = s * 4.3, c = s * 12.1, [l, r] = a < c ? [a, c] : [c, a], S = (k, m, n, o, hex) => k.pushQuad(0, [m, p + o, u], [m, q + o, v], [n, q + o, v], [n, p + o, u], hex, [0, 1, 0]);
      S(b, l, r, 0, 0xb3b1a9); S(b, l + .75, l + 1.15, .015, 0xc9a43a); S(b, r - 1.15, r - .75, .015, 0xc9a43a);
      for (const [x, n] of [[l, -1], [r, 1]]) b.pushQuad(0, [x, p - 2.2, u], [x, q - 2.2, v], [x, q, v], [x, p, u], 0x99978f, [n, 0, 0]); b.pushQuad(0, [l, p - 2.2, u], [r, p - 2.2, u], [r, q - 2.2, v], [l, q - 2.2, v], 0x7f7d76, [0, -1, 0]);
    }
    for (const s of [-1, 1]) for (const z of [cut[0], cut.at(-1)]) { const y = rail(z, s) + .9; b.pushQuad(0, [s * 8.2 - 3.9, y - 2.2, z], [s * 8.2 + 3.9, y - 2.2, z], [s * 8.2 + 3.9, y, z], [s * 8.2 - 3.9, y, z], 0x99978f, [0, 0, z]); }
    // Roofs: a band over each platform, one wide roof over the middle, standing seams, columns in pairs.
    const H = 6.9, band = (a, c, z0, z1) => { const zs = [z0, ...cut.filter(z => z > z0 && z < z1), z1]; for (let i = 0; i + 1 < zs.length; i++) { const [u, v] = [zs[i], zs[i + 1]], [p, q] = [rail(u, 0) + H, rail(v, 0) + H];
      b.pushQuad(0, [a, p, u], [a, q, v], [c, q, v], [c, p, u], PALE, [0, 1, 0]); b.pushQuad(0, [a, p - .45, u], [c, p - .45, u], [c, q - .45, v], [a, q - .45, v], 0xd6d5cd, [0, -1, 0]);
      for (const [x, n] of [[a, -1], [c, 1]]) b.pushQuad(0, [x, p - .5, u], [x, q - .5, v], [x, q + .1, v], [x, p + .1, u], ME, [n, 0, 0]);
      for (let x = a + 1.55; x < c - .4; x += 1.55) d.pushQuad(0, [x - .04, p + .03, u], [x - .04, q + .03, v], [x + .04, q + .03, v], [x + .04, p + .03, u], SEAM, [0, 1, 0]);
      for (const z of [z0, z1]) if (z === u || z === v) { const y = rail(z, 0) + H; b.pushQuad(0, [a, y - .5, z], [c, y - .5, z], [c, y + .1, z], [a, y + .1, z], ME, [0, 0, z === z0 ? -1 : 1]); } } };
    for (const s of [-1, 1]) for (const [u, v] of [[ROOF.z0, ROOF.m0], [ROOF.m1, ROOF.z1]]) band(s < 0 ? -12.7 : 3.7, s < 0 ? -3.7 : 12.7, u, v);
    band(-13.4, 13.4, ROOF.m0, ROOF.m1);
    for (const s of [-1, 1]) for (let z = ROOF.z0 + 3, i = 0; z < ROOF.z1; z += 11.4, i++) { const y = rail(z, s) + .9, t = rail(z, 0) + H - .4; for (const o of [-1.9, 1.9]) addBox(b, s * 8.2 + o - .16, s * 8.2 + o + .16, y, t, z - .16, z + .16, ME); addBox(b, s * 8.2 - 4.2, s * 8.2 + 4.2, t - .35, t, z - .13, z + .13, ME, 0, { bottom: true });
      if (z + 9 > ROOF.z1) continue;
      addBox(b, s * 8.2 - .15, s * 8.2 + .15, t - .62, t - .5, z + 2, z + 9, 0xf1ead2, GLOW); if (i % 3 === 1) { addBox(b, s * 8.2 - .3, s * 8.2 + .3, y + .42, y + .5, z + 3, z + 5.4, WD, 0, { bottom: true }); addBox(d, s * 8.2 - .2, s * 8.2 + .2, y, y + .42, z + 3.3, z + 3.5, ME); addBox(d, s * 8.2 - .2, s * 8.2 + .2, y, y + .42, z + 4.9, z + 5.1, ME); } }
    // Glazed stair heads on the platforms over the hall.
    for (const s of [-1, 1]) for (const z of [-26, 16]) { const y = rail(z + 5, s) + .9, x = s * 8.2; for (const e of outEdges(x - 1.4, x + 1.4, z, z + 9)) { e.quad(b, 0, e.len, y - .4, y + 2.7, 0, 0x647a84, GLASS); e.bar(b, 0, e.len, y + 2.7, y + 2.95, -.1, .08, ME); e.bar(d, 0, e.len, y - .3, y + .25, 0, .05, ME); } flat(b, x - 1.4, x + 1.4, z, z + 9, y + 2.9, 0xb9bdbb); }
    for (let i = 0; i < 9; i++) { const z = -28 + i * 7; addPolyFrustum(d, { cx: x1 + 7.6, cz: z, y0: 0, y1: .95, r0: .11, r1: .1, sides: 6, hex: 0x6a6d6f }); }
  });
  return { L };
}
