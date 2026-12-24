// I-Square C2 with its pond court and the flat tower.
import { createArea, saveArea } from '../site.mjs';
import * as c2 from './east/isquare-c2.mjs';
import { F1 } from './east/kit.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo2-east-c2', origin: [10580, 17130], seed: 1702 }), buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo2-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('isquare-c2', '판교 아이스퀘어 C2', 'Pangyo I-Square C2', c2);
  return saveArea(a, {
    name: '제2판교 아이스퀘어 C2', title: 'Pangyo 2nd Techno Valley, I-Square C2', buildings, trees: c2.trees.map(([x, z], i) => [x, z, 6 + i * 7 % 4, 'zelk', F1]),
    notes: 'Published site plan laid over the mapped outline (OpenStreetMap, ODbL). Facades follow published photographs and renderings, looked at but not copied. The rear fronts, storey heights, levels, colours and lights are estimated. No logos or tenant signs.',
  });
}
