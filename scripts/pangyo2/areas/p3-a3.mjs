// Geumto A-3, four apartment towers in the third Pangyo valley.
import { createArea, saveArea } from '../site.mjs';
import * as towers from './p3-a3/towers.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo3-a3', origin: [9640, 17630], seed: 317 });
  const buildings = [{ id: 'pangyo3-a3-homes', name: '성남금토 A-3블록 아파트', title: 'Seongnam Geumto A-3 Apartments', lot: towers.lot, ...towers.build(a) }];
  return saveArea(a, {
    name: '제3판교 A-3블록', title: 'Pangyo 3rd Techno Valley, Block A-3', buildings, trees: towers.trees,
    notes: 'Under construction until early 2027, shown as finished. Site outline mapped (OpenStreetMap, ODbL). Storeys, homes, levels and shared rooms follow the public notice of June 2024. Places and plans of the towers were read from roofs and shadows in Copernicus Sentinel-2 images of autumn 2026, about 5 m. Fronts, colours, heights, ground levels, garden and lights are estimated. No brand names.',
  });
}
