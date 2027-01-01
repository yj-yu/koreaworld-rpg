// South side of Pangyo-ro, from no. 286 to no. 338. No. 344 is in avenue-hill.mjs. The buildings are in avenue-south/.
import { createArea, saveArea } from '../site.mjs';
import * as hankook from './avenue-south/hankook.mjs';
import * as sk from './avenue-south/sk.mjs';
import * as o from './avenue-south/offices.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo1-avenue-south', origin: [11570, 18180], seed: 2860 });
  const buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo1-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('technoplex', '한국앤컴퍼니 테크노플렉스', 'Hankook & Company Technoplex', hankook);
  add('m-tower', '판교M타워', 'Pangyo M Tower', o.mTower);
  add('mirae-venture', '미래에셋벤처타워', 'Mirae Asset Venture Tower', o.mirae);
  add('yura', '유라 R&D센터', 'Yura R&D Center', o.yura);
  add('sk-chemicals', 'SK케미칼 연구소', 'SK Chemicals Laboratory', sk.chemicals);
  add('eco-hub', '에코허브', 'Eco Hub', sk.ecoHub);
  add('ktnet', '한국무역정보통신', 'KTNET', o.ktnet);
  return saveArea(a, {
    name: '판교테크노밸리 판교로 남쪽', title: 'Pangyo Techno Valley, South Side of Pangyo-ro', buildings,
    notes: 'Offices on mapped outlines (OpenStreetMap, ODbL). Storey counts are mapped or published. Hankook Technoplex, Mirae Asset Venture Tower and the street side of the SK Chemicals laboratory follow published photographs, looked at but not copied; Yura only its colours and bands. The other walls, storey heights, ground levels, roof machines and lights are estimated. No logos or tenant signs.',
  });
}
