// Geumto A-2, rental homes in the third Pangyo valley. Uses the wings and fronts of p3-a3/homes.mjs.
import { createArea, saveArea } from '../site.mjs';
import * as homes from './p3-a2/rental.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo3-a2', origin: [9550, 17340], seed: 633 });
  const buildings = [{ id: 'pangyo3-a2-homes', name: '성남금토 A-2블록 임대주택', title: 'Seongnam Geumto A-2 Rental Homes', lot: homes.lot, ...homes.build(a) }];
  return saveArea(a, {
    name: '제3판교 A-2블록', title: 'Pangyo 3rd Techno Valley, Block A-2', buildings, trees: homes.trees,
    notes: 'Under construction until early 2027, shown as finished. 633 rental homes of 23 to 44 m2 (public notices). Blocks, plans and storeys are not published: they were read from roofs and shadows in Copernicus Sentinel-2 images of autumn 2026, about 5 m and two storeys. Site edge, fronts, colours, ground levels, low buildings, garden and lights are estimated. No brand names.',
  });
}
