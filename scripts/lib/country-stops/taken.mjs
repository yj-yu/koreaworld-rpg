// Ground that belongs to other things of the game which the map tiles do not know: buildings with a model of their own, and the places in the centres of the towns.
import fs from 'node:fs';
import path from 'node:path';
import { createPlaces } from '../../../public/countryside/town/places.js';
import { xz } from '../korea-cells.mjs';

const DATA = path.resolve(import.meta.dirname, '../../../public/data');
const read = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));

export function createTaken() {
  const models = read('world-static.json').heroLandmarks.map(l => [...xz(l.lon, l.lat), l.exclusionRadius || 52]);
  const towns = createPlaces(read('country/towns.json').towns);
  const own = [];
  return {
    /** Whether something else has ground within r metres */
    busy: (x, z, r) => models.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + r) || towns.near(x, z, r + 1).length > 0
      || own.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + r),
    /** Circles near a place, for a raster */
    round: (x, z, r) => [...models.filter(([a, b]) => Math.hypot(a - x, b - z) < r), ...towns.near(x, z, r).map(p => [p.x, p.z, p.r]), ...own.filter(([a, b]) => Math.hypot(a - x, b - z) < r)],
    add(x, z, r) { own.push([x, z, r]); },
  };
}
