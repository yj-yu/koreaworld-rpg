// A point identifies a facility. Place a pedestrian reminder by its nearest
// local street, not a legal speed restriction or the end of a protected zone.
import { readFileSync } from 'node:fs';
import { nearDMZ } from '../../src/dmz-range.js';
import { xz, korea, segD } from '../lib/korea-cells.mjs';
import { classAt, SEA } from '../lib/beaches/cover.mjs';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { careRoads } from './care-roads.mjs';
import { inSeoul } from '../../public/props-ext/road-furniture-core.js';

const dry = (x, z) => {
  const c = classAt(x, z);
  return c >= 0 && c !== SEA && c !== 13 && c !== 255;
};
const { chunks } = JSON.parse(readFileSync(new URL('../../public/chunks/manifest.json', import.meta.url)));
const local = (x, z) => !inSeoul(x, z) && !nearDMZ(x, z) && !chunks[Math.floor(x / 500) + ',' + Math.floor(z / 500)];

// Keep straight sections with room either side of the point. A segment that
// ends nearby can be a driveway even if no intersection node was mapped.
export function alignCare(x, z, lines) {
  let best;
  for (const { ax, az, bx, bz, c, bridge, half, walkable } of lines) {
    if (!walkable || bridge || c < 3 || c > 4 || !(half >= 2 && half <= 7)) continue;
    const length = Math.hypot(bx - ax, bz - az);
    if (length < 22) continue;
    let u = (bx - ax) / length, v = (bz - az) / length;
    const t = Math.max(10, Math.min(length - 10, (x - ax) * u + (z - az) * v));
    const a = ax + u * t, b = az + v * t, distance = Math.hypot(a - x, b - z);
    if (distance > 45 || distance >= (best?.distance ?? Infinity)) continue;
    if (lines.some(r => {
      if (segD(a, b, r.ax, r.az, r.bx, r.bz) > 12 + r.half) return false;
      const dx = r.bx - r.ax, dz = r.bz - r.az;
      return r.bridge || r.c < 2 || Math.abs(dx * v - dz * u) > .28 * Math.hypot(dx, dz);
    })) continue;
    // Travel direction whose right kerb is on the facility side.
    if ((z - b) * u - (x - a) * v < 0) { u = -u; v = -v; }
    best = { a, b, u, v, half, distance };
  }
  return best;
}

export function pedestrianSites(points, existing) {
  const roads = careRoads(), townAt = boundaryTowns(), occupied = Object.values(existing).flat(), placed = [];
  const byDistrict = new Map();
  const close = (a, b, r) => ([x, z]) => Math.abs(x - a) < r && (x - a) ** 2 + (z - b) ** 2 < r * r;
  for (const [lon, lat, district] of points) {
    const [x, z] = xz(lon, lat);
    if (!korea(lon, lat) || !local(x, z)) continue;
    const town = townAt(x, z);
    if (!town || !town.startsWith(district + '|')) continue;
    const road = alignCare(x, z, roads(x, z));
    if (!road) continue;
    const { a, b, u, v, half } = road;
    if (!local(a, b) || townAt(a, b) !== town || !dry(a, b) || !dry(a - v * (half + 1), b + u * (half + 1))) continue;
    if (occupied.some(close(a, b, 18)) || placed.some(close(a, b, 100))) continue;
    placed.push([a, b, Math.round(Math.atan2(v, u) * 128 / Math.PI) & 255]);
    byDistrict.set(district, (byDistrict.get(district) || 0) + 1);
  }
  return { placed, byDistrict };
}

export function releaseCare(existing) {
  const source = JSON.parse(readFileSync(new URL('../../data/road-furniture/care.json', import.meta.url)));
  if (source.source !== 'https://www.data.go.kr/data/15034532/standard.do' || source.points.length > source.rows) {
    throw Error('Unexpected public pedestrian protection release');
  }
  const { placed, byDistrict } = pedestrianSites(source.points, existing);
  const counties = [...byDistrict].filter(([district]) => district.endsWith('군'));
  console.log('[pedestrian protection]', placed.length, 'sites in', byDistrict.size,
    'districts, including', counties.reduce((n, [, count]) => n + count, 0), 'sites in', counties.length, 'counties');
  return placed;
}
