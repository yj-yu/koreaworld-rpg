// Hanwha R&D center, Pangyo-ro 319beon-gil: dark blue glass between pale ends (after a photograph) round a south court, with a lower annex on the slope behind.
// Outline mapped, storeys mapped or read from the photograph. Bay widths, the porch and the annex walls are estimates.
import { groundSpan, rect, edge } from '../../site.mjs';
import { office, ribbons, punched } from '../../../lib/district/offices.mjs';
import { finned, shopfront } from '../../../lib/district/facades.mjs';
import { roofBox } from '../avenue-south/sk.mjs';

const west = rect(11590.4, 11613.6, 17945, 18006.6), east = rect(11652.6, 11682.2, 17950.1, 18006.6), middle = rect(11613.6, 11652.6, 17950, 17975.6), annex = rect(11619.1, 11672, 17926.2, 17950);
export const lot = [[11586, 17941], [11614, 17941], [11614, 17922], [11676, 17922], [11676, 17946], [11686, 17946], [11686, 18011], [11586, 18011]];
export function build(a) {
  const base = 60, h = 4.2, lobby = 5.4, y0 = base + lobby, top = y0 + 6 * h, BLUE = 0x4d6675, PALE = 0xc2c7c8, common = { base, lobby, floors: 6, h, back: 1, hex: PALE, core: null, far: 0x6b7f8a };
  const skin = short => (a, e, s) => e.len < short ? punched(a, e, { y0: s.y0, floors: s.floors, h: s.h, bay: 5.6, win: .42, wall: PALE, glass: BLUE }) : finned(a, e, { y0: s.y0, floors: s.floors, h: s.h, bay: 2.8, band: .42, wall: 0xb6c0c5, dark: 0x5a6b75, glass: BLUE, proud: .16 });
  office(a, west, { ...common, skin: skin(30) }); office(a, east, { ...common, skin: skin(32) });
  // The wing between them: only its court and north walls are free.
  const lo = groundSpan(middle)[0] - 2; a.mass(middle, lo, top + 1.2, 0x6b7f8a, { roof: top + .6 });
  for (const [p, q] of [[middle[3], middle[2]], [middle[1], middle[0]]]) { const e = edge(a.at(p), a.at(q), -1); shopfront(a, e, { low: lo, top: y0, bay: 3.2, lit: .7 }); finned(a, e, { y0, floors: 6, h, bay: 2.8, band: .3, wall: 0xb6c0c5, dark: 0x5a6b75, glass: 0x5b7683, proud: .1, lit: .3 }); }
  a.slab(middle, top + .6, 0x8d9794); roofBox(a, rect(11595, 11609, 17956, 17976), top); roofBox(a, rect(11660, 11676, 17956, 17976), top);
  for (const r of [rect(11617, 11649, 17953, 17972), rect(11655, 11680, 17979, 18003), rect(11610, 11613, 17950, 18003)]) a.slab(r, top + (r[0][1] < 17955 && r[0][0] > 11615 ? .7 : .1), 0x66794a); // roof gardens, seen from the air
  // Porch in the court.
  a.slab(rect(11629.7, 11637.8, 17975.6, 17987.1), 64.6, PALE); a.slab(rect(11629.7, 11637.8, 17975.6, 17987.1), 64.2, 0xb9bbb8, { down: true }); a.walls(rect(11629.7, 11637.8, 17975.6, 17987.1), e => e.quad(a.b, 0, e.len, a.up(64.2), a.up(64.6), 0, PALE));
  for (const x of [11630.4, 11636.8]) a.walls(rect(x, x + .5, 17986, 17986.5), e => e.quad(a.b, 0, e.len, a.up(56), a.up(64.2), 0, PALE));
  office(a, annex, { base: groundSpan(annex)[0], lobby: 5, floors: 4, h: 4.2, back: .3, skin: ribbons, spec: { band: 1.6, wall: PALE, glass: BLUE, out: .2, bay: 3.6 }, hex: PALE, core: null, far: 0x9ba4a8 });
  return { h: top + 1.2 - groundSpan(east)[0] };
}
