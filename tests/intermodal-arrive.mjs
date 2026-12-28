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
