// Bare earth of the building sites outside Seoul: the 10 m ground classes of public/korea/sg_*.bin get "bare soil" (class 9, land cover 12 in the game) inside the
//   outlines that scripts/bake-grounds-construction.mjs keeps. It is seen from far, costs no triangle, no tree or crop of the game stands on it, and
//   public/props/block-yards.js lays none of its guessed car parks there. MEASURED: OpenStreetMap through Overture (ODbL). ESTIMATED: that all of a site is bare. Of a development
//   district (over WHOLE hectares) only the ground round what the bake puts up is bare: its fields and woods go on until work reaches them.
// Mapped school grounds, courts, plazas, car parks, cemeteries and golf turf keep their class, points on roads, rails and buildings too. Water is never changed.
// Run it again after scripts/build-korea-school-grounds.py, and after the bake. Usage: node scripts/paint-construction-ground.mjs [--check]
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LINES, decode } from '../public/grounds/construction/format.js';
import { TILE, decodeTile, tileName } from '../public/grounds/format.js';
import { keptRings } from './bake-grounds-construction.mjs';
import { CELL, paintGround } from './lib/grounds/ground-paint.mjs';
import { DIR } from './lib/grounds/pack.mjs';
import { area } from './lib/grounds/shapes.mjs';

export const SOIL = 9;
export const WHOLE = 10; // hectares
const ROUND = 45;        // metres of worked ground round a thing
const OVER = new Set([0, 3, 8, 10]);

/** Whole points i of a row at z that lie inside a ring: [from, to] pairs */
function* spans(ring, z) {
  const cuts = [];
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[ax, az], [bx, bz]] = [ring[i], ring[j]];
    if ((az > z) !== (bz > z)) cuts.push((bx - ax) * (z - az) / (bz - az) + ax);
  }
  cuts.sort((a, b) => a - b);
  for (let i = 0; i + 1 < cuts.length; i += 2) yield [Math.ceil(cuts[i] / CELL), Math.floor(cuts[i + 1] / CELL)];
}

/** The points 'i,j' round everything that stands on the building sites */
function worked() {
  const out = new Set();
  const list = JSON.parse(readFileSync(path.join(DIR, 'index.json'))).groups.construction;
  for (let q = 0; q < list.length; q += 2) {
    const [gx, gz] = [list[q], list[q + 1]];
    for (const row of decodeTile(readFileSync(path.join(DIR, tileName('construction', gx, gz))))) {
      const s = decode(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10);
      if (LINES.has(s.kind)) continue; // a hoarding runs round fields too
      const r = ROUND + (s.kind === 'crane' ? 0 : s.r); // the jib of a crane is above the ground
      for (let i = Math.ceil((s.x - r) / CELL); i * CELL <= s.x + r; i++) {
        for (let j = Math.ceil((s.z - r) / CELL); j * CELL <= s.z + r; j++) if (Math.hypot(i * CELL - s.x, j * CELL - s.z) <= r) out.add(i + ',' + j);
      }
    }
  }
  return out;
}

/** Points of the ground to paint: Map 'i,j' -> class */
export function points(rings = keptRings(), near = worked()) {
  const out = new Map();
  for (const ring of rings) {
    const whole = Math.abs(area(ring)) <= WHOLE * 1e4;
    const zs = ring.map(p => p[1]);
    for (let j = Math.ceil(Math.min(...zs) / CELL); j * CELL < Math.max(...zs); j++) {
      for (const [a, b] of spans(ring, j * CELL + .01)) {
        for (let i = a; i <= b; i++) if (whole || near.has(i + ',' + j)) out.set(i + ',' + j, SOIL);
      }
    }
  }
  return out;
}

export const paint = ({ check = false } = {}) => paintGround(points(), () => OVER, { check });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const counts = paint({ check });
  console.log(`[construction-ground] ${check ? 'still to paint' : 'painted'}`, counts);
  if (check && counts.changed) throw Error('run node scripts/paint-construction-ground.mjs');
}
