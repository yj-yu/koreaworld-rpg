// Offices between Pangyo-ro 228beon-gil and the stream, north of Daewangpangyo-ro 645beon-gil. The buildings are in southwest/.
import { createArea, saveArea } from '../site.mjs';
import * as two from './southwest/seven-two.mjs';
import { annex } from './southwest/ns-annex.mjs';
import * as lot from './southwest/lot-631.mjs';
import * as t from './southwest/towers.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo1-southwest', origin: [11040, 18410], seed: 6310 });
  const buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo1-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('midas', '마이다스아이티 판교사옥', 'Midas IT Pangyo Office', two.midas);
  add('elentec', '이랜텍 판교사옥', 'Elentec Pangyo Office', two.elentec);
  add('innowireless', '이노와이어리스 판교사옥', 'Innowireless Pangyo Office', two.innowireless);
  add('ns-annex', 'NS홈쇼핑 별관', 'NS Home Shopping Annex', annex);
  add('lot-631-a', '판교테크노밸리 C3-7 A동', 'Pangyo Techno Valley C3-7, Block A', lot.a631);
  add('lot-631-b', '판교테크노밸리 C3-7 B동', 'Pangyo Techno Valley C3-7, Block B', lot.b631);
  add('lot-631-c', '판교테크노밸리 C3-7 C동', 'Pangyo Techno Valley C3-7, Block C', lot.c631);
  add('gb1', 'GB1타워', 'GB1 Tower', t.gb1);
  add('neowiz', '네오위즈판교타워', 'Neowiz Pangyo Tower', t.neowiz);
  add('creative-center', '경기창조경제혁신센터', 'Gyeonggi Creative Economy Center', t.creative);
  return saveArea(a, {
    name: '제1판교 대왕판교로645번길 북쪽', title: 'Pangyo Techno Valley, North of Daewangpangyo-ro 645beon-gil', buildings,
    notes: 'Offices of the first Pangyo Techno Valley on mapped outlines (OpenStreetMap, ODbL). Walls of Innowireless, GB1 Tower, Neowiz Pangyo Tower and the creative economy center follow colour notes made from photographs, looked at but not copied. Roofs, the car deck of the NS annex and the lower ends of lot 631 follow an aerial picture. The walls of Midas IT, Elentec, the NS annex and lot 631, the height of the south block of the annex, storey heights, ground levels, stairs and lights are estimated. No logos or tenant signs.',
  });
}
