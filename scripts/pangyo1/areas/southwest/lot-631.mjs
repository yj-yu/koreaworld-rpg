// Lot 631 (Pangyo Techno Valley C3-7): three offices round a planted court, 9 storeys above ground and 4 below, 2011 (land register service). Mapped outlines and storeys
// (OpenStreetMap, ODbL). Roof gardens, brick paths, the lower south ends of B and C and the glass bridge between them follow an aerial picture.
// No photograph of the walls was found: colours, windows, storey heights and lights are estimates.
import { groundSpan } from '../../site.mjs';
import { office, ribbons, uprights } from '../../../lib/district/offices.mjs';
import { prism } from '../../../lib/district/facades.mjs';
import { box, part, block, machines, patch, clear, high, SHRUB, BRICK } from './parts.mjs';

const plain = { base: 41.2, lobby: 5, back: 1.6, posts: 8.4, front: { lit: .3, bay: 3.6 }, core: null };
export const a631 = { lot: [[11016, 18378], [11074, 18378], [11074, 18408], [11016, 18408]], build(a) {
  const R = box(11020, 11069, 18384, 18402), top = office(a, R, { ...plain, floors: 6, h: 4.1, skin: uprights, spec: { bay: 2.8, post: .4, out: .3, group: 1, band: .7, wall: 0xc9c6bc, glass: 0x435764, lit: .08 }, hex: 0xc9c6bc });
  machines(a, part(R, .02, .24, .2, .8), top, 2, { size: 5, h: 2.4 }); machines(a, part(R, .26, .64, .55, .9), top, 4, { size: 3 }); patch(a, part(R, .3, .66, .06, .44), top, 0x9a9468); patch(a, part(R, .7, .97, .08, .92), top, SHRUB);
  // Footbridge from the first upper floor across to block B.
  prism(a, box(11028, 11032, 18402, 18416), 45.6, 46.3, 0xc9c6bc); a.slab(box(11028, 11032, 18402, 18416), 45.6, 0x9a9890, { down: true }); a.mass(box(11028, 11032, 18402, 18416), 45.6, 46.3, 0xb8b5ab, { open: true, wall: 0 });
  return { h: high(a, R, top + 1.2) };
} };
/** A long block with a lower south end, both with gardens on the roof. */
function long(a, x0, x1, z0, cut, z1, floors, h) {
  const N = box(x0, x1, z0, cut), S = box(x0, x1, cut, z1), spec = { band: 1.15, out: .4, wall: 0xdad8d0, glass: 0x47606c, bay: 3, lit: .08 }, w = x1 - x0;
  const top = office(a, N, { ...plain, floors, h, skin: ribbons, spec, hex: 0xe2e1db }), low = office(a, S, { ...plain, floors: floors - 2, h, skin: ribbons, spec, hex: 0xe2e1db });
  patch(a, box(x0 + 1.2, x1 - 1.2, cut + 1.2, z1 - 1.2), low, SHRUB); patch(a, box(x0 + 1, x0 + w * .28, z0 + 2, cut - 1), top, SHRUB); patch(a, box(x0 + w * .3, x0 + w * .58, z0 + 2, cut - 1), top, BRICK);
  return [N, top, low];
}
export const b631 = { lot: [[11007, 18408], [11054, 18408], [11054, 18479], [11007, 18479]], build(a) {
  const [N, top] = long(a, 11011, 11037, 18416, 18464, 18475, 7, 3.95); machines(a, part(N, .62, .97, .12, .28), top, 1, { size: 6, h: 2.4 }); for (const v of [.4, .55, .7]) machines(a, part(N, .62, .97, v, v + .1), top, 2, { size: 3.4 });
  const B = box(11037, 11059, 18442, 18446), y = 50; a.walls(B, (e, i) => i % 2 === 0 && clear(a, e, { y0: y, floors: 2, h: 3.95, glass: 0x5d8791, strip: 0x46707b, bay: 1.8, lit: .15 })); a.slab(B, y, 0x8a9496, { down: true }); a.slab(B, y + 7.9, 0x9fb3b6); a.mass(B, y, y + 7.9, 0x74939a, { open: true });
  return { h: high(a, N, top + 1.2) };
} };
export const c631 = { lot: [[11055, 18408], [11082, 18408], [11082, 18479], [11055, 18479]], build(a) { const [N, top] = long(a, 11059, 11078, 18417, 18464, 18475, 8, 4.3); block(a, part(N, .06, .7, .04, .24), top, 3.2, 0xd3d5d3); machines(a, part(N, .72, .97, .05, .2), top, 1, { size: 4 }); return { h: high(a, N, top + 1.2) }; } };
