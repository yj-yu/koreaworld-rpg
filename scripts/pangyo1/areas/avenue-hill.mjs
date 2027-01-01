// The east end of Pangyo-ro: Cha Bio Complex, the Hanwha R&D center and LIG on the slope, and Smilegate across the road. The buildings are in avenue-hill/.
import { createArea, saveArea } from '../site.mjs';
import * as chaBio from './avenue-hill/cha-bio.mjs';
import * as hanwha from './avenue-hill/hanwha-rnd.mjs';
import * as smilegate from './avenue-hill/smilegate.mjs';
import * as lig from './avenue-hill/lig.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo1-avenue-hill', origin: [11725, 17990], seed: 3350 });
  const buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo1-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('cha-bio', '차바이오컴플렉스', 'CHA Bio Complex', chaBio);
  add('hanwha-rnd', '한화 판교 R&D센터', 'Hanwha Pangyo R&D Center', hanwha);
  add('lig', 'LIG 판교하우스', 'LIG Pangyo House', lig);
  add('smilegate', '스마일게이트 캠퍼스', 'Smilegate Campus', smilegate);
  return saveArea(a, {
    name: '판교테크노밸리 판교로 동쪽', title: 'Pangyo Techno Valley, East End of Pangyo-ro', buildings,
    notes: 'Research buildings on mapped outlines (OpenStreetMap, ODbL). Storey counts are published or mapped. LIG Pangyo House follows the published photographs of its architect, looked at but not copied; Cha Bio Complex and the Hanwha R&D center only their colours and wall pattern. The other walls, storey heights, ground levels, roof machines and lights are estimated. No logos or tenant signs.',
  });
}
