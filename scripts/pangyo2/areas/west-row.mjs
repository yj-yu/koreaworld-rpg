// Offices between Geumto-ro and the wood on its north side. The buildings are in west-row/offices.mjs.
import { createArea, saveArea } from '../site.mjs';
import * as o from './west-row/offices.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo2-west-row', origin: [9720, 17770], seed: 8022 });
  const buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo2-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('mando', 'HL만도 넥스트M', 'HL Mando NEXT M', o.mando);
  add('telechips', '텔레칩스 판교사옥', 'Telechips Pangyo Office', o.telechips);
  add('tri-tower', '트라이타워', 'Tri Tower', o.tri);
  add('row-north', '제2판교 업무시설 북측동', 'Pangyo 2 Offices, North Block', o.long);
  add('row-1', '제2판교 업무시설 1동', 'Pangyo 2 Offices, Block 1', o.south1);
  add('row-2', '제2판교 업무시설 2동', 'Pangyo 2 Offices, Block 2', o.south2);
  add('row-3', '제2판교 업무시설 3동', 'Pangyo 2 Offices, Block 3', o.south3);
  return saveArea(a, {
    name: '제2판교 금토로80번길', title: 'Pangyo 2nd Techno Valley, Geumto-ro 80beon-gil', buildings,
    notes: 'Offices of the Pangyo 2nd Techno Valley. Mando and Telechips on mapped outlines (OpenStreetMap, ODbL), the rest on plans read from the official layout map, 3 to 10 m off. Which building is which follows from addresses and published floor areas and is an estimate. Storey counts of Mando, Telechips and Tri Tower are published. Height and walls of the four other blocks, all storey heights, ground levels and lights are estimated. No logos or tenant signs.',
  });
}
