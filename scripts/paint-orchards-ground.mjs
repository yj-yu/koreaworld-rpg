// Grass under the mapped orchards and meadows outside Seoul: the 10 m ground classes of public/korea/sg_*.bin get class 36, which the game draws as land cover 32, lawn without
//   trees (see scripts/paint-golf-ground.mjs). It is seen from far, costs no triangle, and no tree of the woods stands there. Because it is no farmland any more, the guessed
//   orchards, greenhouses and paddies of public/nature/farmland.js, the groves of jeju-fields.js and the crops of public/countryside/paddy and dryfield give way to what is mapped.
//   MEASURED: OpenStreetMap through Overture (ODbL). ESTIMATED: that orchards are kept in grass, as is usual, and the MARGIN in woods.
// Wetland, bare sand and water in a meadow keep what the satellites saw. Every class of another painter stays, points on roads, rails and buildings too. Tea is left as it is.
// Run it last, and again after scripts/build-korea-school-grounds.py. Usage: node scripts/paint-orchards-ground.mjs [--check]
import { fileURLToPath } from 'node:url';
import { chosen } from './bake-grounds-orchards.mjs';
import { CELL, eachPoint, paintGround } from './lib/grounds/ground-paint.mjs';
import { fromSegment, inside } from './lib/grounds/shapes.mjs';
import { lcAt } from './lib/korea-landcover.mjs';

export const GRASS = 36;
/** Trees of the game stand up to 7 m off their point each way: woods are cut back a little round an orchard, too */
export const MARGIN = 7;
const OVER = new Set([0, 8, 10]);
const WOOD = 1;
const KEEP = new Set([10, 12, 13]); // wetland, bare, water

/** Points of the ground to paint: Map 'i,j' -> class. all: [{ kind, points }] */
export function points(all = chosen().kept) {
  const out = new Map();
  for (const { kind, points: P } of all) {
    eachPoint(P, kind === 'orchard' ? MARGIN : 0, (i, j) => {
      const k = i + ',' + j;
      if (out.has(k)) return;
      const [x, z] = [i * CELL, j * CELL];
      const cover = lcAt(x, z);
      if (inside(x, z, P) ? kind === 'orchard' || !KEEP.has(cover) : cover === WOOD && P.some((p, q) => fromSegment(x, z, P.at(q - 1), p) <= MARGIN)) out.set(k, GRASS);
    });
  }
  return out;
}

export const paint = ({ check = false, all } = {}) => paintGround(points(all), () => OVER, { check });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const counts = paint({ check });
  console.log(`[orchards-ground] ${check ? 'still to paint' : 'painted'}`, counts);
  if (check && counts.changed) throw Error('run node scripts/paint-orchards-ground.mjs');
}
