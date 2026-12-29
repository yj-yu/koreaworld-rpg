// Conservative fit, never an assertion of an exact stair location.
import { readFileSync } from 'node:fs';
import { cellKey, axis } from '../../../public/structs/overpasses/axis.js';
import { nearest, roadClear, sameCell } from './placement.mjs';
import { unobstructed } from './obstacles.mjs';
import { nearDMZ } from '../../../src/dmz-range.js';
import { crossesRoad } from '../../../public/structs/overpasses/fit.js';
import { xz, korea, cellOf } from '../korea-cells.mjs';
import { classAt, SEA } from '../beaches/cover.mjs';
import { boundaryTowns } from '../country/town-boundaries.mjs';
import { careRoads } from '../../road-furniture/care-roads.mjs';
import { inSeoul } from '../../../public/props-ext/road-furniture-core.js';
import { decodeRoadStructures } from '../../../public/lib/road-structures.js';

const dry = (x, z) => {
  const value = classAt(x, z);
  return value >= 0 && value !== 255 && value !== SEA && value !== 13;
};

function builtStructures(root) {
  const bytes = readFileSync(new URL('public/data/road-structures.bin', root));
  const dv = new DataView(decodeRoadStructures(Uint8Array.from(bytes).buffer));
  const points = [];
  for (let i = 0, n = dv.getUint32(4, true), o = 8; i < n; i++) {
    const t = dv.getUint8(o), m = dv.getUint16(o + 2, true);
    o += 4;
    for (let k = 0; k < m; k++, o += 10) {
      if (t <= 1) points.push([dv.getInt32(o, true) / 10, dv.getInt32(o + 4, true) / 10]);
    }
  }
  return points;
}

export function select(points, root) {
  const { chunks } = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root)));
  const locate = boundaryTowns(), roads = careRoads(), occupied = builtStructures(root), accepted = new Map();
  const counts = { aligned: 0, safe: 0, cell: 0, clear: 0 };
  for (const [lon, lat, length, width, , district] of points) {
    const [x, z] = xz(lon, lat);
    if (!korea(lon, lat) || inSeoul(x, z) || nearDMZ(x, z)) continue;
    const town = locate(x, z);
    if (!town?.startsWith(district + '|')) continue;
    const lines = roads(x, z);
    const row = nearest(x, z, length, width, lines);
    if (!row || chunks[row[0] + ',' + row[1]]) continue;
    counts.aligned++;
    if (!roadClear(row, lines)) continue;
    counts.safe++;
    if (!sameCell(row, dry)) continue;
    counts.cell++;
    const key = cellKey(row[0], row[1]);
    const { a, b } = axis(row);
    if (locate(a, b) !== town) continue;
    if (accepted.has(key) || occupied.some(([u, v]) => Math.abs(u - a) < 100 && Math.hypot(u - a, v - b) < 100)) continue;
    if (!unobstructed(row)) continue;
    const ways = cellOf(row[0], row[1]).r.map(([hw, P, c, b]) => ({
      c, b, w: hw * 2, pts: Array.from({ length: P.length / 2 }, (_, i) => [P[2 * i], P[2 * i + 1]])
    }));
    if (!crossesRoad(row, ways)) continue;
    counts.clear++;
    accepted.set(key, row);
    occupied.push([a, b]);
  }
  return { counts, rows: [...accepted.keys()].sort((a, b) => a - b).map(k => accepted.get(k)) };
}
