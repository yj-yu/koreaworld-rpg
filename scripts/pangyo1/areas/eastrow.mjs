// The row along the stream: W Square, IDIS, Wemade, Dasan, Hancom and DTC. The buildings are in eastrow/.
import { createArea, saveArea } from '../site.mjs';
import * as wsquare from './eastrow/w-square.mjs';
import * as idis from './eastrow/idis.mjs';
import * as towers from './eastrow/towers.mjs';

// Street trees and the pines before DTC. The clearing of a large lot takes the game's own trees away. Places are estimated.
const TREES = [...[18258, 18276, 18308, 18320, 18366, 18378, 18399, 18411, 18456].map(z => [11816, z]), ...[18391, 18409, 18427, 18445].map(z => [11795, z]), ...[11832, 11846, 11860].map(x => [x, 18477])].map(([x, z], i) => [x, z, 6 + i * 7 % 4]);

export default async function () {
  const a = createArea({ id: 'pangyo1-eastrow', origin: [11830, 18360], seed: 1702 }), buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo1-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('w-square', '더블유스퀘어', 'W Square', wsquare);
  add('idis', '아이디스타워', 'IDIS Tower', idis);
  add('wemade', '위메이드타워', 'Wemade Tower', towers.wemade);
  add('dasan', '다산타워', 'Dasan Tower', towers.dasan);
  add('hancom', '한컴타워', 'Hancom Tower', towers.hancom);
  add('dtc', 'DTC타워', 'DTC Tower', towers.dtc);
  return saveArea(a, {
    name: '판교테크노밸리 동쪽 타워', title: 'Pangyo Techno Valley, East Towers', buildings, trees: TREES,
    notes: 'Offices of the first Pangyo Techno Valley on mapped outlines, heights and storeys (OpenStreetMap, ODbL). The south and west sides of W Square with the filling station, of Hancom Tower and of DTC Tower follow a photograph on Wikimedia Commons that was looked at only. Dasan and Wemade repeat the walls of Hancom, whose west fronts line up with theirs in the same photograph; their other walls, IDIS Tower, north and east walls, storey heights, ground levels, roof plant and lights are estimates. No logos or tenant signs.',
  });
}
