// Ground of the golf courses outside Seoul: the 10 m ground classes of public/korea/sg_*.bin inside the outlines of data/grounds/golf.json.gz and MARGIN round them, so that
//   the turf is seen from far, costs no triangle, and no tree of the game stands on it. MEASURED: OpenStreetMap through Overture (ODbL). ESTIMATED: the margin.
//   Mown (fairways, greens, tees, bunkers, ponds, ranges): class 36, which the game draws as land cover 32, lawn without trees (it reads classes from 20 on as cover + 4).
//   Rough: class 3, land cover 5, darker grass with a tree here and there. Where both lie, the mown turf wins.
// Mapped school grounds, courts, plazas, car parks and cemeteries keep their class, points on roads, rails and buildings too. Water is never changed: the game skips these classes there.
// Run it again after scripts/build-korea-school-grounds.py. Usage: node scripts/paint-golf-ground.mjs [--check]
import { fileURLToPath } from 'node:url';
import { shapes } from './bake-grounds-golf.mjs';
import { gapTo } from './lib/grounds/golf/outline.mjs';
import { CELL, eachPoint, paintGround } from './lib/grounds/ground-paint.mjs';

export const MOWN = 36;
export const ROUGH = 3;
const OVER = { [MOWN]: new Set([0, 3, 8, 10]), [ROUGH]: new Set([0, 8, 10]) };
/** Trees of the game stand up to 7 m off their point each way, 10 m in all */
export const MARGIN = { fairway: 10, green: 10, tee: 10, bunker: 10, driving_range: 0, water: 0, rough: 0 };

/** Points of the ground to paint: Map 'i,j' -> class, with x = 10 i, z = 10 j */
export function points() {
  const { by } = shapes();
  const out = new Map();
  for (const [kind, margin] of Object.entries(MARGIN)) {
    const v = kind === 'rough' ? ROUGH : MOWN;
    for (const { points: P } of by[kind]) {
      eachPoint(P, margin, (i, j) => {
        const k = i + ',' + j;
        if (!out.has(k) && gapTo(i * CELL, j * CELL, P) <= margin) out.set(k, v);
      });
    }
  }
  return out;
}

export function paint({ check = false } = {}) {
  const { counts, ...rest } = paintGround(points(), v => OVER[v], { check });
  return { mown: counts[MOWN] || 0, rough: counts[ROUGH] || 0, ...rest };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const counts = paint({ check });
  console.log(`[golf-ground] ${check ? 'still to paint' : 'painted'}`, counts);
  if (check && counts.changed) throw Error('run node scripts/paint-golf-ground.mjs');
}
