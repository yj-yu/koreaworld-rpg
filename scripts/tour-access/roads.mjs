import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CHUNK_SIZE, REGIONAL_UNDERPASS, REGIONAL_VIADUCT, RFLAG_BRIDGE } from '../../src/chunk-decode.js';
import { readPacks } from '../lib/regional-packs.mjs';

const dir = resolve(import.meta.dirname, '../../public/korea');
const { rTiles } = JSON.parse(readFileSync(join(dir, '../data/korea-atlas.json')));
const listed = new Set();
for (let i = 0; i < rTiles.length; i += 2) listed.add(rTiles[i] + ',' + rTiles[i + 1]);

// Keep only a few decoded 16 km packs across successive calls. The atlas,
// not the contents of a contributor's local directory, defines coverage.
const packs = new Map();
function roadsAt(tx, tz) {
  const gx = tx >> 5, gz = tz >> 5, key = gx + ',' + gz;
  if (!listed.has(key)) return [];
  const pack = packs.get(key) ?? readPacks(dir, [gx, gz]);
  packs.delete(key);
  packs.set(key, pack);
  if (packs.size > 6) packs.delete(packs.keys().next().value);
  return pack.get(tx + ',' + tz)?.roads ?? [];
}

export function* nearbyRoads(x, z, radius) {
  const chunk = m => Math.floor(m / CHUNK_SIZE);
  for (let tx = chunk(x - radius); tx <= chunk(x + radius); tx++)
    for (let tz = chunk(z - radius); tz <= chunk(z + radius); tz++)
      yield* roadsAt(tx, tz);
}

// Only ordinary, at-grade address roads. Routed carriageways also carry
// the viaduct bit. Never count a ramp or overpass above a stop as access.
const excluded = REGIONAL_UNDERPASS | REGIONAL_VIADUCT | RFLAG_BRIDGE;
export function* approaches(x, z, radius, roads) {
  for (const { c, fl, pts } of roads) {
    if (c < 2 || c > 5 || fl & excluded) continue;
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const ax = pts[i], az = pts[i + 1];
      const dx = pts[i + 2] - ax, dz = pts[i + 3] - az;
      const len2 = dx * dx + dz * dz;
      if (!len2) continue;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / len2));
      const px = ax + t * dx, pz = az + t * dz;
      const distanceM = Math.hypot(px - x, pz - z);
      if (distanceM < radius) yield { px, pz, distanceM, roadClass: c };
    }
  }
}
