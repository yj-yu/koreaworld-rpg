// H Square, 231 and 235 Pangyoyeok-ro: two slabs of 129 by 38 m, 10 storeys and 45 m each (OpenStreetMap, ODbL).
// Clear blue glass over dark lower storeys follows a photograph noted in data/pangyo-lots.json. The number of dark storeys,
// panes, entrances and the paving between the blocks are estimates. The roof gardens follow an aerial picture.
import { offset, groundSpan, ringArea } from '../../site.mjs';
import { planter, prism } from '../../../lib/district/facades.mjs';
import { roof } from '../../../lib/district/offices.mjs';
import { sheet, entrance, shopfront } from './walls.mjs';

const N = [[11591.8, 18229.4], [11462.8, 18229.7], [11462.9, 18268.3], [11591.8, 18268]], S = [[11592.3, 18307.5], [11463.2, 18307.9], [11463.3, 18346.2], [11592.4, 18345.8]];
const H = 4.3, SHOP = 5.2, DARK = 4.2, FLOORS = 8;

// The roof garden in steps of a fiftieth of the block's length and a twentieth of its depth, read from an aerial picture.
const BEDS = [
  [[[7, .7], [16, .7], [16, 4], [7, 4]], [[17, .7], [34, .7], [34, 4], [26, 4.5], [17.5, 5]], [[.3, 13], [3, 13], [6, 19.2], [.3, 19.2]], [[12.5, 15.4], [25, 16.8], [35, 18.2], [42.7, 15.6], [42.7, 19.3], [11.5, 19.3]]],
  [[[7, .7], [19.5, .7], [19.5, 2], [7, 4.4]], [[20.5, .7], [42.7, .7], [42.7, 5], [38, 5], [20.5, 2]], [[1, 11.4], [6, 11.4], [6, 14], [1, 14]], [[17.2, 13.4], [32, 17.4], [42.7, 13], [42.7, 19.3], [17.2, 19.3]]],
];
const PLANT = [[[.6, 1, 5.6, 4], [.6, 5, 5.6, 8.6], [8, 8, 15.6, 13.3], [34.2, 7.7, 41.8, 12.9], [44, 10, 49, 12.8], [44, 14.4, 48.7, 18.3]], [[.6, 1.4, 5.8, 4.4], [.6, 5.2, 5.8, 8], [7, 5, 15.4, 11.6], [34.7, 5, 43, 11], [45, 10, 49.3, 12.4], [44.6, 15, 49, 18.2]]];
function garden(a, ring, top, south) {
  const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), kx = (Math.max(...xs) - x0) / 50, kz = (Math.max(...zs) - z0) / 20;
  const at = ([u, v]) => [x0 + u * kx, z0 + v * kz], box = (u0, v0, u1, v1) => [[u0, v0], [u0, v1], [u1, v1], [u1, v0]].map(at), k = south ? 1 : 0;
  roof(a, offset(ring, .3), top, { hex: 0xc3cbcf, h: 1.3, floor: 0xb58d76, core: null });
  for (const bed of BEDS[k]) {
    const outline = bed.map(at);
    a.slab(outline, top + .3, 0x6a7345);
    a.cap(outline, top, top + .3);
  }
  for (const [i, unit] of PLANT[k].entries()) prism(a, box(...unit), top, top + (i === 2 || i === 3 ? 2.4 : 1.7), 0xa3a9ab, { roof: 0x6d7579 });
  prism(a, box(17.4, 7.6, 32.6, 13.2), top, top + .8, 0x7d6a58, { roof: 0x66683f }); // the skylight in its raised bed
  prism(a, box(21.2, 8.6, 28.8, 12.6), top, top + 1.9, 0xc9ced0, { roof: 0x3a4a58 });
  for (const u of [6.8, 43]) prism(a, box(u, .3, u + .15, 19.7), top, top + 2.2, 0xc3cbcf);
}

const slab = (ring, court) => ({
  lot: offset(ring, 4.5),
  build(a) {
    const [lo, hi] = groundSpan(ring), base = hi + .15, y1 = base + SHOP, y2 = y1 + DARK, top = y2 + FLOORS * H, inner = offset(ring, -1.6);
    // Shops behind a colonnade, one dark storey above them, then the clear box.
    a.walls(inner, e => shopfront(a, e, { low: lo - 2, top: y1, bay: 4.3, lit: .5, frame: 0x2c3338, glow: 0x6d6a60 }));
    a.slab(ring, y1, 0x9aa1a5, { down: true });
    a.walls(offset(ring, -.4), e => { const n = Math.round(e.len / 8.6); for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .8, c * e.len / n); a.post(e, s, .8, lo - 2, y1, 0x454d53); } });
    a.walls(ring, e => sheet(a, e, { y0: y1, floors: 1, h: DARK, tones: [0x27323b, 0x2b3741, 0x303d47], spandrel: 0x20282e, line: 0x5b666d, post: 0x4b565d, lit: .3 }));
    a.walls(offset(ring, .3), e => sheet(a, e, { y0: y2, floors: FLOORS, h: H, tones: [0x587c94, 0x53758c, 0x5f849c, 0x567990], spandrel: 0x47667b, line: 0xc4d2da, post: 0xa9bac5 }));
    a.slab(offset(ring, .3), y2, 0x8c979d, { down: true });
    garden(a, ring, top, court === 0);
    for (const i of [1, 3]) entrance(a, ring, i, .5, { y: a.ground(ring[i][0], (ring[i][1] + ring[(i + 1) % 4][1]) / 2), w: 11 });
    entrance(a, ring, court, .5, { y: a.ground(11527, ring[court][1]), w: 13, out: 4 });
    // Planting on the side that faces the other block.
    const z = ring[court][1] + (court ? 3.6 : -3.6);
    for (const x of [11474, 11490, 11545, 11562]) planter(a, [x, z], [x + 10, z], Math.max(a.ground(x, z), a.ground(x + 10, z)) + .02);
    a.mass(inner, lo - 2, y1, 0x3a444b); a.mass(offset(ring, .3), y1, top + 1.3, 0x5a83a2, { open: true });
    return { h: top + 1.3 - lo };
  },
});
if (Math.sign(ringArea(N)) !== Math.sign(ringArea(S))) throw Error('both rings must turn the same way');
export const north = slab(N, 2), south = slab(S, 0);
