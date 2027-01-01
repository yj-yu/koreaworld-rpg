// IDIS Tower, 9 storeys, 43 m. Mapped outline, height and storeys (OpenStreetMap, ODbL).
// Dark blue glass after an earlier wall note from a photograph. The rhythm of the panes, storey heights, levels and the ground floor are estimated.
import { groundSpan } from '../../site.mjs';
import { finned, planter } from '../../../lib/district/facades.mjs';
import { office } from '../../../lib/district/offices.mjs';

const R = [[11822.9, 18247.6], [11873.2, 18247.6], [11873.2, 18281.6], [11822.9, 18281.6]];
export const lot = [[11820.3, 18245], [11875.7, 18245], [11875.7, 18284.2], [11820.3, 18284.2]];
export function build(a) {
  const base = groundSpan(R)[1] + .15, top = office(a, R, { base, lobby: 6.2, floors: 8, h: 4.45, back: 2.2, skin: finned, posts: 8.4, hex: 0x9ba3a6, soffit: 0xb4b9ba, spec: { bay: 2.1, band: .34, wall: 0xa4acb0, dark: 0x5d6a72, glass: 0x2f506a, proud: .12, every: 2, lit: .16 }, roofing: { hex: 0xa4acb0, sun: [[[11830, 18252], [11842, 18252]], { rows: 3 }] }, far: 0x4c6c80 });
  planter(a, [11817, 18252], [11817, 18261], a.ground(11817, 18256) + .05); planter(a, [11817, 18268], [11817, 18277], a.ground(11817, 18272) + .05);
  return { h: top + 1.2 - base };
}
