// Run node scripts/regional-trains/bake-forecourts.mjs [--check] after
// changes to regional platforms, station buildings or nearby terrain.
import { readFileSync, writeFileSync } from 'node:fs';
import { xz } from '../lib/korea-cells.mjs';
import { extraStops } from '../lib/rail-services.mjs';
import { regionalStops } from '../lib/rail-stations-regional.mjs';
import { decode } from '../../public/props-ext/small-stations/data.js';
import { intercityPins } from '../../public/metro/rail-hubs.js';
import { openWorld, read } from '../regional-services/island-world.mjs';
import { loadAreas } from '../regional-services/areas.mjs';
import { affectedStation, forecourt } from './forecourts.mjs';

const path = new URL('../../data/transit/rail-fronts.json', import.meta.url);
const reserved = new Set(intercityPins.map(([name]) => name));
const stations = decode(read('data/small-stations.json'));
const areas = loadAreas(), districts = new Set(), outputs = [];
// The collision worker does not emit bespoke landmark meshes.
const reservedSites = read('data/world-static.json').heroLandmarks.map(({ lat, lon, exclusionRadius }) =>
  [...xz(lon, lat), (exclusionRadius || 100) + 20]);
const world = await openWorld();
let wall = 0, track = 0;
try {
  for (const row of [...extraStops, ...regionalStops]) {
    const name = row[0].replace(/역$/, '');
    if (reserved.has(name)) continue;
    const models = stations.filter(s => s.name === name);
    if (models.length !== 1) continue;
    const issue = affectedStation(row, models[0]);
    if (!issue || reservedSites.some(([x, z, r]) => Math.hypot(issue.mx - x, issue.mz - z) <= r)) continue;
    const G = await world.around(issue.x, issue.z, 125);
    const offset = forecourt(G, issue, areas.at);
    if (!offset) continue;
    if (issue.wall) wall++;
    if (issue.track) track++;
    districts.add(areas.names[areas.at(issue.x, issue.z)]);
    outputs.push([...row.slice(0, 3), ...offset]);
  }
} finally {
  world.close();
}
if (!outputs.length) throw Error('Missing small station approaches');
const data = JSON.stringify(outputs) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(path, 'utf8').replaceAll('\r\n', '\n') !== data) throw Error('Refresh rail-fronts.json');
} else {
  writeFileSync(path, data);
}
console.log({ stations: outputs.length, wall, track, districts: districts.size,
  counties: [...districts].filter(name => name.endsWith('군')).length });
