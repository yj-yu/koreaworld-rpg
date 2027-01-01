import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { findLinks } from '../tools/regional-transit/links.mjs';
import { joinAreas, linkedAreas, hasLink } from '../public/phone/transit/network.js';
import { catalog, preparePack } from '../public/phone/transit/catalog.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

const point = (id, metres) => ({ id, name: 'Park', lon: 129, lat: 36 + metres / 110950 });
const pack = (id, stops) => ({ id, stops, routes: [{ stops: stops.map((_, i) => i) }] });
const a = pack('osm-a', [point('n1', -500), point('n2', 0)]);
const b = pack('osm-b', [point('n2', 0), point('n3', 500)]);
const walk = pack('osm-w', [point('n4', 179.9), point('n5', 2000)]);
const far = pack('osm-f', [point('n6', 180.1), point('n7', 3000)]);
const across = pack('osm-k', [point('n8', 0), point('n9', 4000)]);
const local = pack('local-b', [point('n2', 0), point('n3', 500)]);
const links = (...packs) => findLinks(packs).get(a.id);
const same = { id: b.id, same: 1, walk: 0 };
assert.deepEqual(links(a, b), [same]);
assert.deepEqual(findLinks([a, b]).get(b.id), []);
assert.deepEqual(links(a, far), []);
assert.deepEqual(links(a, walk), [{ id: walk.id, same: 0, walk: 1 }]);
// Separate platforms remain a walk even with coincident coordinates.
assert.deepEqual(links(a, across), [{ id: across.id, same: 0, walk: 1 }]);
assert.deepEqual(links(a, local), [{ id: local.id, same: 0, walk: 1 }]);
assert.deepEqual(links(a, { ...b, routes: [{ stops: [1, 0] }] }), []);
assert.deepEqual(links(a, { ...b, routes: [{ stops: [0, 1], departures: [] }] }), []);
assert.deepEqual(links({ ...a, serviceDate: '2026-07-06' }, { ...b, serviceDate: '2026-07-07' }), []);
assert.deepEqual(links(a, { ...b, routes: [{ stops: [0, 1, 0, 1] }, ...b.routes] }), [same]);
assert.deepEqual(links(a, b, local, walk), links(walk, b, local, a));
assert.throws(() => findLinks([a, a]), /Duplicate area/);
assert.throws(() => links(a, { ...b, stops: [point('n2', 100), point('n3', 500)] }), /Conflicting/);
assert.throws(() => links(a, { ...b, routes: [{ stops: [0, 8] }] }), /Unknown platform/);

const base = new URL('../public/data/regional-transit/', import.meta.url);
const load = id => JSON.parse(readFileSync(new URL(id + '.json', base), 'utf8'));
const manifest = load('index');
const packs = manifest.regions.map(({ id }) => load(id));
const expected = findLinks(packs);
const sorted = catalog(manifest.regions, { lat: 35, lon: 129, kx: 88237, kz: 110950 }, { x: 0, z: 0 });
const byId = (a, b) => a.id.localeCompare(b.id);
for (const area of manifest.regions) {
  const links = expected.get(area.id);
  assert.equal(area.links, undefined);
  assert.deepEqual(area.transfers, links.flatMap(e =>
    [manifest.regions.findIndex(a => a.id === e.id), e.same, e.walk]), area.id);
  for (const rows of [manifest.regions, sorted]) {
    const decoded = linkedAreas(rows, area.id).map(({ id, same, walk }) => ({ id, same, walk }));
    assert.deepEqual(decoded.sort(byId), links.slice().sort(byId), area.id);
    for (const edge of links) assert.ok(hasLink(rows, area.id, edge.id));
    assert.equal(hasLink(rows, area.id, area.id), false);
  }
}
for (const transfers of [[1, 2], [1, 0, 0], [1, -1, 2], [1, 0.5, 1], [0, 1, 1], [2, 2, 1]]) {
  const regions = [{ id: 'a', transfers }, { id: 'b' }];
  assert.deepEqual(linkedAreas(regions, 'a'), []);
  assert.equal(hasLink(regions, 'a', 'b'), false);
}

// Check every directed pair against a distance scan independent of the
// planner's grid. The time search can still reject a missed connection.
const national = new Map();
const raw = readFileSync(new URL('../data/bus/official/stops.tsv.gz', import.meta.url));
for (const line of gunzipSync(raw).toString().trim().split('\n')) {
  const [code, name, lat, lon] = line.split('\t');
  national.set(code, { name, lat: Number(lat), lon: Number(lon) });
}

function nationalId(pack, stop) {
  if (!pack.id.startsWith('kr-')) return;
  const code = stop.id.split('-').at(-1);
  const record = national.get(code);
  if (record && record.name === stop.name && record.lat === stop.lat && record.lon === stop.lon) return code;
}

function endpoints(pack, board) {
  const ids = new Set();
  for (const r of pack.routes) {
    if (r.departures?.length === 0) continue;
    for (const i of board ? r.stops.slice(0, -1) : r.stops.slice(1)) ids.add(i);
  }
  return [...ids].map(i => {
    const stop = pack.stops[i];
    const x = (stop.lon - 126.978) * 88237.38064104556, z = (37.5665 - stop.lat) * 110950;
    const [sx, sz] = stop.shelter || [x, z];
    const shifted = Math.hypot(sx - x, sz - z) < 45;
    return { id: stop.id, code: nationalId(pack, stop), x: shifted ? sx : x, z: shifted ? sz : z };
  }).sort((a, b) => a.z - b.z);
}

const boarding = packs.map(p => endpoints(p, true));
for (const origin of packs) {
  const exits = endpoints(origin, false);
  for (const [i, destination] of packs.entries()) {
    if (origin === destination) continue;
    if (origin.serviceDate && destination.serviceDate && origin.serviceDate !== destination.serviceDate) {
      assert(!expected.get(origin.id).some(link => link.id === destination.id));
      continue;
    }
    // Sweep sorted boarding positions, independent of the runtime spatial hash.
    // Keep the same distance cutoffs without scanning billions of distant pairs.
    let same = 0, walk = 0, start = 0;
    const entries = boarding[i];
    for (const x of exits) {
      while (start < entries.length && x.z - entries[start].z > 180) start++;
      if (start === entries.length) break;
      for (let j = start; j < entries.length; j++) {
        const y = entries[j];
        if (y.z - x.z > 180) break;
        if (Math.hypot(x.x - y.x, x.z - y.z) > 180) continue;
        if (origin.id.startsWith('osm-') && destination.id.startsWith('osm-') && x.id === y.id) same++;
        else if (x.code && x.code === y.code && x.x === y.x && x.z === y.z) same++;
        else walk++;
      }
    }
    const link = expected.get(origin.id).find(link => link.id === destination.id);
    assert.deepEqual(link, same + walk ? { id: destination.id, same, walk } : undefined);
  }
}

// Both cross-area journeys start and finish on platforms unique to their
// own pack. Running the real planner verifies that boarding order works.
function prepared(name) {
  const p = packs.find(p => p.name === name);
  return preparePack(p, p.id, (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950]);
}
const left = prepared('영덕'), right = prepared('울진');
const network = joinAreas(left, right);
const planner = createPlanner(network);
function cross(from, to) {
  assert(!left.stops.some(s => s.id === to));
  assert(!right.stops.some(s => s.id === from));
  const index = id => network.stops.findIndex(s => s.id === id);
  const result = planner.plan(index(from), index(to), 600);
  assert.equal(result.status, 'ok');
  assert.deepEqual(result.legs.filter(l => l.type === 'bus').map(l => network.routes[l.route].areaId),
    [left.id, right.id]);
  return result.legs;
}
const shared = cross('n11717565611', 'n11677616072');
assert.equal(shared.length, 2);
assert.equal(shared[0].to, shared[1].from);
const withWalk = cross('n11721109447', 'n11721109406');
assert.equal(withWalk[1].type, 'walk');
assert.equal(withWalk[1].meters, 20);
assert.notEqual(withWalk[1].from, withWalk[1].to);
const all = [...expected.values()].flat();
console.log('PASS directed transfer links', {
  links: all.length, same: all.reduce((s, a) => s + a.same, 0), walk: all.reduce((s, a) => s + a.walk, 0),
  manifestGzipBytes: gzipSync(JSON.stringify(manifest)).length
});

// Force a single bucket. Only the same national code and the same bay can join.
{
  const area = (town, stops) => ({ id: 'kr-jeolla-' + town, stops, routes: [] });
  const bay = (town, code, index, x = 5) => ({
    id: town + '-' + code, name: '시장', lat: 36, lon: 127, x, z: 3, index,
  });
  const origin = area('a', [bay('a', 'K123456789', 0), bay('a', 'K123456788', 1), bay('a', 'L3', 2)]);
  const other = area('b', [bay('b', 'K123456789', 0), bay('b', 'K123456788', 1, 6), bay('b', 'L3', 2)]);
  const mapped = joinAreas(origin, other).views[1].stops;
  assert.deepEqual(mapped.map(s => s.index), [0, 3, 4]);
  assert.equal(mapped[0].id, 'b-K123456789');
  other.stops[0].lat += 0.0000001;
  assert.equal(joinAreas(origin, other).stops.length, 6);
}

// The chain encodes index + 1. Its last entry must never wrap to the zero sentinel.
for (const n of [65535, 65536]) {
  const stops = Array.from({ length: n }, (_, i) => ({ ...point('n' + i, i), index: i }));
  const last = { ...stops[n - 1], index: 0 };
  const network = joinAreas({ id: 'osm-left', stops, routes: [] }, { id: 'osm-right', stops: [last], routes: [] });
  assert.equal(network.stops.length, n);
  assert.equal(network.views[1].stops[0].index, n - 1);
}
