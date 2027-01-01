// node tests/regional-pass-port-islands.mjs [original municipal CSV path]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { build, register } from '../scripts/regional-pass/port-build.mjs';
import { courses } from '../scripts/regional-pass/port-courses.mjs';
import { project, landReader, meters } from '../scripts/regional-pass/heritage-geo.mjs';
import { reach } from '../public/journey/regional-pass/progress.js';
import { routes as original } from '../public/journey/regional-pass/ferry.js';
import { decodePorts, extraRoutes } from '../public/journey/regional-pass/port-extra.js';

const url = new URL('../public/data/regional-pass/port-yeosu.json', import.meta.url);
const raw = readFileSync(url, 'utf8').replaceAll('\r\n', '\n');
const pack = JSON.parse(raw);
const routes = decodePorts(pack);
assert.equal(routes.length, 4);
assert.ok(gzipSync(raw).length < 1500);
const dry = landReader();

// Ferry checkpoints must be near both water and dry ground at game scale.
// The actual register coordinates remain intact, even at the end of a pier.
function shore({x, z}, label) {
  const surfaces = new Set();
  for (let dx = -reach; dx <= reach; dx += 40) {
    for (let dz = -reach; dz <= reach; dz += 40) {
      if (Math.hypot(dx, dz) < reach) surfaces.add(dry(x + dx, z + dz));
    }
  }
  assert.equal(surfaces.size, 2, label);
}

const point = ([, , lat, lon]) => project(lat, lon);
const seen = original.flatMap(route => route.stops.map(point));
const ranges = {
  dunbyeong: [16, 18],
  dokjeong: [5, 6],
  hoenggan: [4, 5],
  gwangdo: [14, 16],
};
const distances = {};
let count = 0;
for (const {key, calls} of courses) {
  const id = 'port-extra-' + key;
  const route = routes.find(r => r.id === id);
  assert.deepEqual(decodePorts(pack, id), [route]);
  assert.match(route.source, /15039994/);
  assert.equal(route.stops.length, calls.length);
  let total = 0;
  for (const [i, stop] of route.stops.entries()) {
    const [, ko, en, display] = calls[i];
    assert.deepEqual(stop.slice(0, 2), [display || ko.replaceAll('_', ' '), en]);
    const p = point(stop);
    shore(p, ko);
    for (const other of seen) {
      assert.ok(Math.hypot(p.x - other.x, p.z - other.z) > 2 * reach, ko);
    }
    seen.push(p);
    count++;
    if (!i) continue;
    const previous = point(route.stops[i - 1]);
    if (key === 'gwangdo') assert.ok(p.lon > previous.lon);
    const leg = meters(previous, p);
    assert.ok(leg > 700 && leg < 12000, ko);
    total += leg;
  }
  // Check straight-line checkpoint distances, not navigational mileage.
  distances[key] = Math.round(total / 100) / 10;
  const [min, max] = ranges[key];
  assert.ok(total > min * 1000 && total < max * 1000, key + ' ' + total);
}
assert.equal(count, 15);

if (process.argv[2]) {
  const csv = new TextDecoder('euc-kr', {fatal: true}).decode(readFileSync(process.argv[2]));
  const ports = register(csv);
  assert.equal(build(ports), raw);
  assert.throws(() => register(csv.replace('경도,위도', '위도,경도')), /snapshot/);
  assert.throws(() => register(csv.replace('3123,2,', '3123,1,')), /Duplicate/);
  const missing = new Map(ports);
  missing.delete('3123.2');
  assert.throws(() => build(missing), /Review landing/);
  const swapped = new Map(ports);
  const entry = ports.get('3123.1');
  swapped.set('3123.1', {...entry, lat: entry.lon, lon: entry.lat});
  assert.throws(() => build(swapped), /coordinates/);
}

const oldFetch = globalThis.fetch;
let requests = 0;
try {
  globalThis.fetch = async location => {
    requests++;
    assert.equal(location.href, url.href);
    return {ok: true, json: async () => JSON.parse(raw)};
  };
  assert.deepEqual(await extraRoutes('bus'), []);
  assert.deepEqual(await extraRoutes('ferry', {id: 'ferry-nangdo'}), []);
  await assert.rejects(extraRoutes('ferry', {signal: AbortSignal.abort()}), {name: 'AbortError'});
  assert.equal(requests, 0);
  assert.deepEqual(await extraRoutes('ferry'), routes);
  assert.equal(requests, 1);
  assert.deepEqual(await extraRoutes('ferry', {id: routes[2].id}), [routes[2]]);
  assert.deepEqual(await extraRoutes('ferry', {id: 'port-extra-retired'}), []);
  globalThis.fetch = async () => ({ok: false, status: 503});
  await assert.rejects(extraRoutes('ferry'), /503/);
} finally {
  globalThis.fetch = oldFetch;
}
assert.throws(() => decodePorts({...pack, version: 2}), /Invalid/);
assert.throws(() => decodePorts({...pack, rows: pack.rows.concat(pack.rows)}), /Invalid/);
console.log({ports: count, distances, bytesGzip: gzipSync(raw).length});
