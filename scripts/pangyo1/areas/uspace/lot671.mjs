// Five smaller offices between Uspace 1 and Medipost, 8 to 10 storeys. Mapped outlines, heights and storeys (OpenStreetMap, ODbL).
// No photograph was found that shows them: walls, colours, storey heights and levels are estimates.
import { offset, groundSpan } from '../../site.mjs';
import { office, ribbons, uprights, punched } from '../../../lib/district/offices.mjs';
import { prism } from '../../../lib/district/facades.mjs';

const plain = (ring, lot, o, extra) => ({ lot, build(a) { const base = groundSpan(ring)[1] + .15, top = office(a, ring, { base, posts: 7, ...o }); extra?.(a, base, top); return { h: top + 1.2 - base }; } });
const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], lot = (x0, x1, z0, z1) => box(x0 - 2, x1 + 2, z0 - 1.4, z1 + 1.4);

const R1 = box(11457, 11488.6, 18368.3, 18389.3);
export const first = plain(R1, lot(11457, 11488.6, 18368.3, 18389.3), { floors: 9, h: 3.75, back: 1.4, skin: ribbons, spec: { band: 1.25, wall: 0xcfd1d0, glass: 0x3f5768, out: .3, line: 0x9ea3a4 } });

// The tall east part of block 2 steps back from its north west corner: lobby and tower on the main rectangle, a stair block beside it.
const R2 = box(11457.1, 11481.7, 18392.2, 18418.3), S2 = box(11481.7, 11490.5, 18394.7, 18409.6);
export const second = plain(R2, lot(11457.1, 11490.5, 18392.2, 18418.3), { floors: 9, h: 4.7, back: 1.4, skin: uprights, spec: { bay: 2.4, post: .32, out: .4, group: 3, wall: 0xd9d6cd, glass: 0x415a6b } }, (a, base, top) => {
  const lo = groundSpan(S2)[0] - 2; a.walls(S2, (e, i) => { if (i === 3) return; punched(a, e, { y0: base, floors: 10, h: (top - base - 3) / 10, bay: 3.6, win: .4, wall: 0xb9b5ab }); e.quad(a.b, 0, e.len, a.up(lo), a.up(base), 0, 0xb9b5ab); });
  a.slab(S2, top - 3, 0x9b9a94); a.mass(S2, lo, top - 3, 0xb9b5ab);
});

const R3 = [[11460.8, 18422], [11489.5, 18420.8], [11490.7, 18442], [11460.8, 18440.1]];
export const third = plain(R3, box(11458.8, 11492.7, 18420, 18443.6), { floors: 8, h: 4.1, back: 1.2, skin: punched, spec: { bay: 2.9, win: .62, tall: .64, wall: 0xa99f93, glass: 0x364956, joint: 0x8a8177 } });

const R4 = box(11459.8, 11493.8, 18456.4, 18476.7);
export const fourth = plain(R4, lot(11459.8, 11493.8, 18454.9, 18476.7), { floors: 9, h: 4.05, back: 1.6, skin: ribbons, spec: { band: .8, wall: 0x7f878b, glass: 0x48667a, out: .25, pier: .5 } }, (a, base, top) => {
  prism(a, offset(box(11471.3, 11489.6, 18454.9, 18456.4), 0), groundSpan(R4)[0] - 2, top, 0x6e7579, { roof: 0x8f918e });
});

const R5 = box(11524.4, 11549.1, 18420.4, 18438.6);
export const fifth = plain(R5, lot(11524.4, 11549.1, 18420.4, 18438.6), { floors: 7, h: 4.6, back: 1.4, skin: ribbons, spec: { band: 1.5, wall: 0xd6d7d3, glass: 0x3c5566, out: .3 } });
