import assert from 'node:assert/strict';
import { rounds, dispatch, itinerary } from '../public/journey/kiln/trade/convoy.js';

// Compare the half-hour display to interval intersections from the
// route ledger, including two vehicles headed in opposite directions.
function overlap(a, b) {
  const hits = [];
  for (const first of a.trip.events) {
    if (!first.link) continue;
    for (const second of b.trip.events) {
      if (!second.link) continue;
      const road = new Set([first.link.from, first.link.to]);
      if (!road.has(second.link.from) || !road.has(second.link.to)) continue;
      const start = Math.max(first.depart, second.depart);
      const end = Math.min(first.arrival, second.arrival);
      for (let t = start; t < end; t++) hits.push(t);
    }
  }
  return hits;
}

let total = 0, safe = 0, late = 0, reverse = 0;
for (const index of rounds.keys()) {
  const game = dispatch(index);
  const [left, right] = game.choices;
  const destinations = new Set([...left[0][0].stops, ...right[0][0].stops]);
  assert.equal(destinations.size, 4);
  assert.equal(game.stars(game.check([[0, 0], [0, 0]])), 0);
  for (const cart of game.choices) {
    for (const plan of cart.flat().filter(Boolean)) {
      assert.deepEqual(plan.stops, cart[0][0].stops);
      assert.equal(plan.slots.filter(Boolean).length, plan.finish);
      assert.equal(plan.slots.filter(step => step?.sell).length, 2);
      assert.equal(plan.trip.state.rack.length, 0);
      assert.equal(plan.trip.state.at, 0);
    }
  }
  let optimum = Infinity;
  const valid = [];
  for (const [i, a] of left.entries()) for (const [j, b] of right.entries()) {
    for (const [l, first] of a.entries()) for (const [r, second] of b.entries()) {
      const settings = [[i, l], [j, r]];
      const answer = game.check(settings);
      total++;
      if (!first || !second) {
        late++;
        assert.equal(answer, null);
      } else {
        const hits = overlap(first, second);
        assert.deepEqual(answer.collisions, hits);
        for (const time of hits) if (first.slots[time].at === second.slots[time].to) reverse++;
        if (!hits.length) {
          safe++;
          const cost = Math.max(first.finish, second.finish) * 10 + l + r;
          optimum = Math.min(optimum, cost);
          valid.push([cost, answer]);
        } else assert.equal(game.stars(answer), 0);
      }
      // Even a schedule missing a deadline must be repairable one field at a time.
      const copy = settings.map(pair => pair.slice());
      for (let n = 0; n < 4; n++) {
        const hint = game.suggest(copy);
        if (!hint) break;
        copy[hint.i][hint.j] = hint.value;
      }
      assert.equal(game.stars(game.check(copy)), 3);
      assert.equal(game.suggest(copy), undefined);
    }
  }
  assert.ok(valid.length);
  for (const [cost, attempt] of valid) {
    const expected = cost === optimum ? 3 : Math.floor(cost / 10) === Math.floor(optimum / 10) ? 2 : 1;
    assert.equal(game.stars(attempt), expected);
  }
  for (const delay of [null, '2', 1.5, 5, -1]) assert.equal(itinerary(game.map, left[0][0].route, delay), null);
  for (const route of ['10', '1x', '0', '7x0', '1xx0', 'w1x0']) assert.equal(itinerary(game.map, route, 0), null);
}
assert.ok(reverse && late);
console.log({ puzzles: rounds.length, total, safe, late, reverse });
