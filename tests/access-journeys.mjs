// Check every checkpoint against the full normalized sources, including
// districts that change mid-journey and stops without an assigned district.
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { assemble, publish } from '../scripts/regional-access/build.mjs';
import { buildJourneys, journeys, folder } from '../scripts/regional-access/journeys.mjs';
import { tuple } from '../scripts/regional-access/points.mjs';
import { journeyRows } from '../public/journey/regional-pass/access/packs.js';
import { atStop } from '../public/journey/regional-pass/access/ranking.js';

const source = assemble();
const files = buildJourneys(source);
publish(files, folder, true);
assert.deepEqual(readdirSync(folder).sort(), [...files.keys()].map(key=>key+'.json').sort());
const full = new Map([...source.byDistrict].map(([id, points]) => [id, points.map(tuple)]));
const cache = new Map(), requests = new Set();
function load(url) {
  assert(!requests.has(url.href), 'duplicate request in one visit');
  requests.add(url.href);
  const pack = /\/journeys\/(\d+)\.json$/.exec(url.pathname);
  if (pack) {
    const digest = createHash('sha256').update(files.get(pack[1])).digest('base64url');
    assert.equal(url.search, '?' + digest.slice(0, 6));
  }
  if (!cache.has(url.href)) cache.set(url.href, JSON.parse(readFileSync(url)));
  return cache.get(url.href);
}

const routes = journeys();
let stops = 0, served = 0, available = 0, cross = 0, maxRequests = 0;
for (const route of routes) {
  requests.clear();
  const rows = await journeyRows(route, undefined, load);
  maxRequests = Math.max(maxRequests, requests.size);
  const areas = new Set();
  route.stops.forEach((stop, i) => {
    const district = source.lookup({lat:stop[2], lon:stop[3]})?.id;
    const expected = atStop(full.get(district) || [], stop);
    assert.deepEqual(atStop(rows[i], stop), expected, route.id + ' ' + stop[0]);
    assert.ok(rows[i].every(row => row[0] === district));
    stops++;
    if (expected.length) {
      served++;
      areas.add(district);
    }
  });
  if (areas.size) available++;
  if (areas.size > 1) cross++;
  assert(requests.size <= 1 + 2 * areas.size);
}
assert.ok(available >= 759 && served >= 2204 && cross > 0);
const route = routes[0];
const {keys, ...legacy} = JSON.parse(files.get('index'));
assert.equal(keys.length, (files.size - 1) * 6);
const example = routes.find(r => legacy.routes[r.id].some(id => legacy.parts[id] !== undefined));
const fromIndex = index => url => {
  assert.equal(url.search, '');
  return url.pathname.endsWith('/index.json') ? index : JSON.parse(readFileSync(url));
};
requests.clear();
assert.deepEqual(await journeyRows(example, undefined, fromIndex(legacy)), await journeyRows(example, undefined, load));
await assert.rejects(journeyRows(example, undefined, fromIndex({...legacy, keys: ''})), /supplement key/);
const controller = new AbortController();
requests.clear();
await assert.rejects(journeyRows(route, controller.signal, url => {
  controller.abort();
  return load(url);
}), {name:'AbortError'});
assert.equal(requests.size, 1);
await assert.rejects(journeyRows(route, undefined, () => ({version:2})), /Unknown journey/);
await assert.rejects(journeyRows(route, undefined, url => {
  if (url.pathname.endsWith('/index.json')) return JSON.parse(readFileSync(url));
  throw Error('offline');
}), /offline/);
assert.equal((await journeyRows(route)).length, route.stops.length);
console.log('[PASS] regional facilities', {routes:routes.length, available, stops, served, cross, maxRequests});
