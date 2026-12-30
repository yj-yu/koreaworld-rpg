import { readFileSync } from 'node:fs';
import { decode } from '../public/phone/intermodal/service.js';
import assert from 'node:assert/strict';
import { prepare } from '../public/phone/intermodal/route.js';
import { latest, nearbyDeadlines } from '../public/phone/intermodal/arrive.js';
import { clock } from '../public/phone/intermodal/views.js';

const data = { stops: Array(8), modes: [{ base: 0 }, { base: 4 }], walks: [[1, 4, 0], [2, 5, 66], [3, 6, 750]] };
const ride = (base, a, b, run, days = 127) => ({
  line: String(run), days, flags: 0, base, calls: [a, 0, 0, b, 10, 10], runs: [run]
});
const graph = prepare(data, [[ride(0, 0, 2, 1430, 64), ride(4, 1, 3, 10, 1)]], true);
const q = { from: 0, to: 7, weekday: 0, minute: 20, maxWalk: 66, transfers: 1 };
const [cross] = latest(graph, q);
assert.deepEqual(cross.legs.map(l => [l.mode, l.depart, l.arrive]),
  [['coach', -10, 0], ['walk', 0, 2], ['rail', 10, 20]]);
assert.equal(clock(-10), '-1 23:50');
assert.equal(clock(-1440), '-1 00:00');
for (const patch of [{ transfers: 0 }, { maxWalk: 65 }, { weekday: 1 }, { minute: 19 }, { mode: 'rail' }, { to: 0 }]) {
  assert.deepEqual(latest(graph, { ...q, ...patch }), []);
}
for (const patch of [{ transfers: 4 }, { minute: -1 }, { weekday: 7 }, { mode: 'boat' }, { maxWalk: 751 }]) {
  assert.throws(() => latest(graph, { ...q, ...patch }), RangeError);
}
const boundary = prepare(data, [[ride(0, 0, 1, 20, 64), ride(0, 0, 1, 21, 1)]], true);
assert.equal(latest(boundary, { ...q, to: 1 })[0].depart, -1420);
assert.deepEqual(latest(boundary, { ...q, to: 1, minute: 21 }), []);

// Independent forward enumeration. Expand every vehicle run across the
// service-day boundary and carry the first boarding time along each path.
function oracle(rows, { from, to, minute, weekday, transfers, maxWalk, mode }) {
  const edges = [];
  for (const { base, days, calls, runs } of rows) {
    if (mode !== 'any' && mode !== (base ? 'rail' : 'coach')) continue;
    for (let day = -3; day <= 0; day++) {
      if (!(days & (1 << ((weekday + day + 7) % 7)))) continue;
      for (const run of runs) {
        const start = day * 1440 + run;
        for (let i = 0; i < calls.length; i += 3) {
          const depart = start + calls[i + 2];
          if (depart < minute - 1440) continue;
          for (let j = i + 3; j < calls.length; j += 3) {
            const arrive = start + calls[j + 1];
            if (arrive <= minute) edges.push({ a: base + calls[i], b: base + calls[j], depart, arrive });
          }
        }
      }
    }
  }
  const results = [];
  let best = -Infinity;
  let front = edges.filter(e => e.a === from).map(e => ({ ...e, first: e.depart }));
  for (let round = 0; round <= transfers; round++) {
    let next = [];
    for (const leg of front) {
      if (leg.b === to) {
        best = Math.max(best, leg.first);
        continue;
      }
      if (leg.b === from || round === transfers) continue;
      for (const e of edges) {
        if (e.a === to || e.a === from) continue;
        let ready = leg.arrive + 8;
        if (e.a !== leg.b) {
          if (!maxWalk || mode !== 'any') continue;
          const walk = data.walks.find(([a, b]) => (a === leg.b && b === e.a) || (b === leg.b && a === e.a));
          if (!walk || walk[2] > maxWalk) continue;
          ready += Math.max(1, Math.ceil(walk[2] / 65));
        }
        if (ready <= e.depart) next.push({ ...e, first: leg.first });
      }
    }
    if (best > (results[0]?.[0] ?? -Infinity)) results.unshift([best, round]);
    front = next;
  }
  return results;
}

let seed = 249;
const roll = n => Math.floor((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32 * n);
for (let i = 0; i < 1200; i++) {
  const rows = Array.from({ length: 12 }, (_, id) => {
    const a = roll(4), b = (a + 1 + roll(3)) % 4, c = (b + 1 + roll(3)) % 4;
    return { line: String(id), base: id < 6 ? 0 : 4, days: 1 + roll(127), flags: roll(4),
      calls: [a, 0, 0, b, 13, 15, c, 40, 40], runs: [roll(90), 400 + roll(500), 1410 + roll(100), 2870] };
  });
  const from = roll(8);
  const request = { from, to: (from + 1 + roll(7)) % 8, weekday: roll(7), minute: roll(1440),
    mode: ['any', 'any', 'any', 'rail', 'coach'][roll(5)], transfers: roll(4), maxWalk: [0, 90, 750][roll(3)] };
  const routes = latest(prepare(data, [rows], true), request);
  assert.deepEqual(routes.map(r => [r.depart, r.transfers]), oracle(rows, request));
  for (const route of routes) {
    assert.equal(route.legs[0].from, from);
    assert.equal(route.legs.at(-1).to, request.to);
    assert.ok(route.arrive <= request.minute);
    for (const [j, leg] of route.legs.entries()) {
      const prev = route.legs[j - 1];
      if (prev) assert.equal(prev.to, leg.from);
      if (leg.mode === 'walk') {
        assert.equal(leg.depart, prev.arrive);
        assert.ok(leg.meters <= request.maxWalk);
        assert.equal(leg.arrive - leg.depart, Math.max(1, Math.ceil(leg.meters / 65)));
        continue;
      }
      if (prev) assert.ok(leg.depart >= prev.arrive + 8);
      const row = rows[+leg.line];
      assert.equal(leg.estimated, !!(row.flags & 1));
      assert.ok([0, 3].some(k => {
        const j = k + leg.calls * 3;
        if (row.base + row.calls[k] !== leg.from || row.base + row.calls[j] !== leg.to) return false;
        const start = leg.depart - row.calls[k + 2];
        if (start + row.calls[j + 1] !== leg.arrive) return false;
        return row.runs.some(run => {
          const day = (start - run) / 1440;
          return Number.isInteger(day) && row.days & (1 << ((request.weekday + day + 7) % 7));
        });
      }));
    }
  }
}
console.log('[PASS] arrival deadlines, overnight walks and 1200 forward comparisons');

const area = { ...data, stops: [0, 1, 2, 3, 4, 5, 6, 7].map(i => ['', i * 10000, 0]) };
area.stops[1][1] = 5000;
area.stops[6][1] = 69990;
const nearby = { ...q, from: 1, to: 6 };
assert.deepEqual(nearbyDeadlines(area, graph, nearby),
  [{ from: 0, to: 7, fromMeters: 5000, toMeters: 10, journey: cross }]);
for (const patch of [{ transfers: 0 }, { minute: 19 }, { maxWalk: 65 }, { mode: 'rail' }, { to: 1 }]) {
  assert.deepEqual(nearbyDeadlines(area, graph, { ...nearby, ...patch }), []);
}
area.stops[1][1]++;
assert.deepEqual(nearbyDeadlines(area, graph, nearby), []);
console.log('[PASS] alternative arrivals honour distance, deadline, transfer and walk limits');

// Eight closer terminals have incoming routes but no arrival in the window.
// The ninth is served by a train from the previous service day.
{
  const stops = [['Origin', 0, 0], ...Array.from({ length: 9 }, (_, i) => ['', 10000 + i * 50, 0])];
  const district = { stops, walks: [], modes: [{ base: 0 }, { base: 0 }] };
  const inactive = Array.from({ length: 8 }, (_, i) => ride(0, 0, i + 1, 30, 1));
  const overnight = ride(0, 0, 9, 1450, 64);
  const timetable = prepare(district, [[], [...inactive, overnight]], true);
  const request = { ...q, to: 1, mode: 'rail', transfers: 0 };
  const [expected] = latest(timetable, { ...request, to: 9 });
  assert.equal(expected.arrive, request.minute);
  assert.deepEqual(nearbyDeadlines(district, timetable, request),
    [{ from: 0, to: 9, fromMeters: 0, toMeters: 400, journey: expected }]);
  assert.deepEqual(nearbyDeadlines(district, timetable, { ...request, minute: 19 }), []);

  // Daily trains from a distant station do not use up the direct search
  // budget. A later intermediate stop must not hide a nearby boarding.
  stops.push(['Distant', 30000, 0]);
  const distant = inactive.map((_, i) => ride(0, 10, i + 1, 5));
  const through = { ...overnight, calls: [0, 0, 0, 10, 4, 5, 9, 10, 10] };
  const daily = prepare(district, [[], [...distant, through]], true);
  assert.deepEqual(nearbyDeadlines(district, daily, request),
    [{ from: 0, to: 9, fromMeters: 0, toMeters: 400, journey: latest(daily, { ...request, to: 9 })[0] }]);
}

// Compare a single direct search against every endpoint pair. Distinct
// distances make the ordering independent of iteration order for this grid.
{
  const stops = Array.from({ length: 16 }, (_, i) => ['', i < 4 ? i : 15000 + (i - 4) * 100, 0]);
  const grid = { stops, walks: [], modes: [{ base: 0 }, { base: stops.length }] };
  const rows = Array.from({ length: 70 }, (_, index) => ({
    line: String(index), base: 0, days: 1 + roll(127), flags: roll(4),
    calls: [roll(4), 0, 0, roll(4), 11, 13, 4 + roll(12), 29, 32, 4 + roll(12), 61, 61],
    runs: [roll(120), 620 + roll(300), 1440 + roll(80), 2800]
  }));
  const network = prepare(grid, [rows], true);
  for (const mode of ['coach', 'any', 'rail']) {
    for (let weekday = 0; weekday < 7; weekday++) {
      for (const minute of [0, 46, 720, 1439]) {
        const request = { from: 0, to: 4, transfers: 0, weekday, minute, mode };
        const all = [];
        for (let from = 0; from < 4; from++) {
          for (let to = 4; to < 16; to++) {
            if (from === request.from && to === request.to) continue;
            const [journey] = latest(network, { ...request, from, to });
            if (journey) all.push({ from, to, fromMeters: from, toMeters: (to - 4) * 100, journey });
          }
        }
        all.sort((a, b) => b.journey.depart - a.journey.depart ||
          (a.fromMeters + a.toMeters) - (b.fromMeters + b.toMeters));
        assert.deepEqual(nearbyDeadlines(grid, network, request), all.slice(0, 3));
      }
    }
  }
  for (const patch of [{ minute: 1440 }, { weekday: -1 }, { mode: 'boat' }, { maxWalk: 751 }]) {
    assert.throws(() => nearbyDeadlines(grid, network, { ...q, to: 4, transfers: 0, ...patch }), RangeError);
  }
}
console.log('[PASS] direct alternatives match exhaustive endpoint searches across 84 arrival windows');

// The ninth terminal is the only one reachable after a short interchange
// walk. Compare the full alternatives with separate destination searches,
// including two possible boarding points on the same service.
{
  const stops = [['Start', 0, 0], ['Next', 100, 0], ['Coach', 10000, 0], ['Rail', 10066, 0],
    ...Array.from({ length: 9 }, (_, i) => ['', 20000 + i * 50, 0]), ['Elsewhere', 40000, 0]];
  const directory = { stops, modes: [{ base: 0 }, { base: 3 }], walks: [[2, 3, 66]] };
  const feeder = { ...ride(0, 0, 2, 1430, 64), calls: [0, 0, 0, 1, 4, 5, 2, 10, 10] };
  const trains = Array.from({ length: 9 }, (_, i) => ride(3, i === 8 ? 0 : 10, i + 1, 10, 1));
  const network = prepare(directory, [[feeder], trains], true);
  const request = { ...q, to: 4 };
  for (const patch of [{}, { transfers: 2 }, { minute: 19 }, { maxWalk: 65 }, { mode: 'rail' }]) {
    const options = [];
    for (const from of [0, 1]) {
      for (let to = 4; to <= 12; to++) {
        const [journey] = latest(network, { ...request, ...patch, from, to });
        if (journey) options.push({ from, to, fromMeters: from * 100, toMeters: (to - 4) * 50, journey });
      }
    }
    options.sort((a, b) => b.journey.depart - a.journey.depart);
    assert.deepEqual(nearbyDeadlines(directory, network, { ...request, ...patch }), options);
  }
}

// Snapshot regression: the Dongnae coach stop is tenth by proximity to
// Centum. Other terminals have services, but none from these origins with
// a single change before Monday 18:00.
{
  const read = name => readFileSync(new URL('../public/data/intermodal/' + name, import.meta.url));
  const directory = JSON.parse(read('directory.json'));
  const tables = ['coach', 'rail'].map((mode, i) => {
    const bytes = read(mode + '.bin');
    return decode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      directory.modes[i], undefined, true);
  });
  const network = prepare(directory, tables, true);
  const station = name => directory.stops.findIndex(([label]) => label === name);
  const to = station('센텀'), dongnae = station('동래');
  for (const name of ['해인사', '용원', '하단역']) {
    const from = station(name);
    const request = { from, to, minute: 1080, weekday: 1, transfers: 1, mode: 'any', maxWalk: 750 };
    assert.deepEqual(latest(network, request), []);
    const [trip] = latest(network, { ...request, to: dongnae });
    assert.equal(trip.transfers, 1);
    const [choice] = nearbyDeadlines(directory, network, request);
    assert.equal(choice.from, from);
    assert.equal(choice.to, dongnae);
    assert.deepEqual(choice.journey, trip);
  }
}
console.log('[PASS] nearby deadlines include distant transfers in dense station areas');
