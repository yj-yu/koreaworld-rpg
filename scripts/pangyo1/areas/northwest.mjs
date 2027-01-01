// The north end of Pangyo-ro 255beon-gil: the data centre campus and the offices around it. The buildings are in northwest/.
import { createArea, saveArea } from '../site.mjs';
import * as o from './northwest/offices.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo1-northwest', origin: [10710, 17850], seed: 2551 });
  const buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo1-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('sk-campus-a', 'SK 판교캠퍼스 A동', 'SK Pangyo Campus A', o.skA);
  add('sk-campus-b', 'SK 판교캠퍼스 B동', 'SK Pangyo Campus B', o.skB);
  add('soulbrain', '솔브레인 판교사옥', 'Soulbrain Pangyo Office', o.soulbrain);
  add('dhk', '디에이치케이솔루션빌딩', 'DHK Solution Building', o.dhk);
  add('inc-technology', '아이앤씨테크놀로지빌딩', 'I&C Technology Building', o.inc);
  add('wonik', '원익빌딩', 'Wonik Building', o.wonik);
  add('cs-tower', '씨즈타워', "C's Tower", o.cs);
  return saveArea(a, {
    name: '제1판교 판교로255번길 북쪽', title: 'Pangyo Techno Valley, North Pangyo-ro 255beon-gil', buildings,
    notes: "Offices of the first Pangyo Techno Valley on mapped outlines (OpenStreetMap, ODbL), simplified. Storey counts of SK campus A, the I&C building and C's Tower are published, the others as mapped. Two sides of SK campus A and the front of the I&C building follow press photographs (looked at, not copied). Every other wall, colour and entrance is an estimate, as are storey heights, ground levels, roofs and lights. No logos or tenant signs.",
  });
}
