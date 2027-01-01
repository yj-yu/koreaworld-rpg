// Digital Center, SK Planet and Seven Venture Valley 1 between Pangyo-ro and Pangyo-ro 228beon-gil. The buildings are in seven/.
import { createArea, saveArea } from '../site.mjs';
import * as digital from './seven/digital-center.mjs';
import { planet } from './seven/sk-planet.mjs';
import * as valley from './seven/venture-valley.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo1-seven', origin: [10930, 18250], seed: 6251 });
  const buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo1-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('digital-center-a', '판교디지털센터 A동', 'Pangyo Digital Center A', digital.west);
  add('digital-center-bc', '판교디지털센터 B동, C동', 'Pangyo Digital Center B and C', digital.east);
  add('sk-planet', 'SK플래닛 판교사옥', 'SK Planet Pangyo Office', planet);
  add('ns', 'NS홈쇼핑 판교사옥', 'NS Home Shopping Pangyo Office', valley.ns);
  add('seven-1-2', '판교세븐벤처밸리1 2동', 'Pangyo Seven Venture Valley 1, Block 2', valley.two);
  add('seven-1-3', '판교세븐벤처밸리1 3동', 'Pangyo Seven Venture Valley 1, Block 3', valley.three);
  add('seven-1-cs', '판교세븐벤처밸리1 씨에스동', 'Pangyo Seven Venture Valley 1, CS Block', valley.cs);
  const trees = [[10812, 18275], [10815, 18290], [10819, 18306], [10826, 18318], [10812, 18250], [10820, 18246], [10831, 18240], [10880, 18236], [10893, 18233], [10906, 18230], [10920, 18224], [10932, 18205], [10945, 18200], [10956, 18196], [10843, 18262], [10872, 18255], [10999, 18158], [10999, 18170], [10999, 18182]].map(([x, z], i) => [x, z, 7 + i % 4]);
  return saveArea(a, {
    name: '제1판교 판교로228번길 북쪽', title: 'Pangyo Techno Valley, North of Pangyo-ro 228beon-gil', buildings, trees,
    notes: 'Offices of the first Pangyo Techno Valley on mapped outlines (OpenStreetMap, ODbL). Storeys, floor areas, the split of the digital center into three towers, the garden deck and the names of the Seven Venture Valley blocks follow the building register and its site plans. Walls of the digital center towards Pangyo-ro follow published photographs, those of SK Planet, NS Home Shopping and the CS block colour notes made from photographs, looked at but not copied. Roofs follow an aerial picture. Blocks 2 and 3, storey heights, ground levels, stairs, trees and lights are estimated. No logos or tenant signs.',
  });
}
