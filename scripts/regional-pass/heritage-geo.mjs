// Geometry checks run during the offline bake. No raster reader reaches a phone.
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { toWorld } from '../heritage-kr/ground.mjs';

const root = new URL('../../public/korea/', import.meta.url);
const SIDE = 400, CELL = 40;
const stride = SIDE * CELL;
const HEADER = 8;
const WATER = 13;

export function tileAddress(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) throw Error('Invalid world position');
  // Negative coordinates use floor, including the first cell west of zero.
  const tx = Math.floor(x / stride), tz = Math.floor(z / stride);
  const col = Math.floor(x / CELL) - SIDE * tx;
  const row = Math.floor(z / CELL) - SIDE * tz;
  return { file: 'lc_' + tx + '_' + tz + '.bin', index: row * SIDE + col };
}

export function decodeLand(compressed) {
  const raw = inflateRawSync(compressed);
  if (raw.length < HEADER + SIDE * SIDE || raw.readUInt32LE(0) !== 0x434c4b53 ||
      raw.readUInt16LE(4) !== SIDE || raw.readUInt16LE(6) !== CELL) {
    throw Error('Unexpected land-cover tile format');
  }
  return raw.subarray(HEADER, HEADER + SIDE * SIDE);
}

export function landReader(read = file => readFileSync(new URL(file, root))) {
  const cache = new Map();
  return (x, z) => {
    const { file, index } = tileAddress(x, z);
    let tile = cache.get(file);
    if (!tile) {
      tile = decodeLand(read(file));
      if (cache.size >= 8) cache.delete(cache.keys().next().value);
      cache.set(file, tile);
    }
    return tile[index] !== WATER;
  };
}

export function meters(a, b) {
  const rad = Math.PI / 180;
  const lat = (b.lat - a.lat) * rad;
  const lon = (b.lon - a.lon) * rad;
  const h = Math.sin(lat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(lon / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function project(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) ||
      lat < 33 || lat > 38.7 || lon < 124.5 || lon > 132) {
    throw Error('Coordinates outside the southern Korean map: ' + lat + ', ' + lon);
  }
  const [x, z] = toWorld(lat, lon);
  return { lat, lon, x, z };
}

// This measures only an indicative gap on the chord between game checkpoints.
// It is not evidence of a bridge, a public road or a walking path.
export function waterGap(a, b, dry) {
  const length = Math.hypot(b.x - a.x, b.z - a.z);
  const count = Math.max(1, Math.ceil(length / (CELL / 2)));
  let run = 0, longest = 0;
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const x = a.x + (b.x - a.x) * t;
    const z = a.z + (b.z - a.z) * t;
    run = dry(x, z) ? 0 : run + 1;
    longest = Math.max(longest, run);
  }
  return longest * length / count;
}

// The game awards a visit inside a projected 120 m circle. Test projected
// separation, not just spherical distance. Adjacent and nonadjacent stops matter.
export function inspectLegs(points, dry, reach) {
  const legs = [];
  for (const [index, p] of points.entries()) {
    if (!dry(p.x, p.z)) throw Error('Destination in water: ' + p.name);
    for (let j = 0; j < index; j++) {
      const q = points[j];
      if (Math.hypot(p.x - q.x, p.z - q.z) <= 2 * reach + CELL) {
        throw Error('Visit circles too close: ' + p.name + ' / ' + q.name);
      }
    }
    if (!index) continue;
    const from = points[index - 1];
    const length = meters(from, p);
    if (length > 10000) throw Error('Long leg to ' + p.name + ': ' + Math.round(length));
    const water = waterGap(from, p, dry);
    if (water > 800) throw Error('Long water crossing to ' + p.name + ': ' + Math.round(water));
    legs.push({ length, water });
  }
  return legs;
}
