// I-Square C1 and the two footbridges to C2.
import { createArea, saveArea } from '../site.mjs';
import * as c1 from './east/isquare-c1.mjs';
import * as bridges from './east/bridges.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo2-east-c1', origin: [10620, 17000], seed: 1801 }), buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo2-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('isquare-c1', '판교 아이스퀘어 C1', 'Pangyo I-Square C1', c1);
  bridges.build(a);
  return saveArea(a, {
    name: '제2판교 아이스퀘어 C1', title: 'Pangyo 2nd Techno Valley, I-Square C1', buildings, trees: c1.trees.map(([x, z], i) => [x, z, 6 + i * 7 % 4]),
    notes: 'Published site plan laid over the mapped outline (OpenStreetMap, ODbL). Facades follow published photographs and renderings, looked at but not copied. The rear fronts, storey heights, levels, colours and lights are estimated. No logos or tenant signs.',
  });
}
