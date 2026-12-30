// Local authority boarding points missed by both national stops and OSM.
// Source URLs, licence and snapshot dates are recorded alongside each route
// file. A marker represents a stop, not a survey of installed street furniture.
import fs from 'node:fs';
import path from 'node:path';
import { clean } from './lib.mjs';
import { PASS, placeStop } from '../lib/bus-place.mjs';
import { xz } from '../lib/korea-cells.mjs';

export const localSources = [
  'chungcheong/sejong', 'gangwon/pyeongchang', 'gyeongnam/miryang', 'gyeongnam/yangsan',
];

export function confirmedStops(data) {
  if (!data.sources?.length || !data.sources.every(s => s.license === '이용허락범위 제한 없음')) {
    throw new Error('Review the local stop data licence for ' + data.city);
  }
  const used = new Set();
  for (const r of data.routes) {
    if (r.est?.includes('stops')) continue;
    for (const i of r.stops) used.add(i);
  }
  return used;
}

// Index existing and newly accepted markers alike. Distances are in metres,
// including across a 16 km file boundary and west of the coordinate origin.
export function markerGrid(rows) {
  const grid = new Map(), cell = x => Math.floor(x / 60);
  function add(row) {
    const key = cell(row[0] / 10) + ',' + cell(row[1] / 10);
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(row);
  }
  for (const row of rows) add(row);
  function near(x, z) {
    for (let a = cell(x) - 1; a <= cell(x) + 1; a++) {
      for (let b = cell(z) - 1; b <= cell(z) + 1; b++) {
        for (const s of grid.get(a + ',' + b) || []) {
          if (Math.hypot(s[0] / 10 - x, s[1] / 10 - z) < 60) return true;
        }
      }
    }
    return false;
  }
  return { add, near };
}

export function* localMarkers(root, tiles, seoulChunk) {
  const markers = markerGrid(Array.from(tiles.values()).flat());
  for (const source of localSources) {
    const data = JSON.parse(fs.readFileSync(path.join(root, source + '.json'), 'utf8'));
    for (const i of confirmedStops(data)) {
      const [, label, lat, lon] = data.stops[i], name = clean(label);
      if (!name || PASS.test(name)) continue;
      const [x, z] = xz(lon, lat);
      if (markers.near(x, z) || seoulChunk.has(Math.floor(x / 500) + '_' + Math.floor(z / 500))) continue;
      const p = placeStop(x, z);
      if (typeof p === 'string') continue;
      // Match the passenger tile's quantisation. Local IDs are not ARS
      // numbers, and the final field is reserved for OSM route labels.
      const row = [Math.round(p.x * 10), Math.round(p.z * 10), Math.round(p.tx * 1000), Math.round(p.tz * 1000), name, '', ''];
      if (markers.near(row[0] / 10, row[1] / 10)) continue;
      markers.add(row);
      yield { source, x, z, row };
    }
  }
}
