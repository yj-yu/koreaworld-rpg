import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepare, search, searchBatch } from '../public/phone/intermodal/route.js';
import { decode, nextRun, previousRun } from '../public/phone/intermodal/service.js';
import { departures } from '../public/phone/intermodal/board.js';

const read = file => readFileSync(new URL('../public/data/intermodal/' + file, import.meta.url));
const directory = JSON.parse(read('directory.json'));
const tables = directory.modes.map(meta => {
  const buffer = Uint8Array.from(read(meta.filename)).buffer;
  const rows = decode(buffer, meta);
  assert.equal(rows.length, meta.marker);
  assert.throws(() => decode(buffer, { ...meta, marker: meta.marker + 1 }));
  assert.throws(() => decode(buffer.slice(0, -2), meta));
  return rows;
});
const graph = prepare(directory, tables);
const stop = (name, mode) => {
  const id = directory.stops.findIndex(([s], i) => s === name && (mode === 'rail') === (i >= graph.rail));
  assert.notEqual(id, -1, name);
  return id;
};

// Independent reference: expand every departure, including each adjacent
// service day. Never call nextRun, use the production stop index or prune
// by a previous round. Each round ends with exactly one more vehicle.
function reference(dir, rows, query) {
  const { from, to, weekday, minute, mode = 'any', transfers = 2, maxWalk = 750 } = query;
  const answer = [], limit = minute + 1440;
  const blank = () => Array(dir.stops.length).fill(Infinity);
  let available = blank(), fastest = Infinity;
  available[from] = minute;
  for (let round = 0; round <= transfers; round++) {
    const arrivals = blank();
    for (const { days, calls, runs, base } of rows) {
      const type = base === dir.modes[1].base ? 'rail' : 'coach';
      if (mode !== 'any' && type !== mode) continue;
      for (const day of [-2, -1, 0, 1]) {
        if (!(days & (1 << ((weekday + 7 + day) % 7)))) continue;
        for (const run of runs) {
          const origin = 1440 * day + run;
          let boarded = false;
          for (let j = 0; j < calls.length; j += 3) {
            const id = base + calls[j];
            const arrival = origin + calls[j + 1], departure = origin + calls[j + 2];
            if (boarded && arrival <= limit) arrivals[id] = Math.min(arrivals[id], arrival);
            if (available[id] + (round ? 8 : 0) <= departure) boarded = true;
          }
        }
      }
    }
    if (arrivals[to] < fastest) {
      fastest = arrivals[to];
      answer.unshift([fastest, round]);
    }
    // Returning to the origin must not enable an initial access walk.
    // Walks are only available for changes at other stops.
    arrivals[from] = Infinity;
    available = arrivals.slice();
    if (mode !== 'any' || !maxWalk) continue;
    for (const [a, b, distance] of dir.walks) {
      if (distance > maxWalk) continue;
      const duration = Math.max(1, Math.ceil(distance / 65));
      if (a !== to) available[a] = Math.min(available[a], arrivals[b] + duration);
      if (b !== to) available[b] = Math.min(available[b], arrivals[a] + duration);
    }
  }
  return answer;
}

// Verify the complete post-search witness against actual runs, including
// the departure and arrival offsets at different visits to a loop.
function scheduled(rows, weekday, leg) {
  for (const { line, base, flags, calls, days, runs } of rows) {
    if (line !== leg.line || !!(flags & 1) !== leg.estimated) continue;
    for (let i = 0; i + 3 * leg.calls < calls.length; i += 3) {
      const j = i + 3 * leg.calls;
      if (calls[i] + base !== leg.from || calls[j] + base !== leg.to) continue;
      if ((!!(flags & 2) || (i > 0 && !!(flags & 1))) !== leg.departureEstimated) continue;
      const start = leg.depart - calls[i + 2];
      if (start + calls[j + 1] !== leg.arrive) continue;
      for (const run of runs) {
        const day = (start - run) / 1440;
        if (Number.isInteger(day) && (days & (1 << ((weekday + day + 7) % 7)))) return true;
      }
    }
  }
  return false;
}

function check(dir, prepared, rows, query) {
  const result = search(prepared, query);
  assert.deepEqual(result.map(r => [r.arrive, r.transfers]), reference(dir, rows, query), JSON.stringify(query));
  return validateLegs(prepared, rows, query, result);
}

function validateLegs(prepared, rows, query, result) {
  for (const route of result) {
    let stop = query.from, time = query.minute, walking = 0, rides = 0, walked = false;
    assert.equal(route.depart, route.legs[0].depart);
    for (const leg of route.legs) {
      assert.equal(leg.from, stop);
      if (leg.mode === 'walk') {
        assert.ok(rides && !walked);
        assert.equal(leg.depart, time);
        assert.equal(leg.arrive - time, Math.max(1, Math.ceil(leg.meters / 65)));
        assert.ok(leg.meters <= (query.maxWalk ?? 750));
        walked = true;
        walking += leg.meters;
      } else {
        assert.ok(scheduled(rows, query.weekday, leg), 'a scheduled run must support both ends of this leg');
        assert.ok(leg.depart >= time + (rides ? 8 : 0));
        assert.ok(leg.arrive >= leg.depart && leg.calls > 0);
        assert.equal(leg.mode, stop >= prepared.rail ? 'rail' : 'coach');
        if (query.mode && query.mode !== 'any') assert.equal(leg.mode, query.mode);
        rides++;
        walked = false;
      }
      stop = leg.to;
      time = leg.arrive;
    }
    assert.equal(walked, false);
    assert.equal(stop, query.to);
    assert.equal(route.arrive, time);
    assert.equal(route.walking, walking);
    assert.equal(route.transfers, rides - 1);
    assert.ok(time <= query.minute + 1440);
  }
  return result;
}

const rail = { from: stop('강릉', 'rail'), to: stop('부산', 'rail'), weekday: 0, minute: 360, mode: 'rail' };
const [east] = check(directory, graph, graph.rows, rail);
assert.deepEqual(east.legs.map(l => [l.line, l.depart, l.arrive]), [['KTX 804', 376, 511], ['KTX 21', 538, 676]]);
assert.ok(east.legs.every(l => !l.estimated && !l.departureEstimated));
assert.deepEqual(search(graph, { ...rail, transfers: 0 }), []);
assert.deepEqual(search(graph, { ...rail, mode: 'coach' }), []);

const rural = { from: rail.to, to: stop('청송', 'coach'), weekday: 0, minute: 360, transfers: 1 };
const [connection] = check(directory, graph, graph.rows, rural);
assert.deepEqual(connection.legs.map(l => [l.mode, l.depart, l.arrive]),
  [['rail', 418, 464], ['walk', 464, 469], ['coach', 490, 619]]);
// Both trains catch the same coach. KTX 12 saves 49 minutes at the
// origin, leaving 21 minutes at the coach terminal after the walk.
assert.equal(connection.legs[0].line, 'KTX 12');
assert.equal(connection.legs[2].depart - connection.legs[1].arrive, 21);
const [yeongju] = check(directory, graph, graph.rows, {
  from: stop('영주', 'coach'), to: stop('제천', 'coach'), weekday: 0, minute: 360
});
assert.deepEqual(yeongju.legs.map(l => [l.depart, l.arrive]), [[450, 490], [498, 574], [640, 692]]);
assert.equal(yeongju.legs[0].departureEstimated, false);
assert.equal(connection.legs[1].from, stop('동대구', 'rail'));
assert.equal(connection.legs[1].to, stop('동대구', 'coach'));
assert.equal(connection.walking, 272);
assert.equal(connection.legs[2].estimated, true);
assert.deepEqual(search(graph, { ...rural, maxWalk: 272 }), [connection]);
for (const options of [{ mode: 'rail' }, { mode: 'coach' }, { transfers: 0 }, { maxWalk: 0 }, { maxWalk: 271 }]) {
  assert.deepEqual(search(graph, { ...rural, ...options }), []);
}
for (const invalid of [{ from: -1 }, { to: graph.n }, { weekday: 7 }, { minute: 1440 },
  { transfers: 4 }, { mode: 'air' }, { maxWalk: 751 }]) {
  assert.throws(() => search(graph, { ...rural, ...invalid }), RangeError);
}
assert.deepEqual(search(graph, { ...rural, to: rural.from }), []);

// Walking to X first does not dominate a later ride to X: only someone
// stepping off a vehicle can walk onwards to a third platform.
const dir = { stops: Array(6), modes: [{ base: 0 }, { base: 6 }], walks: [[1, 2, 40], [2, 3, 40]] };
const ride = (a, b, d, t) => ({ base: 0, days: 127, flags: 0, line: 'local', runs: [d], calls: [a, 0, 0, b, t, t] });
const lines = [ride(0, 1, 0, 10), ride(0, 4, 0, 10), ride(4, 2, 20, 5), ride(3, 5, 34, 6)];
const journey = { from: 0, to: 5, weekday: 0, minute: 0, transfers: 2 };
// A last boarding must visit the destination after this platform. A
// previous visit alone should not trigger even a timetable lookup.
let lookups = 0;
const passed = { ...ride(5, 0, 10, 5), calls: [5, 0, 0, 0, 5, 5, 3, 10, 10],
  get runs() { lookups++; return [10]; } };
const loop = { ...ride(0, 5, 20, 20), calls: [0, 0, 0, 4, 3, 4, 5, 12, 15, 5, 20, 20] };
const [direct] = search(prepare(dir, [[passed, loop]]), { ...journey, transfers: 0 });
assert.equal(lookups, 0);
assert.equal(direct.arrive, 32);
assert.equal(direct.legs[0].calls, 2);

const [via] = check(dir, prepare(dir, [lines]), lines, journey);
assert.deepEqual(via.legs.map(l => l.to), [4, 2, 3, 5]);
assert.equal(via.arrive, 40);
assert.deepEqual(search(prepare(dir, [lines]), { ...journey, transfers: 1 }), []);
assert.equal(nextRun({ days: 64, runs: [1470] }, 0, 25, 60), 30);
assert.equal(nextRun({ days: 1, runs: [25] }, 6, 1438, 1465), 1465);
assert.equal(nextRun({ days: 1, runs: [25] }, 6, 1438, 1464), Infinity);

// A Friday service starts at Saturday 23:55, then dwells until Sunday
// 00:15. The board and journey planner must expose the same departure.
const late = { base: 0, line: 'overnight', flags: 0, days: 16, runs: [2875],
  calls: [0, 0, 0, 1, 15, 20, 2, 60, 60] };
const sunday = { weekday: 6, minute: 15, from: 1, to: 2, transfers: 0 };
const [night] = check(dir, prepare(dir, [[late]]), [late], sunday);
const { items } = departures([late], { ...sunday, id: 1 });
assert.equal(night.depart, 15);
assert.equal(night.depart, items[0].depart);
assert.equal(night.arrive, items[0].calls[0].arrive);
assert.deepEqual(search(prepare(dir, [[late]]), { ...sunday, minute: 16 }), []);
assert.equal(previousRun(late, 6, -5, -5), -5);
assert.equal(previousRun(late, 6, -4, 60), -Infinity);
const overlapping = { days: 65, runs: [20, 1470] };
assert.equal(previousRun(overlapping, 0, 15, 30), 30);
assert.equal(previousRun(overlapping, 0, 15, 29), 20);

// Both upstream vehicles must change to leave later. The one minute
// faster but interpolated trip cannot replace a published departure.
const connecting = [ride(0, 1, 10, 10), ride(0, 1, 50, 10),
  { ...ride(0, 1, 51, 9), flags: 3 }, ride(0, 1, 52, 9),
  ride(1, 2, 28, 10), ride(1, 2, 68, 10), ride(2, 5, 86, 10)];
const noFootpath = { ...journey, maxWalk: 0 };
const [tight] = check(dir, prepare(dir, [connecting]), connecting, noFootpath);
assert.deepEqual(tight.legs.map(l => l.depart), [50, 68, 86]);
assert.equal(tight.arrive, 96);
const fixed = connecting.filter(row => row.calls[0] || row.runs[0] === 10);
const [same] = check(dir, prepare(dir, [fixed]), fixed, noFootpath);
assert.deepEqual(same.legs.map(l => l.depart), [10, 28, 86], 'no pointless relocation of the wait');

// Seeded networks include duplicate platforms, asymmetric service masks,
// overnight origins, unequal arrival/departure offsets and zero-length links.
let seed = 91, comparisons = 0;
const roll = n => Math.floor(n * (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32);
for (let sample = 0; sample < 48; sample++) {
  const d = { stops: Array(8), modes: [{ base: 0 }, { base: 4 }], walks: [[1, 4, 0], [2, 6, 66], [3, 5, 360]] };
  const rows = Array.from({ length: 16 }, (_, r) => {
    const base = r < 8 ? 0 : 4;
    const a = roll(4), b = (a + 1 + roll(3)) % 4, c = (b + 1 + roll(3)) % 4;
    const t = 1 + roll(50), u = t + 2 + roll(40);
    return { line: 'line' + r, base, days: roll(127) + 1, flags: roll(4),
      runs: [roll(60), 300 + roll(120), 500 + roll(800), 1410 + roll(110), 2830 + roll(50)],
      calls: [a, 0, 0, b, t, t + 1, c, u, u] };
  });
  const prepared = prepare(d, [rows]);
  for (const minute of [0, 375, 1425]) for (let from = 0; from < 8; from++) {
    const pairs = Array.from({ length: 8 }, (_, to) => ({ from, to })).filter(p => p.to !== from);
    const batchQuery = { minute, weekday: sample % 7, transfers: 2 + (sample % 2),
      mode: ['any', 'rail', 'coach'][sample % 3], maxWalk: [0, 90, 360, 750][sample % 4] };
    const batch = searchBatch(prepared, batchQuery, pairs, 8);
    for (const pair of pairs) {
      const request = { ...batchQuery, ...pair };
      const trip = batch.get(pair);
      // Tied runs can be encountered in different orders as pruning varies.
      assert.deepEqual(trip && [trip.arrive, trip.transfers], reference(d, rows, request)[0]);
      if (trip) validateLegs(prepared, rows, request, [trip]);
    }
    for (let to = 0; to < 8; to++) {
      if (from === to) continue;
      const query = { minute, from, to, weekday: roll(7), transfers: roll(4),
        mode: ['any', 'any', 'rail', 'coach'][roll(4)], maxWalk: [0, 90, 360, 750][roll(4)] };
      check(d, prepared, rows, query);
      comparisons++;
    }
  }
}
console.log('[PASS] intermodal routing, Busan-Cheongsong rail/coach coverage and oracle comparisons', comparisons);
