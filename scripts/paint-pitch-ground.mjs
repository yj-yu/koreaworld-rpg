// Ground of the pitches, tracks and playgrounds outside Seoul: the 10 m ground classes of public/korea/sg_*.bin under them, so that no tree of the woods stands
//   on a court and the ground beside it fits. MEASURED: outlines (OpenStreetMap through Overture, ODbL). ESTIMATED: the margin and, where the map names none, the surface.
//   Under a surface: dirt 1, turf 2, paved 4. Round it, where woods or grass lie by the land cover: 36, mown grass without trees (see paint-golf-ground.mjs).
// Only wood, lawn, plants and unclassed ground give way. What the satellite saw as dirt, turf or paving stays. Water is never changed: the game skips these classes there.
// Run it again after scripts/build-korea-school-grounds.py and paint-golf-ground.mjs. Usage: node scripts/paint-pitch-ground.mjs [--check]
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TILE, decodeTile, tileName } from '../public/grounds/format.js';
import { decodePitch } from '../public/grounds/pitches/format.js';
import { outlineOf } from '../public/grounds/pitches/taken.js';
import { decodePlayground } from '../public/grounds/playgrounds/format.js';
import { CELL, eachPoint, paintGround } from './lib/grounds/ground-paint.mjs';
import { DIR } from './lib/grounds/pack.mjs';
import { lcAt } from './lib/korea-landcover.mjs';
import { fromSegment, inside } from './lib/grounds/shapes.mjs';

export const [DIRT, TURF, PAVED, MOWN] = [1, 2, 4, 36];
const UNDER = { dirt: DIRT, sand: DIRT, turf: TURF, grass: MOWN, hard: PAVED, urethane: PAVED };
/** Trees of the game stand up to 7 m off their point each way, 10 m in all */
export const MARGIN = 10;
const [OVER, GREEN, NONE] = [new Set([0, 3, 8, 10]), new Set([3, 10]), new Set()];
const [WOOD, GRASS] = [1, 2]; // land cover

const pairs = flat => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);

function rows(group, decode) {
  const list = JSON.parse(readFileSync(path.join(DIR, 'index.json'))).groups[group];
  return pairs(list).flatMap(([gx, gz]) => decodeTile(readFileSync(path.join(DIR, tileName(group, gx, gz))))
    .map(row => decode(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10)));
}

/** [{ ring, under }]: under is the class below the surface */
export const places = () => [
  ...rows('pitches', decodePitch).map(p => ({ ring: pairs(outlineOf(p)), under: p.kind === 'track' ? MOWN : UNDER[p.surface] || PAVED })),
  ...rows('playgrounds', decodePlayground).map(p => ({ ring: p.ring, under: p.sand ? DIRT : PAVED })),
];

/** Points of the ground to paint: { classes: Map 'i,j' -> class, round: Set of those that lie beside a surface only } */
export function points(all = places()) {
  const classes = new Map();
  const round = new Set();
  for (const { ring, under } of all) {
    eachPoint(ring, MARGIN, (i, j) => {
      const [x, z] = [i * CELL, j * CELL];
      const k = i + ',' + j;
      if (inside(x, z, ring)) {
        classes.set(k, under);
        round.delete(k);
      } else if (!classes.has(k) && ring.some((p, q) => fromSegment(x, z, ring.at(q - 1), p) <= MARGIN)) {
        classes.set(k, MOWN);
        round.add(k);
      }
    });
  }
  return { classes, round };
}

/** Paved ground, fields and bare soil round a court keep what they are: only woods and grass are cut back there */
function mayCut(i, j) {
  const cover = lcAt(i * CELL, j * CELL);
  return cover === WOOD || cover === GRASS ? OVER : cover === 0 ? GREEN : NONE;
}

export function paint({ check = false } = {}) {
  const { classes, round } = points();
  return paintGround(classes, (v, i, j) => (round.has(i + ',' + j) ? mayCut(i, j) : OVER), { check });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const counts = paint({ check });
  console.log(`[pitch-ground] ${check ? 'still to paint' : 'painted'}`, counts);
  if (check && counts.changed) throw Error('run node scripts/paint-pitch-ground.mjs');
}
