// GB1 Tower, Neowiz Pangyo Tower and the Gyeonggi creative economy centre on mapped outlines (OpenStreetMap, ODbL).
// Neowiz and the centre: 11 storeys above ground, 6 below, one lot with the Play Museum in the north, 2013 (building register). GB1 Tower: 11 mapped storeys.
// Walls follow colour notes made from photographs (data/pangyo-lots.json): blue glass with close mullions, an even grid of grey frames before deep windows, a blue glass slab.
// Roof gardens, glass roofs and machines follow the site plan of the register and an aerial picture. Lobbies, storey heights, the low wings of GB1 and lights are estimates.
import { office, beds } from '../../../lib/district/offices.mjs';
import { lattice, solar } from '../../../lib/district/facades.mjs';
import { box, part, block, machines, patch, clear, offset, high, LAWN, SHRUB, BRICK } from './parts.mjs';

const front = { lit: .3, bay: 3.6 };
export const gb1 = { lot: [[11014, 18303], [11082, 18303], [11082, 18362], [11014, 18362]], build(a) {
  const R = box(11028, 11078, 18315, 18357), base = 42.6, glass = { glass: 0x33668c, strip: 0x264d6b, line: 0xb2bbc0, bay: 1.25, every: 3 };
  const top = office(a, R, { base, lobby: 5.6, floors: 10, h: 4.15, back: 1.8, posts: 8.4, front, skin: clear, spec: glass, hex: 0xc9d0d3, core: null });
  block(a, box(11036.5, 11062, 18330, 18356.6), top, 4.4, 0xb9b8b0, 0xaaa89e); machines(a, box(11045, 11059, 18317, 18328), top, 2, { size: 5.5, h: 3 }); machines(a, box(11039, 11060, 18336, 18350), top + 4.4, 5, { size: 2.6 });
  patch(a, box(11062.5, 11069, 18330, 18355), top, BRICK); patch(a, box(11070, 11077, 18317, 18355), top, SHRUB); patch(a, box(11029, 11036, 18317, 18355), top, LAWN); block(a, box(11063, 11068.6, 18317, 18328.6), top, 3, 0xdfe3e2, 0xeff0ee);
  // Low wings in the west and north.
  for (const [r, f, h] of [[box(11018, 11027.8, 18339, 18359), 2, 3.8], [box(11018, 11027.8, 18306, 18325), 2, 3.8], [box(11044, 11066, 18306, 18314.8), 1, 3.6]]) { const t = office(a, r, { base: 42.4, lobby: 4.6, floors: f, h, back: .6, front, skin: clear, spec: { ...glass, bay: 1.6 }, hex: 0xc9d0d3, core: null }); patch(a, offset(r, -1), t, SHRUB); }
  return { h: high(a, R, top + 4.4) };
} };
export const neowiz = { lot: [[11099, 18422], [11170, 18422], [11170, 18478], [11099, 18478]], build(a) {
  const R = box(11102, 11166, 18426, 18473), base = 41.2;
  const top = office(a, R, { base, lobby: 7, floors: 10, h: 4.8, back: 3, posts: 10.6, front, skin: lattice, spec: { bay: 3.3, post: .7, band: 1, out: .08, depth: .75, wall: 0xa6a49e, glass: 0x384a56, lit: .09 }, hex: 0xaaa8a2, soffit: 0x8f8d88, core: null });
  patch(a, box(11117, 11141, 18429, 18442), top, LAWN); patch(a, box(11113, 11131, 18443, 18470), top, 0xb7b5ab); block(a, box(11137, 11154, 18446, 18458), top, 2.6, 0x8fa3aa, 0x9dbac2); patch(a, box(11137, 11147, 18459, 18470), top, LAWN);
  block(a, box(11104, 11112, 18428, 18456), top, 3, 0x9d9b95, 0xb5b3ac); machines(a, box(11156.5, 11164, 18430, 18431), top, 1, { size: 6, h: 2.6 }); for (let i = 0; i < 4; i++) machines(a, box(11156.5, 11164, 18441 + i * 8, 18442 + i * 8), top, 1, { size: 6.4, h: 2.6 });
  solar(a, [11144, 18430], [11154, 18430], top + 1.4, { rows: 3 }); beds(a, R, 0, 5); beds(a, R, 2, 3.6);
  return { h: high(a, R, top + 1.2) };
} };
export const creative = { lot: [[11171, 18406], [11201, 18405], [11224, 18466], [11171, 18466]], build(a) {
  const R = [[11174, 18410.5], [11199, 18409.2], [11219, 18461], [11174, 18461]], base = 41.6;
  const top = office(a, R, { base, lobby: 6.4, floors: 10, h: 4.8, back: 2.4, posts: 8.4, front, skin: clear, spec: { glass: 0x3f7aa8, strip: 0x305f86, line: 0xc3c9cc, bay: 1.6 }, hex: 0xd3d9db, core: null });
  patch(a, [[11187, 18412], [11198, 18411.4], [11214, 18453], [11187, 18453]], top, 0x8b7d58); block(a, box(11176, 11184, 18422, 18446), top, 2.4, 0xd9dcdc); machines(a, box(11175.5, 11189, 18450, 18458), top, 3, { size: 4, h: 2.4 });
  beds(a, R, 2, 3.4); return { h: high(a, R, top + 1.2) };
} };
