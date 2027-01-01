// Research institutes between Daewangpangyo-ro and the hill. The buildings are in campus/.
import { createArea, saveArea } from '../site.mjs';
import * as pasteur from './campus/pasteur.mjs';
import * as o from './campus/offices.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo1-campus', origin: [11150, 17890], seed: 8102 }), buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo1-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('global-rnd', '판교 글로벌R&D센터', 'Pangyo Global R&D Center', o.rnd);
  add('pasteur', '한국파스퇴르연구소', 'Institut Pasteur Korea', pasteur);
  add('nhn-playhub', 'NHN플레이허브', 'NHN Play Hub', o.hub);
  add('startup-campus', '판교 스타트업캠퍼스', 'Pangyo Startup Campus', o.startup);
  add('startup-kids', '스타트업캠퍼스 어린이집', 'Startup Campus Daycare', o.kids);
  add('bio-a', '코리아바이오파크 A동', 'Korea Bio Park A', o.bioA);
  add('bio-b', '코리아바이오파크 B동', 'Korea Bio Park B', o.bioB);
  add('bio-c', '코리아바이오파크 C동', 'Korea Bio Park C', o.bioC);
  add('atec', '에이텍', 'Atec', o.atec);
  return saveArea(a, {
    name: '판교테크노밸리 연구단지', title: 'Pangyo Techno Valley Research Campus', buildings,
    notes: 'Research institutes of the first Pangyo Techno Valley on mapped outlines, heights and storeys (OpenStreetMap, ODbL). Institut Pasteur Korea, Atec, the Startup Campus and Bio Park C follow photographs, the roofs follow aerial photographs. All were looked at, not copied. The walls of the Global R&D Center and NHN Play Hub, the storeys of the Play Hub, the letters of Bio Park A and C, storey heights, levels and lights are estimates. No logos or tenant signs.',
  });
}
