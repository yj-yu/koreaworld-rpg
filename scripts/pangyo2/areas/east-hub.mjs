// The Business Support Hub at the east entrance of the district, with its plaza.
import { createArea, saveArea } from '../site.mjs';
import * as hub from './east/hub.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo2-east-hub', origin: [10710, 16970], seed: 8150 }), buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo2-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('support-hub', '판교 기업지원허브', 'Pangyo Business Support Hub', hub);
  return saveArea(a, {
    name: '제2판교 기업지원허브', title: 'Pangyo 2nd Techno Valley, Business Support Hub', buildings, trees: hub.trees.map(([x, z], i) => [x, z, 6 + i * 7 % 4]),
    notes: 'Mapped outline (OpenStreetMap, ODbL). Facades follow published photographs and renderings, looked at but not copied. The rear fronts, storey heights, levels, colours and lights are estimated. No logos or tenant signs.',
  });
}
