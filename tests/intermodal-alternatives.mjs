import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { alternatives } from '../public/phone/intermodal/alternatives.js';
import { prepare, search, searchBatch } from '../public/phone/intermodal/route.js';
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

// The only useful feeder can be beyond the 16 bits of the multi-change
// topology scan. Every nearer stop has a service but misses the change.
for (const reverse of [false, true]) {
  const hub = dense.stops.length;
  const town = { ...dense, stops: [...dense.stops, ['hub', 15000, 0]], modes: [{ base: 0 }, { base: hub + 1 }] };
  const feeders = Array.from({ length: 25 }, (_, i) => reverse
    ? line(hub, i + 2, i === 20 ? 118 : 117, 1)
    : line(i + 2, hub, i === 20 ? 100 : 101, 1));
  const g = prepare(town, [[...feeders, reverse ? line(1, hub, 100, 1) : line(hub, 1, 118, 1)]]);
  const q = { ...query, from: reverse ? 1 : 0, to: reverse ? 0 : 1, transfers: 1, minute: 90 };
  const choices = alternatives(town, g, q);
  assert.equal(choices.length, 1);
  assert.equal(reverse ? choices[0].to : choices[0].from, 22);
  assert.equal(choices[0].journey.arrive, 128);
}

// A tenth platform near Centum restores both directions to Haeinsa.
// The 4.9 km to Dongnae remains an explicit change of endpoint.
for (const reverse of [false, true]) {
  const origin = station('센텀', true), abbey = station('해인사', false);
  const q = { ...request, from: reverse ? abbey : origin, to: reverse ? origin : abbey, transfers: 1 };
  assert.deepEqual(search(network, q), []);
  const [best] = alternatives(directory, network, q);
  assert.equal(reverse ? best.to : best.from, station('동래', false));
  assert.equal(reverse ? best.toMeters : best.fromMeters, 4878);
  assert.equal(best.journey.arrive, reverse ? 700 : 717);
  assert.deepEqual(best.journey, search(network, { ...q, from: best.from, to: best.to })[0]);
}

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
// Eight closer destinations miss the last change by one minute.
// The ninth can be reached within the same origin scan.
const interchange = makeDirectory([[0], [30000], [10000], [20000],
  ...Array.from({ length: 9 }, (_, i) => [30001 + i])]);
const lastRuns = prepare(interchange, [[line(0, 2, 0, 1), line(2, 3, 18, 1),
  ...Array.from({ length: 9 }, (_, i) => line(3, 4 + i, i === 8 ? 36 : 35, 1))]]);
for (const transfers of [2, 3]) {
  const options = alternatives(interchange, lastRuns, { ...query, transfers });
  assert.deepEqual(options.map(x => [x.to, x.journey.arrive]), [[12, 46]]);
}

// Jecheon has a second terminal by the express stop. Sadang and several
// nearby alternatives have walking transfers. A per-pair scan cap used
// to hide the same-evening coach to Seoul Gyeongbu behind overnight trips.
const lateCoach = { from: station('제천고속버스터미널', false),
  to: directory.stops.findIndex(([name, x]) => name === '사당역' && x === 353),
  weekday: 0, minute: 1210, mode: 'any', maxWalk: 750, transfers: 3 };
assert.deepEqual(search(network, lateCoach), []);
const [sameDay] = alternatives(directory, network, lateCoach);
assert.deepEqual([sameDay.from, sameDay.to, sameDay.journey.arrive],
  [station('제천', false), station('서울경부', false), 1337]);

// The tenth destination near Centum is still within the 5 km limit.
const toCentum = { ...lateCoach, from: directory.stops.findIndex(([name, x]) => name === '수산' && x === 152527),
  to: station('센텀', true), weekday: 1, minute: 978, transfers: 2 };
assert.deepEqual(search(network, toCentum), []);
const [fast] = alternatives(directory, network, toCentum);
assert.deepEqual([fast.fromMeters, fast.to, fast.journey.arrive],
  [16, station('동래', false), 1158]);

// A walk to platform 2 is a valid change for 3 but cannot be the
// approach to 2 itself. No ride to 2 is valid in this network.
const loop = makeDirectory([[0], [20000], [20100], [30000]]);
loop.modes[1].base = 2;
loop.walks = [[1, 2, 100]];
const hop = (a, b, t) => ({ ...line(a, b, t), base: 2 });
const around = prepare(loop, [[line(0, 1, 0)], [hop(0, 1, 25), hop(1, 0, 50)]]);
const walkQuery = { ...query, transfers: 2, mode: 'any', maxWalk: 100 };
const both = [{ from: 0, to: 2 }, { from: 0, to: 3 }];
const shared = searchBatch(around, walkQuery, both, 2);
assert.equal(shared.get(both[0]), undefined);
assert.equal(shared.get(both[1]).arrive, 35);
assert.equal(searchBatch(around, walkQuery, both, 1).has(both[0]), false);

// With another footpath, the exact retry must recover the later legal
// arrival instead of discarding this destination along with its loop.
const detour = makeDirectory([[0], [20000], [31000], [20100], [31100]]);
detour.modes[1].base = 3;
detour.walks = [[1, 3, 100], [2, 4, 100]];
const train = (a, b, t) => ({ ...line(a, b, t), base: 3 });
const via = prepare(detour, [[line(0, 1, 0), line(0, 2, 45)],
  [train(0, 1, 25), train(1, 0, 50), train(1, 0, 80)]]);
const goals = [{ from: 0, to: 3 }, { from: 0, to: 4 }];
const retry = searchBatch(via, walkQuery, goals, 2);
assert.equal(retry.get(goals[0]).arrive, 90);
assert.equal(retry.get(goals[1]).arrive, 35);
for (const pair of goals) assert.deepEqual(retry.get(pair), search(via, { ...walkQuery, ...pair })[0]);
console.log('[PASS] nearby timetable alternatives, Andong-Cheongsong, mode limits and search budget');
