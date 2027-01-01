// North side of Pangyo-ro, from no. 295 to no. 331. The buildings farther up are in avenue-hill.mjs. The buildings are in avenue-north/.
import { createArea, saveArea } from '../site.mjs';
import * as samyang from './avenue-north/samyang.mjs';
import * as hanwha from './avenue-north/hanwha-future.mjs';
import * as happy from './avenue-north/happy-house.mjs';
import * as o from './avenue-north/offices.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo1-avenue-north', origin: [11600, 18030], seed: 2950 });
  const buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo1-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('samyang', '삼양디스커버리센터', 'Samyang Discovery Center', samyang);
  add('hanwha-future', '한화미래기술연구소', 'Hanwha Future Technology Institute', hanwha);
  add('d-terrace', '판교 디테라스', 'Pangyo D-Terrace', o.dTerrace);
  add('venture-forum', '벤처포럼 벤처타워', 'Venture Forum Tower', o.ventureForum);
  add('no-331', '아름방송 판교사옥', 'Areum Broadcasting Pangyo Office', o.no331);
  add('happy-house', '성남판교 경기행복주택', 'Seongnam Pangyo Happy House', happy);
  return saveArea(a, {
    name: '판교테크노밸리 판교로 북쪽', title: 'Pangyo Techno Valley, North Side of Pangyo-ro', buildings,
    notes: 'Offices on mapped outlines (OpenStreetMap, ODbL). Storey counts are published or mapped. Samyang Discovery Center and the west side of the Hanwha Future Technology Institute follow published photographs, looked at but not copied; Venture Forum only its colours and the Happy House its wall pattern. The Happy House stands where an aerial picture shows it, by eye. The other walls, storey heights, ground levels, roof machines and lights are estimated. No logos or tenant signs.',
  });
}
