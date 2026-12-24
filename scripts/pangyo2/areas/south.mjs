// Buildings between Changeop-ro and the old village, down to Dallaenae-ro. One file a building in south/.
import { createArea, saveArea } from '../site.mjs';
import * as biz from './south/global-biz-center.mjs';
import * as fusion from './south/global-convergence-center.mjs';
import { lots } from './south/changeop-ro-57.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo2-south', origin: [10370, 17380], seed: 4357 });
  const buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo2-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('global-biz-center', '판교 글로벌비즈센터', 'Pangyo Global Biz Center', biz);
  add('global-convergence-center', '성남글로벌융합센터', 'Seongnam Global Convergence Center', fusion);
  for (const l of lots) add(l.id, l.name, l.title, l);
  return saveArea(a, {
    name: '제2판교 창업로57번길', title: 'Pangyo 2nd Techno Valley, Changeop-ro 57beon-gil', buildings,
    notes: 'The Global Biz Center stands on an outline read by eye from the official layout map (3 to 10 m off), the other named buildings on mapped outlines (OpenStreetMap, ODbL). The Global Biz Center and the Seongnam Global Convergence Center follow published photographs of the finished buildings, looked at but not copied. No photograph of the small R&D buildings was found: their facades are estimated, and so are their storeys except those of the Daehan New Pharm centre (published). Storey heights, ground levels and lights are estimated. No logos or tenant signs.',
  });
}
