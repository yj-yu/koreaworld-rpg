// Ground of the public cemeteries: the 10 m ground classes of public/korea/sg_*.bin get "turf" (class 2, land cover 2 in the game) under the fields, lanes, car park and
//   office of public/data/country/cemeteries.json. Without it the game plants woods there: it turns every meadow of the satellite map that is steep or higher than 95 m into forest.
// Mapped school grounds, courts, plazas and car parks keep their class. Water is never changed: the game skips these classes there.
// Run it again after scripts/bake-country-cemeteries.mjs and scripts/build-korea-school-grounds.py. Usage: node scripts/paint-cemetery-ground.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { FIELD, LANE, decodeCemetery } from '../public/countryside/cemetery/format.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const [N, CELL, MACRO] = [1600, 10, 16000];
const MAGIC = 0x47534b53;
const TURF = 2;
const OVER = new Set([0, 3, 8, 10]);
const ROUND = 5; // metres of mown grass round everything, so that no tree of the edge hangs over a grave

/** Circles that cover the grounds of a cemetery: [x, z, r] */
export function groundOf(place) {
  const out = place.fields.map(([x, z]) => [x, z, FIELD + ROUND]);
  for (const lane of place.lanes) {
    for (let i = 0; i + 1 < lane.length; i++) {
      const [[ax, az], [bx, bz]] = [lane[i], lane[i + 1]];
      for (let t = 0; t <= 1; t += .125) out.push([ax + (bx - ax) * t, az + (bz - az) * t, LANE + ROUND]);
    }
  }
  if (place.stone) out.push([place.stone.x, place.stone.z, 3 + ROUND]);
  if (place.park) out.push([place.park.x, place.park.z, 10 + ROUND]);
  if (place.office && !place.office.house) out.push([place.office.x, place.office.z, 5 + ROUND]);
  return out;
}

export function paint({ check = false } = {}) {
  const { places } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/country/cemeteries.json'), 'utf8'));
  const tiles = new Map();
  let points = 0;
  let missing = 0;
  const tile = k => {
    if (!tiles.has(k)) {
      const file = path.join(ROOT, `public/korea/sg_${k}.bin`);
      const bytes = fs.existsSync(file) ? zlib.inflateRawSync(fs.readFileSync(file)) : null;
      if (bytes && (bytes.readUInt32LE(0) !== MAGIC || bytes.length !== 8 + N * N)) throw Error(file);
      tiles.set(k, { file, bytes, changed: false });
    }
    return tiles.get(k);
  };
  for (const [x, z, r] of places.flatMap(row => groundOf(decodeCemetery(row)))) {
    for (let i = Math.ceil((x - r) / CELL); i * CELL <= x + r; i++) {
      for (let j = Math.ceil((z - r) / CELL); j * CELL <= z + r; j++) {
        if (Math.hypot(i * CELL - x, j * CELL - z) > r) continue;
        const [gx, gz] = [Math.floor(i * CELL / MACRO), Math.floor(j * CELL / MACRO)];
        const t = tile(gx + '_' + gz);
        if (!t.bytes) {
          missing++;
          continue;
        }
        const o = 8 + (j - gz * N) * N + i - gx * N;
        if (!OVER.has(t.bytes[o])) continue;
        t.bytes[o] = TURF;
        t.changed = true;
        points++;
      }
    }
  }
  const changed = [...tiles.values()].filter(t => t.changed);
  if (!check) for (const t of changed) fs.writeFileSync(t.file, zlib.deflateRawSync(t.bytes, { level: 9 }));
  return { points, changed: changed.length, missing };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const { points, changed, missing } = paint({ check });
  console.log(`[cemetery-ground] ${points} points in ${changed} tiles ${check ? 'are still' : 'were'} something else, ${missing} without a tile`);
  if (check && points) throw Error('run node scripts/paint-cemetery-ground.mjs');
}
