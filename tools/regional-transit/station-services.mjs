// Historical passenger calls only. No remote lookups or game-time schedule downloads.
// Run node tools/regional-transit/station-services.mjs --write after refreshing
// the regional timetable or the station halls. See LICENSE-DATA.md for attribution.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { buildRail } from '../intermodal/rail.mjs';
import { connections } from '../../public/phone/transit/connections.js';
import { toXZ } from '../../scripts/regional-trains/rail-graph.mjs';

const directory = new URL('../../public/data/regional-transit/', import.meta.url);
const moduleURL = new URL('../../public/phone/transit/connections.js', import.meta.url);
const project = (lat, lon) => toXZ(lon, lat);

export function stationServices() {
  const { stops, trips } = buildRail();
  const serving = stops.map(() => new Set());
  for (const { line, calls } of trips) {
    const type = line.slice(0, line.lastIndexOf(' '));
    for (const [id] of calls) serving[id].add(type);
  }
  // An ambiguous name is not a station identifier. Keep the timetable
  // coordinates too, so that another hall of the same name cannot inherit it.
  const names = Map.groupBy(stops.keys(), i => stops[i][0]);
  const rows = new Map();
  for (const file of readdirSync(directory).filter(f => f.endsWith('.json')).sort()) {
    const { hubs } = JSON.parse(readFileSync(new URL(file, directory)));
    if (!hubs) continue;
    for (const point of connections(project, hubs)) {
      if (point.kind !== 'station' || point.detail) continue;
      const ids = names.get(point.name);
      if (ids?.length !== 1) continue;
      const [id] = ids, [name, x, z] = stops[id];
      if (!serving[id].size || Math.hypot(point.x - x, point.z - z) > 180) continue;
      rows.set(name, [x, z, [...serving[id]].sort().join(', ')]);
    }
  }
  return Object.fromEntries([...rows].sort(([a], [b]) => a < b ? -1 : 1));
}

export function checkServices(write = false) {
  const before = readFileSync(moduleURL, 'utf8');
  const line = 'const passengerCalls = ' + JSON.stringify(stationServices()) + ';';
  if (!/^const passengerCalls = .*;$/m.test(before)) throw Error('Missing passenger call table');
  const after = before.replace(/^const passengerCalls = .*;$/m, () => line);
  if (after === before) return;
  if (!write) throw Error('Run node tools/regional-transit/station-services.mjs --write');
  writeFileSync(moduleURL, after);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  checkServices(process.argv.includes('--write'));
}
