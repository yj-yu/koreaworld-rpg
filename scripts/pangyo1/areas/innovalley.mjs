// Pangyo Inno Valley, Woorim W-City and the Mando Global R&D Center. The buildings are in innovalley/.
import { createArea, saveArea } from '../site.mjs';
import * as cluster from './innovalley/cluster.mjs';
import { wcity, mando } from './innovalley/edu-park.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo1-innovalley', origin: [10880, 18030], seed: 8101 }), buildings = [];
  const add = (id, name, title, lot, build) => buildings.push({ id: `pangyo1-${id}`, name, title, lot, ...build(a) });
  add('wcity', '우림W시티', 'Woorim W-City', wcity.lot, wcity.build);
  add('mando-rnd', '만도 글로벌R&D센터', 'Mando Global R&D Center', mando.lot, mando.build);
  add('posco-dx', '포스코DX 판교사옥', 'POSCO DX Pangyo Office', cluster.lots.posco, cluster.build.posco);
  for (const k of 'abcef') add('innovalley-' + k, `판교이노밸리 ${k.toUpperCase()}동`, `Pangyo Inno Valley ${k.toUpperCase()}`, cluster.lots[k], cluster.build[k]);
  return saveArea(a, {
    name: '판교이노밸리', title: 'Pangyo Inno Valley', buildings,
    notes: 'Offices of the first Pangyo Techno Valley on mapped outlines (OpenStreetMap, ODbL). Inno Valley A to C and the Mando Global R&D Center follow the architect\'s photographs, the POSCO DX office and Inno Valley E and F repeat the pattern of A to C. Woorim W-City follows the architect\'s renderings, not a photograph of the finished building. Storey heights, small openings, the bridge between E and F, levels and lights are estimated. No logos or tenant signs.',
  });
}
