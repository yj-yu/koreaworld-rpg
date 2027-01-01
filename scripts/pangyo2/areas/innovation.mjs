// Pangyo Innovation Lab at the west end of the district, an area of its own because it stands 900 m from the rest of the south area.
import { createArea, saveArea } from '../site.mjs';
import * as lab from './innovation/innovation-lab.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo2-innovation', origin: [9475, 17828], seed: 807 });
  const buildings = [{ id: 'pangyo2-innovation-lab', name: '판교 이노베이션랩', title: 'Pangyo Innovation Lab', lot: lab.lot, ...lab.build(a) }];
  return saveArea(a, {
    name: '제2판교 이노베이션랩', title: 'Pangyo 2nd Techno Valley, Innovation Lab', buildings,
    notes: 'Office tower and public housing on mapped outlines (OpenStreetMap contributors, Overture Maps, ODbL). Facades follow published renderings, looked at but not copied: the finished building may differ. Storeys of the tower are published, those of the housing block are counted on the renderings. Storey heights, ground levels, rear walls and lights are estimated. No logos or tenant signs.',
  });
}
