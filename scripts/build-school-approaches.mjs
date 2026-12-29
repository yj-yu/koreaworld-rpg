// A listed facility is a point. Estimate one nearby road section,
// keeping the original school ground rectangles and their IDs intact.
import { readFileSync, writeFileSync } from 'node:fs';
import { nearDMZ } from '../src/dmz-range.js';
import { xz, korea, seoulChunk } from './lib/korea-cells.mjs';
import { roadsRound } from './lib/country/ground.mjs';
import { classAt, SEA } from './lib/beaches/cover.mjs';
import { boundaryTowns } from './lib/country/town-boundaries.mjs';
import { decodeZones } from '../public/lib/school-zones.js';

const points = new URL('../data/places/school-approaches.json', import.meta.url);
const target = new URL('../public/data/school-zones-korea.bin', import.meta.url);
const dry = (x, z) => {
  const c = classAt(x, z);
  return c >= 0 && c !== SEA && c !== 13 && c !== 255;
};

export function approach(x, z, town, locate) {
  let best;
  for (const { ax, az, bx, bz, c, bridge, half } of roadsRound(x, z, 75)) {
    if (bridge || c < 3 || c > 4 || !(half > 0 && half < 8)) continue;
    const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
    if (length < 10) continue;
    const u = dx / length, v = dz / length;
    const along = Math.max(0, Math.min(length, (x - ax) * u + (z - az) * v));
    const a = Math.round((ax + u * along) * 10) / 10;
    const b = Math.round((az + v * along) * 10) / 10;
    const distance = Math.hypot(x - a, z - b);
    if (distance > 75 || (best && distance >= best.distance)) continue;
    if (![-40, 0, 40].every(offset => {
      const px = a + u * offset, pz = b + v * offset;
      return dry(px, pz) && !seoulChunk(Math.floor(px / 500), Math.floor(pz / 500));
    })) continue;
    if (locate(a, b) !== town) continue;
    best = { a, b, angle: Math.round(Math.atan2(v, u) * 18000 / Math.PI), distance };
  }
  return best;
}

export function supplement(base) {
  const source = JSON.parse(readFileSync(points));
  const locate = boundaryTowns();
  const existing = decodeZones(Uint8Array.from(base).buffer);
  const seoul = JSON.parse(readFileSync(new URL('../public/data/school-zones.json', import.meta.url)));
  const reserved = existing.concat(seoul).map(([x, z, , , a, b]) => [x, z, Math.hypot(a, b)]);
  const clear = (x, z, r) => !reserved.some(([a, b, size]) =>
    Math.abs(a - x) < size + r && (a - x) ** 2 + (b - z) ** 2 < (size + r) ** 2);
  const rows = [], districts = new Set(), counties = new Set();
  let countyRows = 0;
  for (const [lon, lat, district] of source.points) {
    if (!korea(lon, lat)) continue;
    const [x, z] = xz(lon, lat);
    if (nearDMZ(x, z) || seoulChunk(Math.floor(x / 500), Math.floor(z / 500)) || !clear(x, z, 10)) continue;
    const town = locate(x, z);
    if (!town) continue;
    const [p, d] = town.split('|');
    if (district !== p + '|' + d) continue;
    const site = approach(x, z, town, locate);
    if (!site || !clear(site.a, site.b, 45)) continue;
    rows.push(site);
    reserved.push([site.a, site.b, 45]);
    districts.add(p + ' ' + d);
    if (d.endsWith('군')) {
      counties.add(p + ' ' + d);
      countyRows++;
    }
  }
  const tail = Buffer.alloc(8 + rows.length * 14);
  tail.write('KSA1');
  tail.writeUInt32LE(rows.length, 4);
  rows.forEach(({ a, b, angle }, i) => {
    const o = 8 + i * 14;
    tail.writeInt32LE(Math.round(a * 10), o);
    tail.writeInt32LE(Math.round(b * 10), o + 4);
    tail.writeInt16LE(angle, o + 8);
    tail.writeUInt16LE(400, o + 10);
    tail.writeUInt16LE(150, o + 12);
  });
  console.log({ additions: rows.length, districts: districts.size, counties: counties.size, countyRows });
  return Buffer.concat([base, tail]);
}

if (import.meta.main) {
  const file = readFileSync(target);
  const end = 8 + file.readUInt32LE(4) * 14;
  if (file.toString('ascii', 0, 4) !== 'KSZ1' || file.length < end ||
      (file.length !== end && file.toString('ascii', end, end + 4) !== 'KSA1'))
    throw Error('Unknown school zone data');
  const next = supplement(file.subarray(0, end));
  if (process.argv.includes('--check')) {
    if (!file.equals(next)) throw Error('School approaches changed');
  } else writeFileSync(target, next);
}
