// With Tower: 13 storeys above ground, 5 below. Mapped outline (OpenStreetMap, ODbL).
// Two slabs in slim white uprights, joined by a lower glass block with louvres and roof gardens, after the architect's photographs (looked at, not copied).
// Storey heights and levels are estimated.
import { offset, groundSpan } from '../../site.mjs';
import { shopfront, planter } from '../../facades.mjs';
import { uprights, ribbons, roof, beds } from './parts.mjs';

const N = [[9879.6, 17647.6], [9893.4, 17671.6], [9944, 17642.9], [9930.1, 17618.7]], S = [[9874.2, 17702.4], [9888, 17726.5], [9938.5, 17697.7], [9924.8, 17673.1]];
const W = [[9869, 17685.6], [9877.5, 17700.4], [9924.8, 17673.1], [9916.3, 17658.4]], M = [[9916.3, 17658.4], [9927.4, 17677.7], [9950.6, 17664.2], [9939.6, 17645.1]];
export const lot = [[9866, 17684], [9889, 17669], [9875, 17645], [9886, 17636], [9930, 17613], [9950, 17642], [9956, 17665], [9944, 17699], [9888, 17732], [9868, 17704], [9872, 17699]];
export function build(a) {
  const B = 62.1, H = 4.15, LOB = 6.2, TOP = B + LOB + 12 * H, LOW = B + LOB + 4 * H;
  for (const r of [N, S]) {
    const lo = groundSpan(r)[0] - 2;
    a.walls(r, (e, i) => { shopfront(a, e, { low: lo, top: B + LOB, o: -.6, bay: 2.6, head: .7, lit: .6, wall: 0xe4e5e3 }); uprights(a, e, { y0: B + LOB, floors: 12, h: H, bay: i % 2 ? 2.95 : 2.65 }); });
    roof(a, offset(r, .1), TOP, { hex: 0xe6e7e5, h: 1.6, core: r === N ? [[9905, 17647], [9909.5, 17655], [9925.5, 17645.8], [9921, 17638]] : [[9899, 17702], [9903.5, 17710], [9919.5, 17700.8], [9915, 17693]], sun: r === N ? [[[9888, 17651], [9903, 17642.4]], { rows: 3 }] : null });
    a.mass(r, lo, TOP + 1.6, 0x9fabb4);
  }
  for (const [r, open] of [[W, [0, 3]], [M, [1, 2, 3]]]) {
    const lo = groundSpan(r)[0] - 2, up = r === W ? LOW : LOW + H;
    a.walls(r, (e, i) => { if (!open.includes(i)) return; shopfront(a, e, { low: lo, top: B + LOB, bay: 2.6, lit: .7 }); ribbons(a, e, { y0: B + LOB, floors: r === W ? 4 : 5, h: H, band: .5, out: .7, wall: 0xd3d7d8, glass: 0x5b7a82, lit: .25 }); });
    roof(a, offset(r, .1), up, { hex: 0xdadddd, floor: 0x9d8a70, green: offset(r, -4) }); a.mass(r, lo, up, 0x8fa5ab);
  }
  // Green step on the podium and street planting at the pointed north end.
  for (const [p, q] of [[[9874, 17686], [9880, 17696]], [[9886, 17679], [9891, 17688]]]) planter(a, p, q, LOW + .1, { w: 2.2 });
  beds(a, N, 3, 4, [[.05, .3], [.4, .6], [.7, .95]]); beds(a, S, 1, 3.5);
  return { h: TOP + 1.6 - B };
}
