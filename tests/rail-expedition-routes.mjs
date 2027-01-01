import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRailCore } from '../public/journey/rail-core.js';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { unpackLedger } from '../public/journey/rail-ledger-core.js';
import { expeditions } from '../public/journey/rail-expedition-routes.js';

const data = JSON.parse(readFileSync(new URL('../public/journey/rail-ledger.json', import.meta.url)));
const project = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const rail = createRailCore(RAIL_DATA, project, {});
const profiles = unpackLedger(data, rail);
const trips = expeditions(rail, profiles);
const byId = new Map(trips.map(trip => [trip.id, trip]));
assert.equal(byId.size, trips.length);
assert.equal(trips.length, 9);
const visited = new Set();
const lines = new Set();
for (const {id, ko, en, introKo, introEn, stops} of trips) {
  assert.match(id, /^[a-z][a-z0-9-]*$/);
  for (const text of [ko, introKo]) assert.match(text, /[가-힣]/);
  for (const text of [en, introEn]) {
    assert.match(text, /[A-Za-z]/);
    assert.doesNotMatch(text, /[가-힣]/);
  }
  assert.ok(stops.length >= 4 && stops.length <= 6, id);
  for (const [i, station] of stops.entries()) {
    assert.equal(rail.stations[station.i], station);
    assert.equal(profiles.get(station)[0], station.name);
    assert.ok(!visited.has(station), station.name + ' occurs twice');
    visited.add(station);
    if (i) {
      const from = stops[i - 1];
      const shared = from.lines.filter(line => line.st.includes(station));
      assert.ok(shared.length, from.name + ' to ' + station.name + ' needs another interchange');
      for (const line of shared) lines.add(line.id);
    }
  }
}
assert.ok(lines.size >= 10, 'cover multiple branches of the rail network');
assert.deepEqual(rail.saved, {}, 'looking through the routes must not award stamps');
for (const station of visited) {
  assert.ok(rail.stamp(station.x, station.z, 1000).stamped.includes(station), station.name);
}

// Check the clues against the same ledger columns that the station card displays.
const records = id => byId.get(id).stops.map(station => profiles.get(station));
const dates = (row, kind) => {
  const result = [];
  for (let i = 3; i < row.length; i += 2) if (row[i + 1] === kind) result.push(row[i]);
  return result;
};
const moreOff = row => row[2] > row[1];
assert.equal(records('inland').filter(moreOff).length, 2);
assert.deepEqual(records('janghang').slice(0, 2).map(row => dates(row, 0)[0]), [19231101, 19231201]);
const honam = records('honam');
assert.equal(honam.filter(row => row[1] === Math.min(...honam.map(r => r[1]))).length, 1);
const pairs = records('jeolla');
for (let i = 0; i < pairs.length; i += 2) {
  assert.ok(dates(pairs[i], 0).some(date => dates(pairs[i + 1], 0).includes(date)));
}
assert.equal(records('southwest').filter(row => dates(row, 0).includes(19301225)).length, 2);
assert.deepEqual(records('southeast').map(moreOff), [false, true, true, true, true, true]);
assert.equal(records('donghae').find(row => row[1] > 100000)[0], '울진');
for (const row of records('mountains').slice(2, 4)) assert.ok(dates(row, 2).includes(19841201));
assert.deepEqual(records('gyeongbuk').slice(3, 5).map(row => dates(row, 0)[0]), [19241225, 19241001]);

const subset = new Map(profiles);
subset.delete(byId.get('mountains').stops[3]);
assert.deepEqual(expeditions(rail, subset).map(t => t.id), trips.filter(t => t.id !== 'mountains').map(t => t.id));
assert.deepEqual(expeditions(createRailCore(RAIL_DATA, project, {}), profiles), [], 'reject stale station identities');
console.log('[PASS] Rail expeditions', {trips: trips.length, stations: visited.size, lines: lines.size});
