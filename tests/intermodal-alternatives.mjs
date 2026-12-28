import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { alternatives } from '../public/phone/intermodal/alternatives.js';
import { prepare, search } from '../public/phone/intermodal/route.js';
import { decode } from '../public/phone/intermodal/service.js';

const read = file => readFileSync(new URL('../public/data/intermodal/' + file, import.meta.url));
const directory = JSON.parse(read('directory.json'));
const tables = directory.modes.map(meta => decode(Uint8Array.from(read(meta.filename)).buffer, meta));
const network = prepare(directory, tables);
const station = (name, rail) => {
  const id = directory.stops.findIndex(([s], i) => name === s && (i >= network.rail) === rail);
  assert.notEqual(id, -1);
  return id;
};
const request = Object.freeze({
  from: station('안동', true), to: station('청송', false), weekday: 0, minute: 360, transfers: 0
});
assert.deepEqual(search(network, request), []);
const andong = station('안동', false);
const [coach] = alternatives(directory, network, request);
assert.equal(coach.from, andong);
assert.equal(coach.to, request.to);
assert.equal(coach.fromMeters, 146);
assert.equal(coach.toMeters, 0);
assert.deepEqual(coach.journey, search(network, { ...request, from: andong })[0]);
assert.equal(coach.journey.legs.length, 1);
assert.equal(coach.journey.legs[0].mode, 'coach');
for (const [mode, table] of [['coach', tables[0]], ['rail', tables[1]]]) {
  const graph = prepare(directory, [table]);
  assert.deepEqual(alternatives(directory, graph, { ...request, mode }), mode === 'coach' ? [coach] : []);
}

const makeDirectory = points => ({
  stops: points.map(([x, z = 0]) => ['platform', x, z]),
  modes: [{ base: 0 }, { base: points.length }], walks: []
});
const line = (a, b, time, days = 127) => ({
  base: 0, days, flags: 0, line: 'bus', calls: [a, 0, 0, b, 10, 10], runs: [time]
});
const query = { from: 0, to: 1, weekday: 0, minute: 0, transfers: 0 };
const local = makeDirectory([[0], [30000], [3000, 4000], [3001, 4000], [29900], [29800], [30300],
  [30000, 5001], [0], [30100]]);
const routes = [
  line(2, 1, 10), line(3, 1, 0), line(0, 7, 0), // Exact radius included, outside excluded.
  line(0, 4, 60), line(0, 5, 60), line(0, 6, 90), // Smaller displacement wins arrival ties.
  line(8, 9, 35), // Different platform sharing origin coordinates.
  line(1, 0, 0) // Opposite direction is never an option.
];
const graph = prepare(local, [routes]);
const suggestions = alternatives(local, graph, query);
assert.deepEqual(suggestions.map(x => [x.from, x.to, x.fromMeters, x.toMeters, x.journey.arrive]), [
  [2, 1, 5000, 0, 20], [8, 9, 0, 100, 45], [0, 4, 0, 100, 70]
]);
for (const { journey, from, to } of suggestions) {
  assert.deepEqual(journey, search(graph, { ...query, from, to })[0]);
  assert.equal(journey.walking, 0);
}
assert.deepEqual(alternatives(local, graph, { ...query, to: 0 }), []);

// The original service day still applies at both alternate endpoints.
const overnight = prepare(local, [[line(2, 4, 15, 1), line(2, 5, 5, 2)]]);
const late = { ...query, weekday: 6, minute: 1430 };
const [next] = alternatives(local, overnight, late);
assert.equal(next.journey.depart, 1455);
assert.equal(next.journey.arrive, 1465);
assert.deepEqual(alternatives(local, overnight, { ...late, weekday: 4 }), []);

// Unreachable changes stay unavailable under direct-only and walking limits.
const mixed = makeDirectory([[0], [30000], [50], [14000], [14200], [30100]]);
mixed.modes[1].base = 4;
mixed.walks = [[3, 4, 200]];
const rail = { ...line(0, 1, 26), base: 4, line: 'train' };
const transfer = prepare(mixed, [[line(2, 3, 2)], [rail]]);
assert.deepEqual(alternatives(mixed, transfer, query), []);
assert.deepEqual(alternatives(mixed, transfer, { ...query, transfers: 1, maxWalk: 199 }), []);
const [change] = alternatives(mixed, transfer, { ...query, transfers: 1, maxWalk: 200 });
assert.deepEqual(change.journey.legs.map(leg => leg.mode), ['coach', 'walk', 'rail']);
assert.equal(change.journey.walking, 200);
assert.equal(change.fromMeters, 50);
assert.equal(change.toMeters, 100);

// Count searches in a dense town, even when every timetable misses the day.
const dense = makeDirectory([[0], [30000], ...Array.from({ length: 25 }, (_, i) => [i + 1])]);
const inactive = prepare(dense, [Array.from({ length: 25 }, (_, i) => line(i + 2, 1, 100, 8))]);
let attempts = 0;
const counted = { ...inactive, get paths() { attempts++; return inactive.paths; } };
assert.deepEqual(alternatives(dense, counted, query), []);
assert.equal(attempts, 0);
assert.deepEqual(alternatives(dense, counted, { ...query, transfers: 1 }), []);
assert.equal(attempts, 0);

// Calendar filtering must happen before the endpoint and search caps.
// A tenth boarding stop and a tenth arrival platform both have service.
for (const reverse of [false, true]) {
  const lines = Array.from({ length: 25 }, (_, i) =>
    reverse ? line(1, i + 2, 100, i === 9 ? 1 : 8) : line(i + 2, 1, 100, i === 9 ? 1 : 8));
  const q = reverse ? { ...query, from: 1, to: 0 } : query;
  for (const transfers of [0, 1]) {
    const choices = alternatives(dense, prepare(dense, [lines]), { ...q, transfers });
    assert.equal(choices.length, 1);
    assert.equal(reverse ? choices[0].to : choices[0].from, 11);
    assert.equal(choices[0].journey.arrive, 110);
  }
}

// A fully active town still gets at most eight full timetable searches.
const active = prepare(dense, [Array.from({ length: 25 }, (_, i) => line(i + 2, 1, 100))]);
const measured = { ...active, get paths() { attempts++; return active.paths; } };
assert.equal(alternatives(dense, measured, query).length, 3);
assert.equal(attempts, 8);
attempts = 0;
assert.equal(alternatives(dense, measured, { ...query, transfers: 1 }).length, 3);
assert.equal(attempts, 9);

// A Friday train boards downstream on Sunday and ends exactly at
// the inclusive 24-hour deadline. A later arrival misses the cutoff.
const friday = { ...line(2, 1, 2875, 32), calls: [0, 0, 0, 2, 5, 5, 1, 1445, 1445] };
assert.equal(alternatives(dense, prepare(dense, [[friday]]), query)[0].journey.arrive, 1440);
friday.calls[7]++;
friday.calls[8]++;
assert.deepEqual(alternatives(dense, prepare(dense, [[friday]]), query), []);

// All nearer terminals operate, but their first trips arrive later.
const early = prepare(dense, [Array.from({ length: 25 }, (_, i) => line(i + 2, 1, i === 14 ? 6 : 100))]);
assert.deepEqual(alternatives(dense, early, query).map(x => x.from), [16, 2, 3]);

// The rail stations themselves have no direct service in this window.
// The alternative is a coach between separate nearby endpoints.
const coastal = { ...query, from: station('센텀', true), to: station('마산', true), weekday: 2, minute: 1050 };
assert.deepEqual(search(network, coastal), []);
const [masan] = alternatives(directory, network, coastal);
assert.equal(masan.from, station('동래', false));
assert.equal(masan.to, station('마산고속버스터미널', false));
assert.ok(masan.fromMeters > 0 && masan.toMeters > 0);
assert.deepEqual(masan.journey, search(network, { ...coastal, from: masan.from, to: masan.to })[0]);

// Disconnected nearby platforms used to consume all eight searches before
// the rural coach could connect to a train.
const rural = { from: station('점촌', false), to: station('창원병원', false),
  minute: 480, weekday: 0, mode: 'any', transfers: 1, maxWalk: 750 };
assert.deepEqual(search(network, rural), []);
const [changwon] = alternatives(directory, network, rural);
assert.equal(changwon.from, rural.from);
assert.equal(changwon.to, station('창원중앙', true));
assert.equal(changwon.toMeters, 3607);
assert.deepEqual(changwon.journey.legs.map(leg => leg.mode), ['coach', 'walk', 'rail']);
assert.deepEqual(changwon.journey, search(network, { ...rural, to: changwon.to })[0]);

const goesan = { ...rural, from: station('괴산', false), to: station('서대전', true) };
assert.deepEqual(search(network, goesan), []);
const daejeon = alternatives(directory, network, goesan);
assert.equal(daejeon[0].from, goesan.from);
assert.equal(daejeon[0].to, station('대전', false));
assert.ok(daejeon.some(x => x.from === goesan.from && x.to === station('신흥동', false)));

// A dense terminal district can use all eight searches before the
// faster Daejeon rail connection. The Centum endpoint remains explicit.
const bexco = directory.stops.findIndex(([name, x, z]) => name === '벡스코' && x === 190232 && z === 266166);
assert.ok(bexco >= 0);
const evening = { from: station('대전청사', false), to: bexco, weekday: 1, minute: 1050, transfers: 1 };
assert.deepEqual(search(network, evening), []);
const [centum] = alternatives(directory, network, evening);
assert.equal(centum.from, station('대전', true));
assert.equal(centum.to, station('센텀', true));
assert.equal(centum.toMeters, 1619);
assert.equal(centum.journey.arrive, 1224);

// Eight closer connections leave a minute before the feeder can
// change. Only the ninth has a usable onward departure that day.
const lateChangeTown = makeDirectory([[0], [30000], [15000], ...Array.from({ length: 9 }, (_, i) => [30010 + i])]);
const timed = [line(0, 2, 20), ...Array.from({ length: 9 }, (_, i) => line(2, i + 3, i === 8 ? 38 : 37, 1))];
const one = { ...query, transfers: 1 };
const [lastBus] = alternatives(lateChangeTown, prepare(lateChangeTown, [timed]), one);
assert.equal(lastBus.to, 11);
assert.equal(lastBus.journey.arrive, 48);
assert.equal(lastBus.journey.transfers, 1);
lateChangeTown.stops.push(['change', 15065, 0]);
lateChangeTown.modes[1].base++;
lateChangeTown.walks = [[2, 12, 65]];
timed[9] = line(12, 11, 39, 1);
const curb = prepare(lateChangeTown, [timed]);
assert.equal(alternatives(lateChangeTown, curb, { ...one, maxWalk: 65 })[0].journey.arrive, 49);
assert.deepEqual(alternatives(lateChangeTown, curb, { ...one, maxWalk: 64 }), []);

// Eight closer candidates require two walks in succession. The ninth
// is a valid two-change journey via a repeated stop.
const crowded = makeDirectory([[0], [30000], [11000], [11100], [11200], [18000],
  ...Array.from({ length: 9 }, (_, i) => [30001 + i])]);
crowded.walks = [[2, 3, 100], [3, 4, 100]];
const services = [line(0, 2, 0), line(3, 5, 20), line(5, 14, 40),
  ...Array.from({ length: 8 }, (_, i) => line(4, 6 + i, 20))];
services[1].calls = [3, 0, 0, 5, 8, 8, 5, 10, 10];
const busy = prepare(crowded, [services]);
const two = { ...query, transfers: 2, maxWalk: 100 };
assert.throws(() => alternatives(crowded, busy, { ...two, transfers: Infinity }), RangeError);
assert.deepEqual(alternatives(crowded, busy, two).map(x => x.to), [14]);
assert.deepEqual(alternatives(crowded, busy, { ...two, maxWalk: 99 }), []);
assert.deepEqual(alternatives(crowded, busy, { ...two, transfers: 1 }), []);
assert.deepEqual(alternatives(crowded, busy, { ...two, mode: 'coach' }), []);
console.log('[PASS] nearby timetable alternatives, Andong-Cheongsong, mode limits and search budget');
