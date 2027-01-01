// The planned Pangyo 3rd Techno Valley, lots 1-1 to 1-3 and 2: five blocks on one deck level, joined by two footbridges.
// Work is to start in late 2027. Plan and walls follow the bird's-eye view, see p3/parts.mjs and README.md.
import { createArea, saveArea } from '../site.mjs';
import * as north from './p3/north.mjs';
import * as west from './p3/west.mjs';
import * as lot2 from './p3/lot2.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo3-core', origin: [9500, 17110], seed: 3101 }), parts = [north, west, lot2].map(p => p.build(a));
  return saveArea(a, {
    name: '제3판교테크노밸리', title: 'Pangyo 3rd Techno Valley', buildings: parts.flatMap(p => p.buildings), trees: parts.flatMap(p => p.trees),
    notes: 'Planned buildings, work is to start in late 2027 and end in 2031. Published: storeys above ground (up to 10 on lots 1-1 to 1-3, 12 on lot 2), offices, shops and about 1,000 dormitory rooms. Read from one published bird\'s-eye view, looked at but not copied, and therefore estimates: which block carries which lot number and use, position (20 to 30 m), plans, storey heights, the two lower blocks, levels, terraces and lights. No logos or tenant signs.',
  });
}
