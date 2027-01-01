// Signs per province, for the bake report and the coverage test. The repository has no boundary polygons: the province is
// the estimate of scripts/lib/power-plants-province.mjs (nearest dong point, else nearest city or county), so rows near a
// border can fall on the wrong side.
import fs from 'node:fs';
import path from 'node:path';
import { createAssigner, SIDO } from '../power-plants-province.mjs';

export function provinceOf(root, origin) {
  const read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
  const assign = createAssigner(read('public/data/kr-dong-points.json'), read('public/data/gov/korea-gov.json').units);
  return (x, z) => SIDO[assign({ lat: origin.lat - z / origin.kz, lon: origin.lon + x / origin.kx }).sido];
}

// shields: rows with x, z, id. boards: rows with x, z, name, km
export function provinceReport(root, origin, shields, boards) {
  const of = provinceOf(root, origin), rows = Object.fromEntries(SIDO.map(s => [s, { expressway: 0, national: 0, provincial: 0, exitBoards: 0, advanceBoards: 0, directionBoards: 0 }]));
  const kind = { e: 'expressway', n: 'national', p: 'provincial' };
  for (const r of shields) rows[of(r.x, r.z)][kind[r.id[0]]]++;
  for (const b of boards) rows[of(b.x, b.z)][b.km ? 'advanceBoards' : b.name ? 'exitBoards' : 'directionBoards']++;
  return rows;
}
