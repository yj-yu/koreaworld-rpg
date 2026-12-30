// Furniture of school courts and forecourts: parasol tables, benches with backs, gravel squares, stepped podiums and round columns.
import { addBox, addPolyFrustum, addStrut, jitter, shade } from '../../../lib/honam-kit.mjs';

/** Podium whose steps go round its front and both sides. y1: height of the top, rise: fall from one of the n levels to the next. */
export function podium(b, x0, x1, zWall, z1, y1, hex, { n = 4, rise = y1 / n, tread = .4, deep = 3 } = {}) {
  for (let i = 0; i < n; i++) addBox(b, x0 - i * tread, x1 + i * tread, -deep, y1 - i * rise, zWall, z1 + i * tread, jitter(b, hex, .06));
}
/** Stout painted column: flared foot, slightly tapering shaft, broad cap. */
export function stoutColumn(b, x, z, y0, y1, r, hex, { sides = 10, cap = .32 } = {}) {
  addPolyFrustum(b, { cx: x, cz: z, y0, y1: y0 + .1, r0: r * 1.18, r1: r * 1.12, sides, hex });
  addPolyFrustum(b, { cx: x, cz: z, y0: y0 + .1, y1: y1 - cap, r0: r, r1: r * .88, sides, hex, capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y1 - cap, y1: y1 - cap * .55, r0: r * .9, r1: r * 1.14, sides, hex: shade(hex, .94), capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y1 - cap * .55, y1, r0: r * 1.14, r1: r * 1.14, sides, hex });
}
/** Garden bench with a slatted back, facing dir (+1 along +z, -1 along -z). */
export function backBench(b, x, z, y, { w = 1.7, dir = 1, wood = 0x8f5a38, iron = 0x2c2f31 } = {}) {
  addBox(b, x - w / 2, x + w / 2, y + .4, y + .46, z - .24, z + .24, wood, 0, { bottom: true });
  for (const h of [.6, .78]) addBox(b, x - w / 2, x + w / 2, y + h, y + h + .12, z - dir * .27 - .025, z - dir * .27 + .025, wood, 0, { bottom: true });
  for (const s of [-1, 1]) { const u = x + s * (w / 2 - .12); addBox(b, u - .03, u + .03, y - .2, y + .4, z - .22, z + .22, iron); addStrut(b, [u, y + .4, z - dir * .24], [u, y + .92, z - dir * .3], .025, iron); }
}
/** Picnic table under a parasol of two tiers. */
export function parasolTable(b, x, z, y, { hex = 0x3d7a62, r = 1.55, wood = 0x6b4a36 } = {}) {
  addBox(b, x - .8, x + .8, y + .68, y + .75, z - .4, z + .4, wood, 0, { bottom: true });
  for (const s of [-1, 1]) { addBox(b, x - .8, x + .8, y + .4, y + .46, z + s * .75 - .14, z + s * .75 + .14, wood, 0, { bottom: true }); addBox(b, x + s * .6 - .04, x + s * .6 + .04, y - .2, y + .68, z - .7, z + .7, shade(wood, .8)); }
  addStrut(b, [x, y, z], [x, y + 2.5, z], .035, 0xd5d6d2);
  for (const [R, h0, h1, R1] of [[r, 1.95, 2.35, r * .45], [r * .55, 2.42, 2.7, .03]]) {
    addPolyFrustum(b, { cx: x, cz: z, y0: y + h0, y1: y + h1, r0: R, r1: R1, sides: 8, hex, altHex: shade(hex, 1.12) }); addPolyFrustum(b, { cx: x, cz: z, y0: y + h0 - .12, y1: y + h0, r0: R, r1: R, sides: 8, hex: shade(hex, .85), capBot: true });
  }
}
