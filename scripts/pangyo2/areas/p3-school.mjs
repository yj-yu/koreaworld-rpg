// Geumto elementary school in the Geumto district, under construction and built here as finished.
import { createArea, saveArea } from '../site.mjs';
import * as school from './p3-school/geumto-school.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo3-school', origin: [9190, 17718], seed: 2027 });
  return saveArea(a, {
    name: '제3판교 금토초등학교', title: 'Pangyo 3rd Techno Valley, Geumto Elementary School', trees: school.trees,
    buildings: [{ id: 'pangyo3-geumto-school', name: '금토초등학교', title: 'Geumto Elementary School', lot: school.lot, ...school.build(a) }],
    notes: 'School under construction in 2026, due to open in March 2027, shown as finished. The site is mapped by OpenStreetMap contributors (ODbL). The blocks were read from Sentinel-2 images of 2026 (Copernicus, 10 m pixels). Estimated: storeys, wall design and colours, use of each wing, sports field, ground levels and lights. No name sign or emblem.',
  });
}
