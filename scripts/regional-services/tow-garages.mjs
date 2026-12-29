// node scripts/regional-services/tow-garages.mjs [--check]
// SEMAS signs selected by travel-signs.mjs. The nearest road location
// is an estimated drop-off for the game, never a verified shop entrance.
import { readFileSync, writeFileSync } from 'node:fs';
import { roadsRound } from '../lib/country/ground.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';

const root = new URL('../../public/', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const target = new URL('jobs/tow-garages.bin', root);

// Each point refers to a ground-level, two-vehicle-width local road.
// Keep the road centre within 25 metres of the classified sign. The
// runtime checks the actual truck's directed graph before using it.
export function projectGarage(x, z, roads, ground = groundAt) {
  let best;
  for (const r of roads) {
    if (r.c < 2 || r.c > 4 || r.half < 2.5 || r.bridge || r.d + r.half > 25) continue;
    const dx = r.bx - r.ax, dz = r.bz - r.az, length = dx * dx + dz * dz;
    if (length < 4 || r.d >= (best?.d ?? Infinity)) continue;
    const t = Math.max(0, Math.min(1, ((x - r.ax) * dx + (z - r.az) * dz) / length));
    const u = Math.round(r.ax + t * dx), v = Math.round(r.az + t * dz);
    if (Math.hypot(u - x, v - z) > 25 || ground(u, v).some(c => c === 13 || c === 255)) continue;
    best = { x: u, z: v, d: r.d };
  }
  return best;
}

export function* sites() {
  const index = read('app-ext/regional-index.json'), seen = new Set();
  for (const box of index.nearby.garage) {
    const hash = box.at(-1);
    if (!/^[a-f0-9]{20}$/.test(hash)) throw Error('Invalid regional page');
    for (const [name, x, z, kind, area] of read('korea/regional-pages/' + hash + '.json')) {
      if (kind !== 'garage' || !index.areas[area] || index.areas[area].startsWith('서울 ') ||
          !Number.isSafeInteger(x) || !Number.isSafeInteger(z)) throw Error('Invalid regional garage');
      const p = projectGarage(x, z, roadsRound(x, z, 25));
      if (!p) continue;
      const key = p.x + ',' + p.z;
      if (seen.has(key)) continue;
      seen.add(key);
      yield { x: p.x, z: p.z, name, area: index.areas[area] };
    }
  }
}

export function pack(points) {
  const buffer = Buffer.alloc(8 + 8 * points.length);
  buffer.write('TOW1');
  buffer.writeUInt32LE(points.length, 4);
  points.forEach(({ x, z }, i) => {
    buffer.writeInt32LE(x, 8 + i * 8);
    buffer.writeInt32LE(z, 12 + i * 8);
  });
  return buffer;
}

if (process.argv[1] && import.meta.filename === process.argv[1]) {
  const points = [...sites()], payload = pack(points);
  if (process.argv.includes('--check')) {
    if (!readFileSync(target).equals(payload)) throw Error('Rebuild with node scripts/regional-services/tow-garages.mjs');
  } else writeFileSync(target, payload);
  console.log('Mapped tow destinations', points.length, new Set(points.map(p => p.area)).size, 'districts', payload.length, 'bytes');
}
