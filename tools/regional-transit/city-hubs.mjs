// Only reuse licensed place coordinates and names, excluding TAGO IDs.
// Keep the original municipal feed credits and add hub credits separately.
// See LICENSE-DATA.md for the full Korail attribution and links. These are
// navigation targets, with no claim about walkability or current service.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const json = file => JSON.parse(readFileSync(new URL('../../public/' + file, import.meta.url), 'utf8'));
const kx = 88237.38064104556, kz = 110950;
const xy = (lat, lon) => [(lon - 126.978) * kx, (37.5665 - lat) * kz];
const cell = (x, z) => Math.floor(x / 700) + ',' + Math.floor(z / 700);

const credits = {
  coach: 'public/data/bus-terminals/index.json, OpenStreetMap contributors via iseohyun/transit, ODbL 1.0',
  hall: 'public/props-ext/station-halls.json, OpenStreetMap contributors, ODbL 1.0',
  rail: 'public/data/small-stations.json, Korail via korean-train-stats, CC BY 4.0, OpenStreetMap contributors via Overture Maps, ODbL 1.0',
  port: 'public/data/world-static.json, KO-OP ferry landmarks, estimated positions'
};

export function facilities() {
  const result = [];
  function add(kind, name, x, z, source) {
    const lat = +(37.5665 - z / kz).toFixed(7), lon = +(126.978 + x / kx).toFixed(7);
    result.push({ kind, name, lat, lon, source });
  }
  const buses = json('data/bus-terminals/index.json');
  const halls = json('props-ext/station-halls.json');
  const rail = json('data/small-stations.json');
  if (!buses.license.includes('ODbL') || !halls.src.includes('ODbL') ||
      !rail.src.includes('ODbL') || !rail.src.includes('CC BY 4.0')) {
    throw Error('Review municipal hub attribution before rebuilding');
  }
  for (const [province] of buses.p) {
    for (const [name, x, z] of json('data/bus-terminals/' + province + '.json').t) add('coach', name, x, z, 'coach');
  }
  for (const [name, x, z] of halls.s) add('station', name, x, z, 'hall');
  for (const [name, , x, z] of rail.s) add('station', name, x, z, 'rail');
  for (const { id, name, lat, lon } of json('data/world-static.json').heroLandmarks) {
    if (id.startsWith('ferry-')) result.push({ kind: 'port', name, lat, lon, source: 'port' });
  }
  return result;
}

// Negative stable integers separate derived wayfinding targets from OSM node IDs.
export function buildHubIndex(points) {
  const cells = new Map(), ids = new Map();
  for (const { kind, name, lat, lon, source } of points) {
    if (!Object.hasOwn(credits, source) || !['port', 'coach', 'station'].includes(kind) || !name?.trim()
      || !Number.isFinite(lat) || !Number.isFinite(lon) || lat < 32 || lat > 39 || lon < 124 || lon > 132) {
      throw Error('Invalid municipal transfer point ' + name);
    }
    const [x, z] = xy(lat, lon), key = cell(x, z);
    const row = [kind, name, lat, lon], signature = JSON.stringify(row);
    const id = -1 - createHash('sha256').update(signature).digest().readUIntBE(0, 6);
    if (ids.get(id) === signature) continue;
    if (ids.has(id)) throw Error('Conflicting municipal transfer point ' + name);
    ids.set(id, signature);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push({ x, z, source, row: [...row, id] });
  }
  return cells;
}

// The nine surrounding 700 m cells cover the full 650 m radius used by
// nearbyConnections. Build the grid once for all municipal service areas.
let shared;
export function attachCityHubs(pack, cells = (shared ??= buildHubIndex(facilities()))) {
  const found = new Map();
  for (const stop of pack.stops) {
    const [x, z] = xy(stop.lat, stop.lon);
    for (const dx of [-700, 0, 700]) for (const dz of [-700, 0, 700]) {
      for (const hub of cells.get(cell(x + dx, z + dz)) || []) {
        if (Math.hypot(x - hub.x, z - hub.z) <= 650) found.set(hub.row[4], hub);
      }
    }
  }
  const ordered = [...found.values()].sort((a, b) => a.row[4] - b.row[4]);
  pack.hubs = ordered.map(h => h.row);
  if (ordered.length) {
    pack.hubSources = [...new Set(ordered.map(h => h.source))].sort().map(key => credits[key]);
    if (ordered.some(h => h.source !== 'port') && !pack.source.includes('OpenStreetMap')) {
      pack.source += ', OpenStreetMap contributors (ODbL 1.0)';
    }
    if (ordered.some(h => h.source === 'rail') && !pack.source.includes('CC BY 4.0')) {
      pack.source += ', Korail via korean-train-stats (CC BY 4.0)';
    }
  }
  return pack;
}
