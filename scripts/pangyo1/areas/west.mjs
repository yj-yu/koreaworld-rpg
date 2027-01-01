// The row of offices beside the expressway and the three large blocks across Pangyo-ro 255beon-gil. The buildings are in west/.
import { createArea, saveArea } from '../site.mjs';
import * as row from './west/row.mjs';
import * as blocks from './west/blocks.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo1-west', origin: [10640, 18010], seed: 1255 });
  const buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo1-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('pharmaresearch', '파마리서치 판교사옥', 'PharmaResearch Pangyo Office', row.pharma);
  add('iconix', '아이코닉스 판교사옥', 'Iconix Pangyo Office', row.iconix);
  add('ubiquoss', '유비쿼스 판교사옥', 'Ubiquoss Pangyo Office', row.ubiquoss);
  add('top-engineering', '탑엔지니어링 판교사옥', 'Top Engineering Pangyo Office', row.top);
  add('bridge-tower', '판교테크노밸리 브릿지타워', 'Pangyo Techno Valley Bridge Tower', blocks.bridge);
  add('samsung-heavy', '삼성중공업 판교R&D센터', 'Samsung Heavy Industries Pangyo R&D Center', blocks.heavy);
  add('silicon-park', '판교실리콘파크', 'Pangyo Silicon Park', blocks.silicon);
  return saveArea(a, {
    name: '제1판교 판교로255번길 서쪽', title: 'Pangyo Techno Valley, West Pangyo-ro 255beon-gil', buildings,
    notes: "Offices of the first Pangyo Techno Valley on mapped outlines (OpenStreetMap, ODbL), simplified. Storey counts of PharmaResearch, the shipbuilder's R&D center and Silicon Park are published, the others as mapped. Ubiquoss follows photographs from the architect, whose pictures also show the expressway side of PharmaResearch, Iconix and Top Engineering. The street corner of PharmaResearch, two sides of the shipbuilder's R&D center and one corner of Silicon Park follow press photographs, Bridge Tower a drawing from its sale, so it may have been built differently (all looked at, not copied). The other sides are estimates, as are all storey heights, ground levels and lights. No logos or tenant signs.",
  });
}
