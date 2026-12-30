import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { attachCityHubs, buildHubIndex, facilities } from '../tools/regional-transit/city-hubs.mjs';
import { cities } from '../tools/regional-transit/cities.mjs';
import { connections, nearbyConnections } from '../public/phone/transit/connections.js';

const source = 'data.go.kr / example';
const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
const coord = (x, z) => ({ lat: 37.5665 - z / 110950, lon: 126.978 + x / 88237.38064104556 });
const pack = { source, sources: [{ name: 'A' }], stops: [coord(-1, 0), coord(-1, 0)] };
const ferry = { kind: 'port', name: 'Ferry', source: 'port', ...coord(648.9, 0) };
const across = { kind: 'coach', name: 'Station', source: 'coach', ...coord(0, -1) };
const rail = { kind: 'station', name: 'Station', source: 'rail', ...coord(-701, 0) };
const far = { ...ferry, ...coord(649.1, 0) };
const points = [ferry, ferry, across, rail, far];
const result = attachCityHubs(structuredClone(pack), buildHubIndex(points));
assert.equal(result.hubs.length, 2);
assert.deepEqual(new Set(result.hubs.map(h => h[0])), new Set(['port', 'coach']));
assert.deepEqual(attachCityHubs(structuredClone(pack), buildHubIndex(points.reverse())), result);
assert.deepEqual(result.sources, pack.sources);
assert.equal(result.hubSources.length, 2);
assert.match(result.source, /OpenStreetMap/);
assert.doesNotMatch(result.source, /Korail/);
assert.throws(() => buildHubIndex([{ ...ferry, source: 'missing' }]));
assert.throws(() => buildHubIndex([{ ...ferry, lat: NaN }]));
assert.deepEqual(attachCityHubs(structuredClone(pack), buildHubIndex([far])), { ...pack, hubs: [] });

// Compare the packed result with a full scan independent of the build grid.
// No age, license or service status should be inferred from a bus stop name.
const all = facilities();
const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const kinds = { coach: 0, port: 0, station: 0 };
const unique = new Map();
let connected = 0, entries = 0;
for (const [region, slug] of cities) {
  const data = read('public/data/regional-transit/kr-' + region + '-' + slug + '.json');
  const raw = read('data/bus/routes/' + region + '/' + slug + '.json');
  assert.deepEqual(data.sources, raw.sources);
  if (data.hubs.length) connected++;
  // Coach boarding kerbs use an independent source and tighter radius.
  // tests/regional-coach-hubs.mjs verifies those rows against placed services.
  const native = data.hubs.filter(h => h.length === 5);
  const packed = new Set(native.map(h => JSON.stringify(h.slice(0, 4))));
  assert.equal(packed.size, native.length);
  assert(data.hubs.every(h => h.length === 5 || (h.length === 6 && (
    (h[0] === 'coach' && h[5] === 180) || (h[0] === 'port' && h[5] === 350)))));
  const expected = new Set();
  const xs = data.stops.map(s => project(s.lat, s.lon));
  const lowX = Math.min(...xs.map(([x]) => x)) - 650, highX = Math.max(...xs.map(([x]) => x)) + 650;
  const lowZ = Math.min(...xs.map(([,z]) => z)) - 650, highZ = Math.max(...xs.map(([,z]) => z)) + 650;
  for (const { kind, name, lat, lon, source } of all) {
    const [x, z] = project(lat, lon);
    if (x < lowX || x > highX || z < lowZ || z > highZ) continue;
    if (!xs.some(([sx, sz]) => Math.hypot(x - sx, z - sz) <= 650)) continue;
    expected.add(JSON.stringify([kind, name, lat, lon]));
    if (source !== 'port') assert.match(data.source, /OpenStreetMap.*ODbL/);
    if (source === 'rail') assert.match(data.source, /Korail.*CC BY 4.0/);
    assert(data.hubSources.length);
  }
  assert.deepEqual(packed, expected, data.name);
  entries += data.hubs.length;
  for (const row of data.hubs) {
    const id = row[4];
    assert(Number.isSafeInteger(id) && id < 0);
    if (unique.has(id)) assert.deepEqual(row, unique.get(id));
    else kinds[row[0]]++;
    unique.set(id, row);
  }
  if (slug === 'jeongeup') {
    const terminals = connections(project, data.hubs);
    for (const [code, name] of [['TSB309001206', '태인터미널'], ['TSB309001205', '신태인공용버스터미널']]) {
      const stop = data.stops.find(s => s.id === 'jeongeup-' + code);
      const [x, z] = project(stop.lat, stop.lon);
      const link = nearbyConnections({ x, z }, terminals).find(c => c.point.kind === 'coach');
      assert.equal(link.point.name, name);
      assert.ok(link.meters < 10);
    }
  }
  if (slug === 'tongyeong') {
    const terminals = connections(project, data.hubs);
    const port = data.hubs.find(h => h[0] === 'port');
    assert(port);
    assert(xs.some(([x,z]) => nearbyConnections({ x, z }, terminals)
      .some(({ point }) => point.kind === 'port' && point.name === port[1])));
  }
}
assert(Object.values(kinds).every(n => n > 0));
console.log('PASS municipal transfer points', { connected, entries, distinct: unique.size, kinds });
