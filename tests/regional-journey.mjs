import assert from 'node:assert/strict';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { catalog, preparePack, closest, localBoards, hubType } from '../public/phone/transit/catalog.js';
import { createRide, directLeg, clock, roadDiagram } from '../public/phone/transit/ride.js';
import { record, readJournal, progress } from '../public/phone/transit/journal.js';
import { findStops } from '../public/phone/transit/directory.js';

const raw = {
  id: 'coast', name: 'Coast',
  stops: ['Port', 'Village', 'Village', 'Station'].map((name, i) => ({
    id: 's' + i, name, lat: 36, lon: 129 + [0, .01, .0102, .02][i]
  })),
  routes: [
    { name: 'A', stops: [0, 1, 0, 3], offsets: [0, 4, 9, 15], departures: [600, 710] },
    { name: 'B', stops: [2, 3], offsets: [0, 3], departures: [610] }
  ]
};
const project = (lat, lon) => [(lon - 129) * 90000, (36 - lat) * 111000];
raw.stops[0].shelter = [4, 2];
raw.stops[1].shelter = [1, 2];
const county = preparePack({ ...raw, id: 'osm-1', name: '청송', routes: [
  { name: 'A', kind: 'bus', stops: [0, 1] },
  { ...raw.routes[1], kind: 'bus' }
] }, 'osm-1', project);
assert.equal(county.routes[0].kindEstimated, true);
assert.equal(county.routes[1].kind, 'bus');
assert.equal(createPlanner(county).board(0, 1201)[0].ended, true);
const pack = preparePack(raw, 'coast', project);
assert.equal(pack.stops[0].x, 4);
assert.ok(Math.abs(pack.stops[1].x - 900) < .01);
assert.throws(() => preparePack(raw, 'wrong', project));
assert.throws(() => preparePack({ ...raw, routes: [{ stops: [0, 4] }] }, 'coast', project));
assert.equal(closest(pack.stops, { x: 913, z: 0 })[0][0].index, 2);
// Repeated replacements must never overwrite a neighbour or reverse ties.
{
  const stops = Array.from({ length: 160 }, (_, i) => ({ index: i, x: 80 - (i >> 1), z: 0 }));
  const priority = s => s.index % 7 === 0 ? 0 : 1 + s.index % 3;
  const origin = { x: 0, z: 0 };
  const sorted = stops.filter(priority).sort((a, b) => priority(b) - priority(a) || a.x - b.x);
  for (const size of [0, 1, 4, 8, 14, 200]) {
    assert.deepEqual(closest(stops, origin, priority, size), sorted.slice(0, size).map(s => [s, s.x]));
  }
}

const names = findStops(pack, pack.stops[0], 'Village', v => v, (v, q) => v.toLowerCase().includes(q));
assert.deepEqual(names.map(([s]) => s.index), [1, 2]);
assert.equal(hubType('광장지역'), null);
assert.equal(hubType('포항역앞'), 'rail');
assert.equal(hubType('여객선터미널'), 'port');
assert.equal(hubType('시외버스터미널'), 'coach');
const listed = catalog([{ name: 'far', bbox: [126, 35, 127, 36] }, { name: 'near', bbox: [128, 36, 130, 37] }],
  { lat: 36, lon: 129, kx: 90000, kz: 111000 }, { x: 0, z: 0 });
assert.equal(listed[0].name, 'near');
const requests = [];
const boards = await localBoards({ x: -8, z: 50 }, async path => {
  requests.push(path);
  if (path.startsWith('data/')) return { k: [-1, 0, 0, 0, 8, 8] };
  return [[path.includes('-1') ? -80 : 70, 500, 0, 0, 'Same name']];
});
assert.equal(requests.length, 3);
assert.equal(boards.length, 2);
assert.equal(boards[0][1], 0);

const planner = createPlanner(pack);
const [run, secondVisit] = planner.board(0, 599);
assert.equal(secondVisit.index, 2);
assert.equal(directLeg(pack, planner, secondVisit, 3).arrive, 615);
assert.equal(directLeg(pack, planner, run, 0), null);
const direct = directLeg(pack, planner, run, 3);
const ride = createRide(pack, planner, direct);
assert.equal(ride.road, null);
assert.equal(roadDiagram(null), '');
assert.match(roadDiagram({ points: [[3, 2], [3, 40]] }), /polyline/);
assert.equal(await ride.alight(() => assert.fail('early exit')), null);
ride.advance();
ride.requestStop();
assert.equal(ride.remaining, 1);
ride.advance();
assert.equal(ride.minute, 609);
assert.equal(ride.next, null);
assert.equal(await ride.alight(async () => false), null);
await assert.rejects(ride.alight(async () => { throw Error('offline'); }));
assert.equal(ride.busy, false);
const first = ride.alight(async () => true);
assert.equal(await ride.alight(() => assert.fail('double exit')), null);
assert.equal((await first).end, 2);
assert.equal(ride.completed, true);
assert.equal(clock(1442), '+1 00:02');
assert.equal(clock(null), '');

const plan = planner.plan(0, 3, 599);
assert.deepEqual(plan.legs.map(l => l.type), ['bus', 'walk', 'bus']);
let save;
for (const [i, leg] of plan.legs.entries()) {
  if (leg.type !== 'bus') continue;
  const transfer = createRide(pack, planner, leg);
  transfer.advance(true);
  const done = await transfer.alight(s => s.index === leg.to);
  save = record(save, pack, { ...done, transfer: i > 0 }, Date.now());
}
const saved = readJournal(JSON.parse(JSON.stringify(save)));
assert.deepEqual(progress(saved, pack.name), { regions: 1, lines: 2, transferred: true });
assert.deepEqual(readJournal({ version: 1, trips: [null, {}, { ...saved[0], time: 1e99 }] }), []);
for (let i = 0; i < 35; i++) save = record(save, pack, direct, i + 1);
assert.equal(save.trips.length, 30);
assert.equal(save.trips.at(-1).time, 6);
console.log('PASS regional platforms, early exit, transfer, failed travel, double taps and journal recovery');
