// The ground under the rides outside Seoul: the 10 m ground classes of public/korea/sg_*.bin get "paved yard" (class 4) round the rides and pools of a park, and "bare soil"
//   (class 9, land cover 12 in the game) along luge tracks, coasters, slides and sledge slopes, so that no tree of the woods stands in them.
//   MEASURED: where the tracks and mapped pools are (OpenStreetMap through Overture, ODbL). ESTIMATED: how far the ground beside them is cleared.
// Mapped school grounds, courts, plazas, car parks and the ground of other groups keep their class, points on roads, rails and buildings too. Water is never changed.
// Run it again after scripts/build-korea-school-grounds.py, and after the bake. Usage: node scripts/paint-rides-ground.mjs [--check]
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TILE, decodeTile, tileName } from '../public/grounds/format.js';
import { boxOf, unpack } from '../public/grounds/rides/format.js';
import { CELL, eachPoint, paintGround } from './lib/grounds/ground-paint.mjs';
import { DIR } from './lib/grounds/pack.mjs';
import { fromSegment, inside, placer } from './lib/grounds/shapes.mjs';

export const [YARD, SOIL] = [4, 9];
const OVER = { [YARD]: new Set([0, 3, 8, 10]), [SOIL]: new Set([0, 3, 8, 10]) };
const BESIDE = { chute: 7, ice: 7, track: 6, slide: 3 }; // metres to both sides of a line
const ROUND = 5; // and round a ride or pool
const EARTH = new Set(['slope', 'carpet']);

/** Points of the ground to paint: Map 'i,j' -> class. What is paved goes over what is only cleared */
export function points(sites) {
  const out = new Map();
  const put = (i, j, c) => {
    const k = i + ',' + j;
    if (out.get(k) !== YARD) out.set(k, c);
  };
  for (const s of sites) {
    if (BESIDE[s.kind]) {
      const P = s.points.map(p => [p.x, p.z]);
      eachPoint(P, BESIDE[s.kind], (i, j) => {
        if (P.some((p, k) => k && fromSegment(i * CELL, j * CELL, P[k - 1], p) < BESIDE[s.kind])) put(i, j, SOIL);
      });
      continue;
    }
    const [w, d] = s.points ? [0, 0] : boxOf(s);
    const at = placer({ x: s.x, z: s.z, yaw: s.yaw });
    const ring = s.points ? s.points.map(p => [p.x, p.z]) : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(a * w / 2, b * d / 2));
    eachPoint(ring, ROUND, (i, j) => {
      const [x, z] = [i * CELL, j * CELL];
      if (inside(x, z, ring) || ring.some((p, k) => fromSegment(x, z, ring.at(k - 1), p) < ROUND)) put(i, j, EARTH.has(s.kind) ? SOIL : YARD);
    });
  }
  return out;
}

export function sites() {
  const list = JSON.parse(readFileSync(path.join(DIR, 'index.json'))).groups.rides;
  const out = [];
  for (let q = 0; q < list.length; q += 2) {
    const [gx, gz] = [list[q], list[q + 1]];
    for (const row of decodeTile(readFileSync(path.join(DIR, tileName('rides', gx, gz))))) out.push(unpack(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10));
  }
  return out;
}

export const paint = ({ check = false } = {}) => paintGround(points(sites()), c => OVER[c], { check });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const counts = paint({ check });
  console.log(`[rides-ground] ${check ? 'still to paint' : 'painted'}`, counts);
  if (check && counts.changed) throw Error('run node scripts/paint-rides-ground.mjs');
}
