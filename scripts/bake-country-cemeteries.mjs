#!/usr/bin/env node
// Public cemeteries outside Seoul -> public/data/country/cemeteries.json, drawn by public/countryside/cemetery
//   Which: the bus stops named after one (public/korea/bs_*.json: Ministry of Land, Infrastructure and Transport and Korea Transportation Safety Authority, no restrictions
//     on use; OpenStreetMap via Overture Maps, ODbL). Which names count and which do not: scripts/lib/country-stops/names.mjs.
//   Where: the clearing in the woods beside the stop on the land cover (ESA WorldCover 2021, CC BY 4.0), between the roads and buildings of the map tiles.
//   ESTIMATED: that this clearing is the cemetery, and every lane, field, stone, car park and office. A stop without such a clearing is left out.
//   The slope is not known here: the terraces are laid along the contour when the ground is there, public/countryside/cemetery/terrace.js.
//   Run scripts/paint-cemetery-ground.mjs after it, which keeps the woods of the game off this ground.
// Usage: node scripts/bake-country-cemeteries.mjs [--check] [--list]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FIELD, encodeCemetery } from '../public/countryside/cemetery/format.js';
import { layGround } from './lib/country-stops/burial-ground.mjs';
import { cemeteries } from './lib/country-stops/clusters.mjs';
import { HUT, PARK, officeOf, roadside, stoneOf } from './lib/country-stops/gate-ground.mjs';
import { createRaster } from './lib/country-stops/raster.mjs';
import { koreaStops } from './lib/country-stops/stops.mjs';
import { createTaken } from './lib/country-stops/taken.mjs';

const OUT = path.resolve(import.meta.dirname, '../public/data/country/cemeteries.json');
const HALF = 950; // metres from a stop that are looked at
const SPREAD = 9; // a circle of this many metres is kept free along the lanes of the neighbours

export function bake(stops = koreaStops()) {
  const taken = createTaken();
  const { places, dropped } = cemeteries(stops);
  const rows = [];
  const without = [];
  for (const place of places) {
    const found = layGround(place.stops, () => {
      const raster = createRaster(place.x, place.z, HALF);
      for (const [x, z, r] of taken.round(place.x, place.z, HALF * 1.5)) raster.take(x, z, r);
      return raster;
    });
    if (!found) {
      without.push(place.name);
      continue;
    }
    const { raster, lanes } = found;
    const [gate] = lanes[0].points;
    const stone = stoneOf(raster, lanes);
    if (stone) raster.take(stone.x, stone.z, 2);
    const park = roadside(raster, gate, PARK);
    if (park) raster.take(park.x, park.z, PARK);
    const office = officeOf(raster, gate) || roadside(raster, gate, HUT);
    for (const l of lanes) {
      for (const [x, z] of l.fields) taken.add(x, z, FIELD);
      for (const [x, z] of l.points) taken.add(x, z, SPREAD);
    }
    for (const [p, r] of [[stone, 2], [park, PARK], [office?.P ? null : office, HUT]]) if (p) taken.add(p.x, p.z, r);
    rows.push(encodeCemetery({ ...place, lanes, stone, park, office }));
  }
  return { rows, places, dropped, without };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { rows, places, dropped, without } = bake();
  const text = `{"v":1,"estimated":true,"source":"National bus stops (data.go.kr, no restrictions) and OpenStreetMap via Overture Maps (ODbL), land cover ESA WorldCover 2021 (CC BY 4.0), roads and buildings of the game (V-World KOGL Type 1, OpenStreetMap ODbL); scripts/bake-country-cemeteries.mjs","places":[\n${rows.map(r => JSON.stringify(r)).join(',\n')}\n]}\n`;
  console.log(`[cemeteries] ${places.length} named by stops, ${rows.length} with ground, ${rows.reduce((n, r) => n + r[5].length / 2, 0)} fields, ${text.length} bytes; stone ${rows.filter(r => r[6]).length}, car park ${rows.filter(r => r[7]).length}, office in a building ${rows.filter(r => Array.isArray(r[8]?.[0])).length}, new office ${rows.filter(r => r[8] && !Array.isArray(r[8][0])).length}`);
  if (process.argv.includes('--list')) console.log('without ground:', without.join(', '), '\nnames that mean something else:', [...new Set(dropped)].join(', '));
  if (!process.argv.includes('--check')) fs.writeFileSync(OUT, text);
  else if (fs.readFileSync(OUT, 'utf8') !== text) throw Error('run node scripts/bake-country-cemeteries.mjs');
}
