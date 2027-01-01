// Buildings round Geumto-ro 40beon-gil, west of the Gyeongbu Expressway. One file a building in west/. The offices farther west are in west-park.mjs.
import { createArea, saveArea } from '../site.mjs';
import * as withTower from './west/with-tower.mjs';
import * as kt from './west/kt.mjs';
import * as semiflex from './west/semiflex.mjs';
import * as bcworld from './west/bcworld.mjs';
import * as pixelplus from './west/pixelplus.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo2-west', origin: [9950, 17670], seed: 4026 });
  const buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo2-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('with-tower', '위든타워', 'With Tower', withTower);
  add('kt', 'KT 판교빌딩', 'KT Pangyo Building', kt);
  add('semiflex', '세미플렉스타워', 'Semiflex Tower', semiflex);
  add('bcworld', '비씨월드제약 본사', 'BC World Pharm Headquarters', bcworld);
  add('pixelplus', '픽셀플러스', 'Pixelplus', pixelplus);
  return saveArea(a, {
    name: '제2판교 금토로40번길', title: 'Pangyo 2nd Techno Valley, Geumto-ro 40beon-gil', buildings,
    notes: 'Offices of the Pangyo 2nd Techno Valley west of the expressway, on mapped outlines (OpenStreetMap, ODbL). Storey counts are published. Facades follow published photographs and one rendering, looked at but not copied. Storey heights, ground levels, roof machines and lights are estimated. No logos or tenant signs.',
  });
}
