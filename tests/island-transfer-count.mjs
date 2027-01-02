import assert from 'node:assert/strict';
import { piers } from '../public/journey/islands/piers.js';
import { arrivalSummaries, destinationBoard, mainlandTrips, edges, itineraries, leg, next } from '../public/journey/islands/network.js';
import { prepare, remaining } from '../public/journey/islands/connections.js';
import { before, lastConnection, mainlandOptions } from '../public/journey/islands/return-window.js';

// At 16:00 the via-Sanisu route reaches Jeju earlier, but it cannot
// improve the following morning's departure to Mokpo. The destination
// matters: for a passenger ending in Jeju the extra link is still useful.
const fromMara = itineraries('mara', 960);
const jeju = fromMara.find(q => q.to === 'jeju');
const mokpo = fromMara.find(q => q.to === 'mokpo');
assert.deepEqual(prepare(jeju).stops, ['mara', 'sani', 'unjin', 'jeju']);
assert.equal(jeju.end, 1145);
assert.deepEqual(prepare(mokpo).stops, ['mara', 'unjin', 'jeju', 'mokpo']);
assert.equal(mokpo.end, 1440 + 675);
assert.deepEqual(itineraries('mara', 960, { target: 'mokpo' }), [mokpo]);
assert.equal(remaining(prepare(mokpo), 960).end, mokpo.end);
const exit = mainlandOptions('mara', 960).find(r => r.to === 'mokpo');
assert.deepEqual(exit.legs, mokpo.legs);

// Reversing a deadline has the same issue: a connection later in the
// journey can leave later without buying any more time at Wando.
const last = lastConnection('wando', 'mara', 825);
assert.deepEqual(prepare(last).stops, ['wando', 'jeju', 'unjin', 'mara']);
assert.ok(last.end <= 825);
assert.ok(remaining(prepare(last), last.start).end <= 825);

// Enumerate simple paths independently. All links take positive time,
// and waiting at a pier is allowed, so cycling never improves an answer.
// Unlike the production search this follows even dominated prefixes.
function oracle(start, minute, backwards) {
  const answer = new Map();
  const visiting = new Set([start]);
  function walk(id, time, count) {
    for (const edge of edges(id)) {
      const nextId = edge.to;
      if (visiting.has(nextId)) continue;
      const slot = backwards ? before(leg(nextId, id), time) : next(edge, time);
      if (!slot) continue;
      const value = backwards ? slot.start : slot.end;
      const prior = answer.get(nextId);
      if (!prior || (backwards ? value > prior.value : value < prior.value) ||
          (value === prior.value && count < prior.count)) {
        answer.set(nextId, { value, count });
      }
      visiting.add(nextId);
      walk(nextId, value + (backwards ? -15 : 15), count + 1);
      visiting.delete(nextId);
    }
  }
  walk(start, minute, 1);
  return answer;
}

const times = [0, 389, 390, 405, 675, 825, 959, 960, 961, 1080, 1081, 1439];
for (const id of Object.keys(piers)) {
  for (const time of times) {
    const expected = oracle(id, time, false);
    const actual = itineraries(id, time);
    // A saved or direct trip supplies its own details. Both selectors
    // must still present identical ordering and transfer indicators.
    const options = actual.map(q => ({ to: q.to, legs: q.legs.length }));
    const board = destinationBoard(id, time, 'unknown', false);
    assert.deepEqual(board.options, options);
    assert.deepEqual(board.trip, actual[0]);
    const saved = destinationBoard(id, time, null, true);
    assert.equal(saved.trip, null);
    assert.deepEqual(saved.options.map(({ to, legs }) => ({ to, legs })), options);
    const exits = itineraries(id, time, { exitOnly: true }).filter(q => !piers[q.to].island);
    assert.deepEqual(mainlandTrips(id, time), exits);
    const atlas = new Map(Array.from(arrivalSummaries(id, time), r => [r.to, r]));
    assert.equal(actual.length, expected.size);
    assert.equal(atlas.size, expected.size);
    for (const trip of actual) {
      const match = expected.get(trip.to);
      assert.equal(trip.end, match.value);
      assert.equal(trip.legs.length, match.count);
      assert.equal(atlas.get(trip.to).legs, match.count);
      assert.equal(atlas.get(trip.to).end, match.value);
      const [directed] = itineraries(id, time, { target: trip.to });
      assert.equal(directed.end, match.value);
      assert.equal(directed.legs.length, match.count);
      assert.deepEqual(directed, trip);
    }
    if (actual.length) {
      const last = actual.at(-1);
      assert.deepEqual(destinationBoard(id, time, last.to, false).trip, last);
    }
    const reverse = oracle(id, time, true);
    for (const from of expected.keys()) {
      const match = reverse.get(from);
      const route = lastConnection(from, id, time);
      if (!match) {
        assert.equal(route, null);
        continue;
      }
      assert.equal(route.start, match.value);
      assert.equal(route.legs.length, match.count);
      assert.ok(route.end <= time);
    }
  }
}
console.log('Island transfer counts match all simple paths, forward and backward');
