// Run with node scripts/regional-services/audit-bus-terminal.mjs.
// Stand at each surveyed platform on its own line. This measures driver
// jobs the stop planner could offer, not live departures or road snapping.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RUN, FAR, nextStops, regionalRun } from '../../public/jobs/bus.js';
import { REGIONS, regionsNear } from '../../public/traffic-ext/bases.js';
import { COACH, TILE, joinTiles } from '../../public/traffic-ext/bus-net.js';
import { distinctRegionalCalls } from '../../public/traffic-ext/bus-service.js';

const root = new URL('../../public/', import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file, root)));
const { origin } = read('chunks/manifest.json');
const NEAR = 2600; // traffic-ext/bus-service.js, player not riding a bus
const point = s => JSON.stringify([s.name, s.x, s.z]);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const valid = run => run && run.list.length >= 3 && run.d < 900;

// Keep original tile membership even for a rounded point on an edge.
// Rejoin the selected fragments, without filling holes between indices.
function loadRegion(id) {
  const byRoute = new Map();
  const keys = read('bus/' + id + '/index.json');
  for (const key of keys) {
    const tile = read('bus/' + id + '/t_' + key + '.json');
    for (const row of tile.r) {
      if (!byRoute.has(row[0])) byRoute.set(row[0], new Map());
      const cells = byRoute.get(row[0]);
      if (!cells.has(key)) cells.set(key, { s: tile.s, r: [] });
      cells.get(key).r.push(row);
    }
  }
  return { tiles: keys.length, byRoute };
}

function localRoute(cells, full, cache, x, z) {
  const left = Math.floor((x - NEAR) / TILE), right = Math.floor((x + NEAR) / TILE);
  const top = Math.floor((z - NEAR) / TILE), bottom = Math.floor((z + NEAR) / TILE);
  const key = [left, right, top, bottom].join('/');
  if (cache.has(key)) return cache.get(key);
  const tiles = [];
  for (let i = left; i <= right; i++) for (let j = top; j <= bottom; j++) {
    const tile = cells.get(i + '_' + j);
    if (tile) tiles.push(tile);
  }
  assert.ok(tiles.length <= 4);
  const route = tiles.length === cells.size ? full :
    joinTiles(tiles, { x, z, reach: 1500 }).get(full.id);
  assert.ok(route, 'the test platform must be in the loaded tiles');
  cache.set(key, route);
  return route;
}

function measure(route, stop, stats, id) {
  const { counts, places, routes } = stats;
  const { stops, turn } = route;
  const prior = nextStops(stops, stop.x, stop.z);
  const now = regionalRun(stops, stop.x, stop.z, RUN, turn);
  counts.checks++;
  if (valid(prior)) {
    counts.before++;
    assert.equal(now.d, prior.d);
    assert.equal(now.list.length, prior.list.length);
    prior.list.forEach((s, i) => assert.equal(now.list[i], s));
  }
  if (!valid(now)) return;
  counts.after++;
  if (valid(prior)) return;
  const first = now.list[0], last = now.list.at(-1);
  assert.equal(first.name, prior.list[0].name);
  assert.ok(distance(first, prior.list[0]) <= 60 && now.list.length <= RUN);
  assert.ok(!(first.i < turn && last.i > turn), route.id);
  const start = stops.indexOf(first);
  assert.ok(start >= 0);
  for (let i = start; i <= start + last.i - first.i; i++) {
    assert.equal(stops[i].i, first.i + i - start, 'crossed an unloaded fragment');
  }
  for (let i = 1; i < now.list.length; i++) {
    assert.ok(distance(now.list[i - 1], now.list[i]) <= FAR);
  }
  if (now.separate) {
    const calls = now.list;
    assert.equal(first, prior.list[0], 'new platform duty starts at the nearest stop');
    assert(calls.some((call, i) => i && calls[i - 1].name === call.name &&
      distinctRegionalCalls(route, stops[stops.indexOf(call) - 1], call)));
    for (let i = 0; i < calls.length; i++) for (let j = 0; j < i; j++) {
      assert(distance(calls[i], calls[j]) > 60, 'new duty revisits a bay');
    }
    counts.separate++;
    stats.starts.add(point(stop));
    stats.lines.add(id + '/' + route.id);
  }
  places.add(point(stop));
  routes.add(id + '/' + route.id);
}

function windowStats() {
  return { counts: { checks: 0, before: 0, after: 0, separate: 0 },
    places: new Set(), routes: new Set(), starts: new Set(), lines: new Set() };
}
const scenarios = { loaded: windowStats(), full: windowStats() };
const summary = [];
let tiles = 0, routes = 0;
for (const { id } of REGIONS) {
  const data = loadRegion(id);
  tiles += data.tiles;
  routes += data.byRoute.size;
  const row = { region: id, routes: data.byRoute.size };
  const regional = { loaded: windowStats(), full: windowStats() };
  for (const [routeId, cells] of data.byRoute) {
    const full = joinTiles(cells.values()).get(routeId);
    // The live service marks airport and intercity departures as coaches.
    if (COACH.has(full.kind) || typeof routeId !== 'string' ||
        !routeId.includes(':') || routeId.startsWith('seoul:')) continue;
    const seen = new Set(), cache = new Map();
    for (const stop of full.stops) {
      const { x, z } = stop;
      if (Math.abs(x) < 26000 && Math.abs(z) < 26000) continue;
      const key = point(stop);
      if (seen.has(key)) continue;
      seen.add(key);
      if (!regionsNear(x, z, origin).some(r => r.id === id)) continue;
      const loaded = localRoute(cells, full, cache, x, z);
      for (const name of ['loaded', 'full']) {
        measure(name === 'loaded' ? loaded : full, stop, regional[name], id);
      }
    }
  }
  for (const [name, { counts, places, routes }] of Object.entries(regional)) {
    const global = scenarios[name];
    for (const k of Object.keys(counts)) global.counts[k] += counts[k];
    for (const place of places) global.places.add(place);
    for (const route of routes) global.routes.add(route);
    for (const start of regional[name].starts) global.starts.add(start);
    for (const line of regional[name].lines) global.lines.add(line);
    row[name + 'Separate'] = counts.separate;
    row[name + 'Gains'] = counts.after - counts.before;
    row[name + 'Routes'] = routes.size;
    row[name + 'Places'] = places.size;
  }
  summary.push(row);
}
console.table(summary);
console.log({ tiles, routes });
for (const [name, { counts, places, routes, starts, lines }] of Object.entries(scenarios)) {
  assert.ok(counts.after > counts.before);
  assert.ok(counts.separate > 0 && starts.size > 0 && lines.size > 0);
  console.log(name, { ...counts, gained: counts.after - counts.before,
    separateRoutes: lines.size, separateStarts: starts.size,
    affectedRoutes: routes.size, affectedPlatforms: places.size });
}
