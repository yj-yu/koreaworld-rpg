import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildRail } from '../tools/intermodal/rail.mjs';

const { stops, trips, source } = buildRail();
const timetable = JSON.parse(readFileSync(new URL('../data/transit/regional-trains.json', import.meta.url)));
assert.match(source, /2026-09-08 to 2026-11-13/);
assert.match(source, /CC BY 4\.0/);
assert.equal(stops.length, 272);
assert.equal(trips.length, 1080);
assert.equal(trips.reduce((n, t) => n + t.calls.length, 0), 11439);
assert.equal(trips.filter(t => t.calls.at(-1)[1] >= 1440).length, 58);

// Every emitted boarding and alighting point must be present in the timetable.
// The minutes of a passing train at a tile boundary are never a passenger call.
const used = new Set();
for (const [index, trip] of trips.entries()) {
  const [type, number, mask, , calls] = timetable.trains[index];
  assert.equal(trip.line, `${timetable.types[type]} ${number}`);
  assert.equal(trip.estimated, false);
  assert.deepEqual(trip.calls, calls);
  for (let day = 0; day < 7; day++) {
    assert.equal((trip.days >> day) & 1, (mask >> ((day + 1) % 7)) & 1);
  }
  for (const [station] of trip.calls) used.add(station);
}
assert.equal(used.size, stops.length);
const byLine = new Map(trips.map(trip => [trip.line, trip]));
assert.equal(byLine.size, trips.length);
const callsAt = line => byLine.get(line).calls.map(([station, a, d]) => [stops[station][0], a, d]);

assert.equal(byLine.get('KTX 131').days, 1, 'Monday only');
assert.equal(byLine.get('KTX 9631').days, 64, 'Sunday only');
assert.equal(byLine.get('KTX 172').days, 96, 'weekends');
assert.deepEqual(callsAt('KTX 1').slice(2, 5), [
  ['대전', 372, 374], ['동대구', 416, 418], ['경주', 435, 436],
]);
assert.deepEqual(callsAt('KTX 76').slice(-2), [['서울', 1424, 1429], ['행신', 1446, 1446]]);
// Track data has a gap near Mokpo. The published calls still apply.
assert.deepEqual(callsAt('무궁화호 1451').slice(-3), [
  ['함평', 1379, 1380], ['일로', 1392, 1393], ['목포', 1404, 1404],
]);
console.log(`[PASS] intermodal rail: ${stops.length} stations, ${trips.length} trips, 11439 calls`);
