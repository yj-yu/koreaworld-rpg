import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const load = id => readFileSync(new URL(`../public/data/regional-transit/${id}.json`, import.meta.url));
const catalog = JSON.parse(load('index'));
assert.match(catalog.sha256, /^[a-f0-9]{64}$/);
assert.match(catalog.source, /OpenStreetMap.*ODbL/);
const hubs = new Map();
const routes = new Set(), areas = new Set(), nodes = new Map();
let uncertain = 0, peak = 0, packed = 0;
for (const area of catalog.regions) {
  const osm = area.id.startsWith('osm-');
  const scope = osm ? '' : area.id.split('-').at(-1) + '-';
  assert.match(area.id, osm ? /^osm-[a-f0-9]+$/ : /^kr-[a-z-]+-[a-z]+$/);
  assert(!areas.has(area.id));
  areas.add(area.id);
  const bytes = load(area.id);
  assert(bytes.length <= 650000);
  peak = Math.max(peak, bytes.length);
  packed = Math.max(packed, gzipSync(bytes).length);
  const data = JSON.parse(bytes);
  assert.equal(data.id, area.id);
  assert.equal(data.name, area.name);
  if (osm) assert.equal(data.source, catalog.source);
  else {
    assert.match(data.source, /^data\.go\.kr/);
    assert.ok(data.sources.length && data.sources.every(s => s.name && s.license));
  }
  assert.equal(data.stops.length, area.stops);
  assert.equal(data.routes.length, area.routes);
  const [west, south, east, north] = area.bbox;
  const ids = new Set(), used = new Set();
  for (const stop of data.stops) {
    if (osm) assert.match(stop.id, /^n\d+$/);
    else assert.ok(stop.id.startsWith(scope) && stop.id.length > scope.length);
    assert(!ids.has(stop.id));
    ids.add(stop.id);
    if (nodes.has(stop.id)) assert.deepEqual(nodes.get(stop.id), stop);
    nodes.set(stop.id, stop);
    assert(stop.name.trim());
    assert(stop.lat >= south && stop.lat <= north);
    assert(stop.lon >= west && stop.lon <= east);
  }
  for (const hub of data.hubs) {
    const [kind, name, lat, lon, id] = hub;
    assert(['station', 'coach', 'port'].includes(kind));
    assert(name.trim() && Number.isSafeInteger(id));
    assert(data.stops.some(s => Math.hypot((s.lat - lat) * 110950, (s.lon - lon) * 88237.38) <= 690));
    if (hubs.has(id)) assert.deepEqual(hubs.get(id), hub);
    hubs.set(id, hub);
  }
  for (const route of data.routes) {
    if (osm) assert.match(route.id, /^r\d+$/);
    else {
      assert.ok(route.id.startsWith(scope) && route.id.length > scope.length);
      assert.ok(route.service.wd?.length || route.service.sat?.length || route.service.sun?.length);
      assert.equal(route.orderEstimated, !!route.service.est?.includes('stops'));
    }
    assert(!routes.has(route.id));
    routes.add(route.id);
    assert(route.name.trim());
    assert.equal(typeof route.orderEstimated, 'boolean');
    if (route.orderEstimated) uncertain++;
    assert(route.stops.length >= (osm ? 5 : 2));
    assert(['up', 'down', 'loop', 'unknown'].includes(route.direction));
    for (const [pos, index] of route.stops.entries()) {
      assert(Number.isInteger(index) && data.stops[index]);
      assert.notEqual(index, route.stops[pos - 1]);
      used.add(index);
    }
  }
  assert.equal(used.size, ids.size);
}
for (const county of ['영덕', '울진', '청송', '울릉']) {
  assert(catalog.regions.some(region => region.name === county && region.routes > 0));
}
assert(uncertain > 0 && uncertain < routes.size);
console.log({ hubs: hubs.size, areas: areas.size, routes: routes.size, uncertain, stops: nodes.size, peak, packed });
