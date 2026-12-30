#!/usr/bin/env node
// Finds a place for every animal of Safari World and Lost Valley and writes public/countryside/animals/safari/herd-spots.js.
//   node scripts/regional-landmarks/everland/spread-herds.mjs
// An animal walks in a circle of BREEDS[breed].roam metres round its place. That circle keeps off the roads, the waterway, the rocks, pools and fences and the other animals.
import fs from 'node:fs';
import path from 'node:path';
import { hash } from '../../../public/nature/kit.js';
import { FIELDS } from '../../../public/countryside/animals/safari/places.js';
import { SAFARI_BREEDS } from '../../../public/countryside/animals/safari/species.js';
import { groundOf, hypot, min } from './kit.mjs';
import { FRAME } from './plan.mjs';
import { clearOf } from './safari-layout.mjs';
import { fromRoad, safariRoad, valleyRoad } from './tour-routes.mjs';

const OFF = 1.2; // metres left between a nose and the edge of the road
const TRIES = 3000;
const BANK = 2; // the waterway is wider than the road
const roads = { safari: safariRoad(), valley: valleyRoad() };
const g = groundOf(...FRAME);

/** Metres that are free round a place, or less than nothing */
function room(part, x, z) {
  const line = roads[part];
  return min(fromRoad(line, x, z) - line.half - OFF - (line.wet ? BANK : 0), clearOf(x, z));
}
/** Rise of the ground per metre across a walk */
const slope = (x, z, r) => hypot(g(x + r, z) - g(x - r, z), g(x, z + r) - g(x, z - r)) / (2 * r);

export function spread() {
  const taken = [];
  return FIELDS.map(({ part, breed, n, at: [cx, cz], r, apart }, k) => {
    const { roam, reach } = SAFARI_BREEDS[breed], out = [];
    for (let i = 0; i < TRIES && out.length < n; i++) {
      const a = hash(k + 1, i, 51) * 2 * Math.PI, d = r * hash(k + 1, i, 52) ** .6, x = cx + d * Math.cos(a), z = cz + d * Math.sin(a);
      if (room(part, x, z) < roam + reach * .6 || slope(x, z, roam) > .32) continue;
      if (!out.every(([u, v]) => hypot(u - x, v - z) >= apart) || !taken.every(([u, v, w]) => hypot(u - x, v - z) >= w + roam + 1)) continue;
      out.push([+x.toFixed(1), +z.toFixed(1), +(hash(k + 1, i, 53) * 6.28).toFixed(2)]);
    }
    taken.push(...out.map(([x, z]) => [x, z, roam]));
    return out;
  });
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const spots = spread();
  fs.writeFileSync(path.join(import.meta.dirname, '../../../public/countryside/animals/safari/herd-spots.js'),
    '// Written by scripts/regional-landmarks/everland/spread-herds.mjs: [x, z, yaw] of every animal, one line for each entry of FIELDS in places.js.\n'
    + `export const SPOTS = [\n${spots.map((s, k) => `  ${JSON.stringify(s)}, // ${FIELDS[k].breed}\n`).join('')}];\n`);
  console.log(spots.map((s, k) => `${FIELDS[k].breed} ${s.length}/${FIELDS[k].n}`).join(', '));
}
