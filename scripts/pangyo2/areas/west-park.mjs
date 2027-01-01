// Large offices at the west end of Geumto-ro. The buildings are in west-park/offices.mjs.
import { createArea, saveArea } from '../site.mjs';
import * as o from './west-park/offices.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo2-west-park', origin: [9620, 17890], seed: 7069 });
  const buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo2-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('tenx', '텐엑스타워', 'Ten X Tower', o.tenx);
  add('station-j', '스테이션제이', 'Station J', o.stationJ);
  add('daou', '다우디지털스퀘어 판교', 'Daou Digital Square Pangyo', o.daou);
  add('psk', '피에스케이 판교캠퍼스', 'PSK Pangyo Campus', o.psk);
  add('park-1', '제2판교 업무시설 남측 1동', 'Pangyo 2 Offices, South Block 1', o.side1);
  add('park-2', '제2판교 업무시설 남측 2동', 'Pangyo 2 Offices, South Block 2', o.side2);
  return saveArea(a, {
    name: '제2판교 금토로 서쪽', title: 'Pangyo 2nd Techno Valley, West Geumto-ro', buildings,
    notes: 'Offices of the Pangyo 2nd Techno Valley. Daou and PSK on mapped outlines (OpenStreetMap, ODbL), the rest on plans read from the official layout map, 3 to 10 m off. Storey counts of Ten X Tower, Station J, Daou and PSK are published. That Station J is the building north of Ten X Tower is an estimate. Facades of these four follow published photographs and a rendering, looked at but not copied. Height and walls of the two small blocks, storey heights, ground levels and lights are estimated. No logos or tenant signs.',
  });
}
