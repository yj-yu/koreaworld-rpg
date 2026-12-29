import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { crossingIndex, crossingSlot } from '../../../src/crossing-data.js';
import { nearDMZ } from '../../../src/dmz-range.js';
import { inSeoul } from '../../../public/props-ext/road-furniture-core.js';
import { decodeCrossings } from '../../../public/structs/rail-bank/codec.js';
import { careRoads } from '../../road-furniture/care-roads.mjs';
import { xz } from '../korea-cells.mjs';
import { boundaryTowns } from '../country/town-boundaries.mjs';
import { classAt, SEA } from '../beaches/cover.mjs';
import { fit, clearLandings } from './fit.mjs';

const floor = Math.floor;
const cell = x => floor(x / 500);
const pack = (tx, tz) => 'xw_' + (tx >> 5) + '_' + (tz >> 5) + '.bin';

export function nearbyMarks(files) {
  const cache = new Map();
  function marks(tx, tz) {
    const key = pack(tx, tz);
    if (!files.has(key)) return [];
    if (!cache.has(key)) {
      if (cache.size >= 32) cache.delete(cache.keys().next().value);
      cache.set(key, crossingIndex(inflateRawSync(files.get(key))));
    }
    return crossingSlot(cache.get(key), tx, tz);
  }
  return (x, z, limit) => {
    for (let i = cell(x - limit); i <= cell(x + limit); i++) {
      for (let j = cell(z - limit); j <= cell(z + limit); j++) {
        const q = marks(i, j);
        for (let k = 0; k < q.length; k += 6) {
          const dx = q[k] + q[k + 2] * 1.8 - x, dz = q[k + 1] + q[k + 3] * 1.8 - z;
          if (Math.hypot(dx, dz) < limit) return true;
        }
      }
    }
    return false;
  };
}

export function supplemental(survey, files) {
  const read = name => readFileSync(new URL('../../../public/' + name, import.meta.url));
  const { chunks } = JSON.parse(read('chunks/manifest.json'));
  const rails = decodeCrossings(read('data/rail-crossings.bin'));
  const roads = careRoads(), locate = boundaryTowns(), present = nearbyMarks(files);
  const points = [], cells = new Map(), totals = new Map();
  for (const [i, [lon, lat, district, lanes, width, length]] of survey.points.entries()) {
    const [x, z] = xz(lon, lat), town = locate(x, z);
    if (!town || !(town.startsWith(district + '|') || town.startsWith(district + ' '))) continue;
    if (nearDMZ(x, z) || inSeoul(x, z) || present(x, z, 18)) continue;
    const row = fit(x, z, lanes, width, length, roads(x, z));
    if (!row) continue;
    const { px, pz, ux, uz, roadClass } = row;
    const tx = cell(px), tz = cell(pz), key = tx + ',' + tz, archive = pack(tx, tz);
    if (!files.has(archive) || chunks[key] || present(px, pz, 25)) continue;
    if (cells.get(key) >= 3 || totals.get(archive) >= 120) continue;
    if (rails.some(r => Math.abs(r.x - px) < 45 && Math.hypot(r.x - px, r.z - pz) < 35)) continue;
    if (!clearLandings(row, (a, b) => {
      const c = classAt(a, b);
      return c >= 0 && c !== 255 && c !== SEA && c !== 13 && locate(a, b) === town;
    })) continue;
    const a = Math.round(px * 10), b = Math.round(pz * 10);
    if (points.some(p => Math.abs(p[1] - a) < 250 && Math.hypot(p[1] - a, p[2] - b) < 250)) continue;
    cells.set(key, (cells.get(key) || 0) + 1);
    totals.set(archive, (totals.get(archive) || 0) + 1);
    points.push([i, a, b, Math.round(ux * 1e4), Math.round(uz * 1e4), Math.round(row.width * 5), roadClass]);
  }
  return points;
}
