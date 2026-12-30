// Bare earth of the farms outside Seoul: the 10 m ground classes of public/korea/sg_*.bin get "bare soil" (class 9, land cover 12 in the game) inside the greenhouse parks,
//   farmyards and fish farms that scripts/bake-grounds-farms.mjs keeps. So neither a tree of the woods, nor a guessed paddy, tunnel, shed or orchard of
//   public/nature/farmland.js and public/countryside stands in them: those look for farmland. MEASURED: OpenStreetMap through Overture (ODbL).
//   ESTIMATED: that all of a small farm is bare. Of one over WHOLE hectares only the ground round what the bake puts up is.
// Mapped school grounds, courts, plazas, car parks, cemeteries and turf keep their class, points on roads, rails and buildings too. Water is never changed.
// Run it again after scripts/build-korea-school-grounds.py, and after the bake. Usage: node scripts/paint-farms-ground.mjs [--check]
import { fileURLToPath } from 'node:url';
import { unpack } from '../public/grounds/farms/format.js';
import { rows } from './lib/grounds/barriers/drawn.mjs';
import { CELL, eachPoint, paintGround } from './lib/grounds/ground-paint.mjs';
import { area, inside } from './lib/grounds/shapes.mjs';
import { readGrounds } from './lib/grounds/source.mjs';
import { inSea } from './lib/grounds/farms/waters.mjs';
import { SOIL } from './paint-construction-ground.mjs';

export const WHOLE = 4; // hectares
const ROUND = 14;       // metres of worked ground round a thing
const OVER = new Set([0, 3, 8, 10]);

/** The points 'i,j' round everything that the bake has put up */
function worked() {
  const out = new Set();
  for (const s of rows('farms', unpack)) {
    const r = s.r + ROUND;
    for (let i = Math.ceil((s.x - r) / CELL); i * CELL <= s.x + r; i++) {
      for (let j = Math.ceil((s.z - r) / CELL); j * CELL <= s.z + r; j++) if (Math.hypot(i * CELL - s.x, j * CELL - s.z) <= r) out.add(i + ',' + j);
    }
  }
  return out;
}

/** Points of the ground to paint: Map 'i,j' -> class. Only outlines with something in them count */
export function points(rings = readGrounds('farms').items.filter(i => i.kind !== 'aquaculture' || !inSea(i.points)).map(i => i.points), near = worked()) {
  const out = new Map();
  for (const ring of rings) {
    const found = [];
    let used = false;
    eachPoint(ring, 0, (i, j) => {
      if (!inside(i * CELL + .01, j * CELL + .01, ring)) return;
      const k = i + ',' + j;
      found.push(k);
      used ||= near.has(k);
    });
    if (!used) continue;
    const whole = Math.abs(area(ring)) <= WHOLE * 1e4;
    for (const k of found) if (whole || near.has(k)) out.set(k, SOIL);
  }
  return out;
}

export const paint = ({ check = false } = {}) => paintGround(points(), () => OVER, { check });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const counts = paint({ check });
  console.log(`[farms-ground] ${check ? 'still to paint' : 'painted'}`, counts);
  if (check && counts.changed) throw Error('run node scripts/paint-farms-ground.mjs');
}
