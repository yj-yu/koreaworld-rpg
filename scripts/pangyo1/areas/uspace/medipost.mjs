// Medipost, 10 storeys, 56 m. Mapped outline, height and storeys (OpenStreetMap, ODbL).
// After a photograph on Wikimedia Commons (looked at, not copied): tall pale uprights over dark glass, a notch of three storeys at the south west corner
// with a set back glass box, an open frame round the roof of the east part. North and west walls, storey heights and levels are estimated.
import { offset, groundSpan, fin, GLASS } from '../../site.mjs';
import { shopfront, planter, prism, rail } from '../../../lib/district/facades.mjs';
import { uprights, roof } from '../../../lib/district/offices.mjs';

const X0 = 11537.4, X1 = 11581.2, XM = 11560.6, Z0 = 18443.2, Z1 = 18467.6, ZM = 18455;
const R = [[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]], TALL = [[XM, Z0], [X1, Z0], [X1, Z1], [XM, Z1]], LOW = [[X0, Z0], [XM, Z0], [XM, Z1], [X0, Z1]], BOX = [[X0 + 1.5, Z0], [XM, Z0], [XM, ZM + 7], [X0 + 1.5, ZM + 7]];
export const lot = [[11534.5, 18440.6], [11585, 18440.6], [11585, 18471], [11534.5, 18471]];
const PALE = 0xb9b6ae;
export function build(a) {
  const [lo, base] = groundSpan(R), H = 4.85, y0 = base + 6, y7 = y0 + 6 * H, top = y0 + 9 * H, crown = top + 3.6;
  const skin = { h: H, post: .5, out: .5, group: 0, wall: PALE, glass: 0x33454f, line: 0x59646a, lit: .14 };
  a.walls(R, (e, i) => uprights(a, e, { ...skin, y0, floors: 6, bay: i % 2 ? 2.2 : 4.87 }));
  a.walls(TALL, (e, i) => { if (i < 3) uprights(a, e, { ...skin, y0: y7, floors: 3, bay: i % 2 ? 2.2 : 5.15 }); else e.quad(a.b, 0, e.len, a.up(y7), a.up(crown), 0, 0x7b7f7e); });
  // Open frame above the east part: uprights run on and carry a beam.
  a.walls(TALL, (e, i) => { const w = i % 2 ? 2.2 : 5.15, n = Math.round(e.len / w); if (i === 3) return; for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .25, Math.max(.25, c * e.len / n)); fin(a.b, e, s - .25, s + .25, a.up(top), a.up(crown), -.3, .5, PALE); } a.lip(e, crown - .6, crown, -.3, .5); fin(a.b, e, 0, e.len, a.up(crown - .6), a.up(crown), -.3, .5, PALE); });
  roof(a, offset(TALL, -1), top, { hex: 0xc3beb3, h: 1.6, core: [[11566, 18448], [11576, 18448], [11576, 18462], [11566, 18462]], coreH: 3 });
  a.slab(LOW, y7, 0x8f8b80); a.walls(LOW, (e, i) => { if (i === 1) return; a.lip(e, y7, y7 + .7, -.2, .5); fin(a.b, e, 0, e.len, a.up(y7) - .3, a.up(y7) + .7, -.2, .5, PALE); });
  a.walls(BOX, (e, i) => { if (i === 1) return; e.quad(a.b, 0, e.len, a.up(y7), a.up(top + 1.2), 0, 0x4b5f5e, GLASS); for (let y = y7 + H; y <= top + 1; y += H) e.quad(a.b, 0, e.len, a.up(y) - .12, a.up(y) + .12, .03, 0x6f7b7b); const n = Math.round(e.len / 2); for (let c = 0; c <= n; c++) e.quad(a.d, Math.max(0, c * e.len / n - .04), Math.min(e.len, c * e.len / n + .04), a.up(y7), a.up(top + 1.2), .04, 0x6f7b7b); });
  a.slab(BOX, top + 1.2, 0x8f918e); rail(a, [[X0 + .4, Z1], [XM - .3, Z1]].map(p => { const [x, z] = a.at(p); return [x, a.up(y7 + .7), z - .3]; }), { h: .6 });
  a.walls(offset(R, -1.8), e => shopfront(a, e, { low: lo - 2, top: y0, bay: 2.6, lit: .55 })); a.slab(R, y0, 0xb3b1aa, { down: true });
  a.walls(R, (e, i) => { const n = Math.round(e.len / (i % 2 ? 6 : 9.7)); for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .7, c * e.len / n); fin(a.b, e, s, s + .7, a.up(lo - 2), a.up(y0), -.7, .1, PALE); } fin(a.b, e, 0, e.len, a.up(y0) - .5, a.up(y0) + .3, 0, .5, PALE); });
  const g = a.ground(11560, 18471) + .05; planter(a, [11541, 18471.6], [11553, 18471.6], g); planter(a, [11566, 18471.6], [11578, 18471.6], g);
  a.mass(LOW, lo - 2, y7 + .7, 0x7d817f, { roof: y7 }); a.mass(TALL, lo - 2, crown, 0x7d817f, { roof: top }); a.mass(BOX, y7, top + 1.2, 0x54666a, { open: true });
  return { h: crown - base };
}
