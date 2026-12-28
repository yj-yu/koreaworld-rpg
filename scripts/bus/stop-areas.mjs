// SGIS joins run only during baking. No polygons or global district table
// reach the client. Coordinates in municipal stop rows are decimetres.
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { REGIONS } from '../../public/app-ext/regional/access/local-cells.js';

let locate;
export function tagStopAreas(region, tile, lookup) {
  if (!REGIONS.includes(region)) return tile;
  const townAt = lookup ?? (locate ??= boundaryTowns());
  const labels = [];
  for (const row of tile.s) {
    if (![5, 6].includes(row.length) || !Number.isSafeInteger(row[0]) ||
        !Number.isSafeInteger(row[1]) || typeof row[4] !== 'string') throw Error('Invalid municipal stop');
    if (row.length === 6) {
      if (!Number.isSafeInteger(row[5]) || typeof tile.a?.[row[5]] !== 'string')
        throw Error('Unknown municipal stop extension');
      row.pop();
    }
    if (!row[4]) continue;
    const area = townAt(row[0] / 10, row[1] / 10);
    if (!area || area.startsWith('서울|')) continue;
    const label = area.slice(0, area.lastIndexOf('|'));
    if (!/^[가-힣]+\|[가-힣 ]+$/u.test(label)) throw Error('Invalid district label');
    let index = labels.indexOf(label);
    if (index < 0) index = labels.push(label) - 1;
    row.push(index);
  }
  if (labels.length) tile.a = labels;
  else delete tile.a;
  return tile;
}
