// Smilegate Campus, Pangyo-ro 344 (lot 688-1, 2011): two broad wings joined by a narrower one, 10 storeys on the building register, with a low annex in the yard.
// It stands on the south side of the road and is kept here because the south side would be longer than one model may be. Outline mapped, all walls estimated.
import { groundSpan, rect } from '../../site.mjs';
import { office, ribbons } from '../../../lib/district/offices.mjs';
import { prism, planter } from '../../../lib/district/facades.mjs';
import { roofBox } from '../avenue-south/sk.mjs';

const wings = [rect(11809.5, 11868.5, 18150.9, 18177.1), rect(11839.7, 11860.2, 18177.1, 18207.1), rect(11817.4, 11869.6, 18207.1, 18233.5)], yard = rect(11860.2, 11869.6, 18180.7, 18207.1);
export const lot = [[11806, 18147.5], [11872, 18147.5], [11873, 18237], [11814, 18237], [11814, 18204], [11836, 18204], [11836, 18180.5], [11806, 18180.5]];
export function build(a) {
  const plan = [[11868.5, 18150.9], [11809.5, 18150.9], [11809.5, 18177.1], [11839.7, 18177.1], [11839.7, 18207.1], [11817.4, 18207.1], [11817.4, 18233.5], [11869.6, 18233.5], [11869.6, 18207.1], [11860.2, 18207.1], [11860.2, 18177.1], [11868.5, 18177.1]];
  const top = office(a, plan, { floors: 9, h: 3.95, lobby: 5.4, back: 1.2, solid: false, core: null, skin: ribbons, spec: { band: 1.15, wall: 0xb4babd, glass: 0x55656c, out: .35, bay: 4.4 }, hex: 0xb4babd });
  for (const r of wings) a.mass(r, groundSpan(plan)[0] - 2, top + 1.2, 0x7f8c92);
  prism(a, yard, groundSpan(yard)[0] - 2, groundSpan(yard)[1] + 8, 0xa7adaf, { roof: 0x66794a }); a.mass(yard, groundSpan(yard)[0] - 2, groundSpan(yard)[1] + 8, 0xa7adaf);
  roofBox(a, rect(11826, 11850, 18158, 18170), top); roofBox(a, rect(11832, 11856, 18214, 18226), top);
  const y = Math.max(a.ground(11812, 18147.6), a.ground(11830, 18147.6)) + .02; planter(a, [11812, 18147.8], [11830, 18147.8], y);
  return { h: top + 1.2 - groundSpan(plan)[1] };
}
