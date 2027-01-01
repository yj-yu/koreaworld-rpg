// Uspace 1, the offices behind it, Twosun World and Medipost. The buildings are in uspace/.
import { createArea, saveArea } from '../site.mjs';
import * as uspace from './uspace/uspace1.mjs';
import * as lot671 from './uspace/lot671.mjs';
import * as twosun from './uspace/twosun.mjs';
import * as medipost from './uspace/medipost.mjs';

// Street trees along the west, south and east fronts: the clearing of a large lot takes the game's own trees away. Places are estimated.
const TREES = [...[.06, .28, .5, .72, .94].map(t => [11309 + 38 * t, 18367 + 106 * t]), ...[11372, 11392, 11412, 11441, 11466, 11491, 11541, 11566].map(x => [x, 18477.5]), ...[18383, 18404, 18428, 18450].map(z => [11601.5, z])].map(([x, z], i) => [+x.toFixed(1), z, 6 + i * 7 % 4]);

export default async function () {
  const a = createArea({ id: 'pangyo1-uspace', origin: [11450, 18410], seed: 1701 }), buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo1-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('uspace1-a', '유스페이스1 A동', 'Uspace 1, Building A', uspace.A);
  add('uspace1-b', '유스페이스1 B동', 'Uspace 1, Building B', uspace.B);
  add('lot671-1', '삼평동 업무시설 1동', 'Sampyeong-dong Offices, Block 1', lot671.first);
  add('lot671-2', '삼평동 업무시설 2동', 'Sampyeong-dong Offices, Block 2', lot671.second);
  add('lot671-3', '삼평동 업무시설 3동', 'Sampyeong-dong Offices, Block 3', lot671.third);
  add('lot671-4', '삼평동 업무시설 4동', 'Sampyeong-dong Offices, Block 4', lot671.fourth);
  add('lot671-5', '삼평동 업무시설 5동', 'Sampyeong-dong Offices, Block 5', lot671.fifth);
  add('twosun', '투썬월드빌딩', 'Twosun World Building', twosun);
  add('medipost', '메디포스트', 'Medipost', medipost);
  return saveArea(a, {
    name: '판교테크노밸리 유스페이스1', title: 'Pangyo Techno Valley, Uspace 1', buildings, trees: TREES,
    notes: 'Offices of the first Pangyo Techno Valley on mapped outlines, heights and storeys (OpenStreetMap, ODbL). The south and east walls of Medipost and Twosun World follow a photograph on Wikimedia Commons that was looked at only. Uspace 1 follows an earlier wall note (silver frames, grey blue glass); the rhythm of its frames is an estimate. The walls of the five smaller offices, all storey heights, ground levels, rear walls, roof plant and lights are estimates. No logos or tenant signs.',
  });
}
