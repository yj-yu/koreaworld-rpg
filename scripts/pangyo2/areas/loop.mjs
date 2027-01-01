// Buildings inside and along the loop of Changeop-ro 40beon-gil. One file a building in loop/.
import { createArea, saveArea } from '../site.mjs';
import * as lh from './loop/lh-growth-center.mjs';
import * as gg from './loop/gg-growth-center.mjs';
import * as home from './loop/startup-housing.mjs';
import * as dream from './loop/sw-dream-center.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo2-loop', origin: [10290, 17160], seed: 5440 });
  const buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo2-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('lh-growth-center', 'LH 판교 기업성장센터', 'LH Pangyo Growth Center', lh);
  add('gg-growth-center', '경기기업성장센터', 'Gyeonggi Growth Center', gg);
  add('startup-housing', '판교 창업지원주택', 'Pangyo Startup Housing', home);
  add('sw-dream-center', '소프트웨어드림센터', 'Software Dream Center', dream);
  // The name of the whole district, beside its central crossing. Its lot also clears a building of an older satellite survey
  // (Overture, before the district was built): Sentinel-2 images of 2026 show trees there.
  buildings.push({ id: 'pangyo2-valley', name: '판교 제2테크노밸리', title: 'Pangyo 2nd Techno Valley', lot: [[10277, 17289], [10293, 17289], [10293, 17343], [10277, 17343]], h: 4 });
  return saveArea(a, {
    name: '제2판교 창업로40번길', title: 'Pangyo 2nd Techno Valley, Changeop-ro 40beon-gil', buildings,
    notes: 'Public buildings of the Pangyo 2nd Techno Valley on mapped outlines (OpenStreetMap, ODbL). Facades follow published photographs and renderings, looked at but not copied. Storey heights, ground levels and lights are estimated. No logos or tenant signs.',
  });
}
