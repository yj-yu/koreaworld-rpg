// Homes of block A-4 in the Geumto district: eleven towers with 1,150 homes, under construction and built here as finished.
import { createArea, saveArea } from '../site.mjs';
import { tower } from './p3-a4/tower.mjs';
import { towers, lots } from './p3-a4/site-plan.mjs';
import { gardens, trees } from './p3-a4/gardens.mjs';

const NAMES = {
  south: ['성남금토 A-4 아파트 남쪽 동', 'Seongnam Geumto A-4 Apartments, South'], middle: ['성남금토 A-4 아파트 가운데 동', 'Seongnam Geumto A-4 Apartments, Middle'],
  east: ['성남금토 A-4 아파트 동쪽 동', 'Seongnam Geumto A-4 Apartments, East'], north: ['성남금토 A-4 아파트 북쪽 동', 'Seongnam Geumto A-4 Apartments, North'],
};
export default async function () {
  const a = createArea({ id: 'pangyo3-a4', origin: [9395, 17700], seed: 1150 }), high = {};
  for (const t of towers) high[t.lot] = Math.max(high[t.lot] || 0, tower(a, t) - t.ground);
  gardens(a);
  return saveArea(a, {
    name: '제3판교 성남금토 A-4블록', title: 'Pangyo 3rd Techno Valley, Geumto block A-4', trees,
    buildings: Object.entries(NAMES).map(([k, [name, title]]) => ({ id: `pangyo3-a4-${k}`, name, title, lot: lots[k], h: high[k] })),
    notes: 'Public homes under construction in 2026, homes ready in November 2027, shown as finished. Eleven towers of 9 to 20 storeys and 1,150 homes are published. Positions and outlines were read from Sentinel-2 images of 2026 (Copernicus, 10 m pixels) inside the site mapped by OpenStreetMap contributors (ODbL). Estimated: storeys of each tower (from shadows), wall design and colours, entrances, gardens, community building, ground levels and lights. No brand names.',
  });
}
