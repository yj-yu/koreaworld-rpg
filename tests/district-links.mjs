import { readFileSync } from 'node:fs';
import { requestSites } from '../public/journey/district-sites-data.js';
import { encode, decode, merge } from '../public/journey/save-code.js';
import assert from 'node:assert/strict';
import { districtRows } from '../public/journey/district-tour-data.js';
import { walkRows } from '../public/journey/district-walk-data.js';
import { linkedRows } from '../public/journey/district-links.js';
import { circuitIndex, districtQuery, projectCircuit, resolveDistrict } from '../public/journey/district-tour-core.js';
import { createTourCore, REACH_M } from '../public/journey/tour-core.js';

const rows = districtRows();
const cities = rows.map(([id]) => ({ id, name: id.split(' ')[1] }));
const toXZ = (lat, lon) => [(lon - 127) * 88000, (38 - lat) * 111000];
const resolve = async (id, signal) => resolveDistrict(id, cities, toXZ, signal);
const index = done => circuitIndex(cities, { x: 0, z: 0 }, toXZ, done);
const links = linkedRows(rows);
assert.equal(links.length, 46);
for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1][0] < rows[i][0]);
const walks = new Set(walkRows().map(row => row[0]));
assert.equal(index({}).length, rows.length);
const seen = new Set();
for (const [a, b, row] of links) {
  const name = a + ' ↔ ' + b;
  const id = 'district:link:' + name;
  assert.equal(row[0], name);
  for (const city of [a, b]) {
    assert.doesNotMatch(city, /^(서울|경기|인천) /);
    assert.ok(!seen.has(city), city);
    seen.add(city);
    assert.ok(walks.has(city), 'no unlocking walk for ' + city);
    const area = city.split(' ')[1].replace(/[시군]$/, '');
    const matches = query => districtQuery(query)(name, name, row);
    assert.ok(matches(area), city);
    assert.ok(matches(area + row[1][0]), city);
    assert.ok(matches(row[5][0]), city);
    assert.ok(!matches('없는지역' + row[1][0]), city);
    const local = rows.find(r => r[0] === city).slice(1);
    assert.ok(row.slice(1).some(stop => local.some(s => s[0] === stop[0])), city);
    const entries = index({ ['district:walk:' + city]: 1 }).filter(e => e.city.id === name);
    assert.equal(entries.length, 1, city);
    assert.equal(entries[0].completed, false);
  }
  const done = { ['district:' + a]: 1, ['district:' + b]: 2 };
  assert.ok(!index(done).some(e => e.city.id === name));
  const route = await resolve(id);
  assert.equal(route.id, id);
  assert.equal(route.stops.length, 5);
  assert.equal(new Set(route.stops.map(s => s.name)).size, 5);
  for (const [i, stop] of route.stops.entries()) {
    const source = route.sources[i === 0 || i === 4 ? 0 : 1];
    assert.ok(source.stops.some(s => s.name === stop.name && s.x === stop.x && s.z === stop.z));
  }
  const saved = { tour: { done } };
  const tour = createTourCore([], saved, resolve);
  assert.equal(tour.startIfIdle(id, route), null);
  saved.tour.done['district:walk:' + b] = 3;
  const card = index(saved.tour.done).find(e => e.city.id === name);
  assert.deepEqual(projectCircuit(card.row, card.city, toXZ), route);
  assert.deepEqual(tour.startIfIdle(id, route), route);
  const [first, second, third, fourth, last] = route.stops;
  assert.equal(tour.step(second.x, second.z), null);
  assert.equal(tour.step(first.x + REACH_M + 1, first.z), null);
  assert.equal(tour.step(first.x, first.z).next.stop.name, second.name);
  assert.equal(tour.step(first.x, first.z), null);
  tour.stop();
  assert.deepEqual(tour.progress(id), [first.name]);
  tour.startIfIdle(id, route);
  assert.equal(tour.step(second.x, second.z).n, 2);

  // Rebuild the route from a persisted ID without opening the directory.
  const { data: copy } = await decode(await encode(saved));
  const resumed = createTourCore([], copy, resolve);
  await resumed.restore();
  assert.equal(resumed.next().stop.name, third.name);
  assert.equal(resumed.step(last.x, last.z), null);
  assert.equal(resumed.step(third.x, third.z).n, 3);
  assert.equal(resumed.step(fourth.x, fourth.z).n, 4);
  assert.equal(resumed.step(last.x, last.z, 100).done, true);
  assert.equal(copy.tour.done[id], 100);
  const joined = merge(copy, saved);
  assert.ok(!joined.tour.active);
  assert.ok(!joined.tour.paused?.[id]);
  const requests = [];
  const sites = await requestSites(route, toXZ, new AbortController().signal, async url => {
    requests.push(url);
    return { ok: true, json: async () => JSON.parse(readFileSync(url, 'utf8')) };
  });
  assert.equal(requests.length, 2);
  assert.deepEqual(sites.map(s => s[0]), route.stops.map(s => s.name));
  assert.equal(copy.tour.active, null);
  assert.equal(resumed.step(last.x, last.z, 101), null);
  assert.equal(resumed.startIfIdle(id, route), null);
  assert.equal(index(copy.tour.done).find(e => e.city.id === name).completed, true);
}

// Loading a single route must not read landmarks of any locked district.
const [from, to, firstRow] = links[0];
const guarded = rows.map(row => {
  if (row[0] === from || row[0] === to) return row;
  return new Proxy(row, { get(target, key) {
    assert.equal(key, '0', 'unexpected landmark access in ' + target[0]);
    return target[key];
  } });
});
assert.deepEqual(linkedRows(guarded, (a, b) => a === from && b === to), [links[0]]);
const key = 'district:link:' + firstRow[0];
assert.equal(resolveDistrict(key, cities.filter(c => c.id !== to), toXZ), null);
assert.equal(await resolve(key + ' ↔ '), null);
assert.equal(await resolve('district:link:' + to + ' ↔ ' + from), null);
assert.equal(await resolve(key, AbortSignal.abort()), null);
const unlocked = Object.fromEntries(links.map(([a]) => ['district:walk:' + a, 1]));
assert.equal(index(unlocked).length, rows.length + links.length);
// A space or punctuation inside a stop may be omitted, but a query
// must not join neighbouring landmarks.
const sample = ['강원 동해시', ['추암 촛대-바위'], ['망상해변'.normalize('NFD')]];
const search = term => districtQuery(term)(sample[0], '동해시', sample);
assert.ok(search('촛대바위'));
assert.ok(search('추암촛대'));
assert.ok(search('망상해변'));
assert.ok(!search('바위망상'));
console.log('Verified linked district circuits:', links.length);
