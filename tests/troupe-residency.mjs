import assert from 'node:assert/strict';
import { advance, preview, departure, ticket, resumeTour } from '../public/journey/troupe/circuit.js';
import { residencies } from '../public/journey/troupe/residencies.js';
import { collectStamp, standing, souvenir, souvenirs } from '../public/journey/troupe/residence-book.js';
import { traceResidency, travelLeg, planStamp } from '../public/journey/troupe/residence-route.js';
import { souvenirRack, souvenirId } from '../public/journey/troupe/souvenir-rack.js';
import { connections, houses } from '../public/journey/troupe/venues.js';
import { bills } from '../public/journey/troupe/revues.js';
import { workers } from '../public/journey/troupe/roster.js';

for (const a of houses) for (const b of houses) {
  const fast = travelLeg(a.id, b.id, 'time');
  const cheap = travelLeg(a.id, b.id, 'fare');
  assert(fast.time <= cheap.time);
  assert(cheap.fare <= fast.fare);
  for (const leg of [fast, cheap]) {
    let town = a.id, fare = 0, duration = 0;
    for (const dest of leg.path) {
      const ride = connections(town).find(row => row.to === dest);
      assert(ride);
      fare += ride.cost;
      duration += ride.days;
      town = dest;
    }
    assert.equal(town, b.id);
    assert.equal(leg.fare, fare);
    assert.equal(leg.time, duration);
  }
}
assert.equal(travelLeg('x', 'pine', 'time'), null);
assert.equal(travelLeg('arch', 'pine', 'risk'), null);
const largest = new Map();
let data = null;
const storage = { getItem() { return data; }, setItem(_, value) { data = value; } };
const rack = souvenirRack(storage);
const stale = souvenirRack(storage);
let journeys = 0;
let first;
for (const story of residencies) {
  assert.equal(workers.get(story.leads[0]).partner, story.leads[1]);
  for (const stop of story.stops) {
    assert.equal(bills.get(stop.small).slots.length, 2);
    assert(bills.get(stop.large).slots.length > 2);
  }
  const town = story.stops[0].town;
  const empty = departure(town, 1);
  assert.equal(souvenir(empty, story), null);
  assert.equal(rack.remember(empty), 0);
  assert.equal(traceResidency(empty, story, [true, false]), null);
  assert.equal(traceResidency(empty, story, [false, false, 'yes']), null);
  assert.equal(collectStamp(empty, story.id + '.0').error, 'absent');
  assert.equal(collectStamp(empty, story.id + '.0.0').error, 'unknown');
  assert.equal(collectStamp(empty, 'wrong.0').error, 'unknown');
  const signed = advance(empty, 'crew:join.' + story.leads[0]);
  const released = advance(signed, 'crew:release.' + story.leads[0]);
  assert.equal(planStamp(released, story).error, 'cast');
  assert.equal(planStamp({ ...empty, day: 25 }, story).error, 'late');
  const endings = new Set();
  for (const preference of ['time', 'fare']) {
    for (let month = 1; month <= 12; month++) for (let mask = 0; mask < 8; mask++) {
      const source = departure(town, month);
      const sizes = [1, 2, 4].map(bit => !!(mask & bit));
      const plan = traceResidency(source, story, sizes, preference);
      assert.equal(plan.error, null, story.id + ' ' + preference + ' ' + month + '/' + mask);
      let current = source;
      for (const [i, leg] of plan.segments.entries()) {
        const mark = leg.steps.at(-1);
        assert.equal(mark.stamp.index, i);
        assert.equal(mark.stamp.large, sizes[i]);
        assert.equal(mark.from, story.stops[i].town);
        if (sizes[i - 1]) assert(mark.stamp.stars >= 2);
        for (const step of leg.steps) {
          if (step.stamp) {
            assert.equal(advance(current, step.action + 'x'), null);
            const other = story.stops[(i + 1) % 3].town;
            assert.equal(preview({ ...current, at: other }, step.action).error, 'wrongTown');
            assert.equal(advance(current, 'stamp:' + story.id + '.00'), null);
          }
          current = advance(current, step.action);
          assert(current);
          if (step.stamp) assert.equal(advance(current, step.action), null);
        }
        assert.deepEqual(current, leg.state);
      }
      const status = standing(plan.state, story);
      assert(status.complete);
      assert.equal(planStamp(current, story).error, 'finished');
      assert.equal(current.log.length, plan.state.log.length);
      assert.deepEqual(resumeTour(ticket(current)), current);
      const [card] = souvenirs(current);
      assert.deepEqual(card, souvenir(current, story));
      assert.equal(card.score, status.entries.reduce((sum, row) => sum + row.merit, 0));
      assert.equal(card.ending, status.ending);
      endings.add(card.ending);
      const key = souvenirId(card);
      largest.set(key, Math.max(largest.get(key) ?? 0, card.score));
      rack.remember(current);
      assert.equal(rack.remember(current), 0);
      first ??= current;
      journeys++;
    }
  }
  assert.equal(endings.size, 3);
}
assert.equal(rack.size, 9);
const saved = data;
const reloaded = souvenirRack(storage);
assert.equal(reloaded.size, 9);
for (const { card, proof } of reloaded.records()) {
  assert.equal(largest.get(souvenirId(card)), card.score);
  assert.deepEqual(souvenirs(resumeTour(proof))[0], card);
}
stale.remember(first);
assert(stale.locked);
assert.equal(data, saved);
data = JSON.stringify([['quilt.2', ticket(first)]]);
assert(souvenirRack(storage).locked);
data = JSON.stringify([['glass.1', 'STT1|arch|5|stamp:glass.4']]);
assert(souvenirRack(storage).locked);
data = saved.slice(1);
assert(souvenirRack(storage).locked);
assert(souvenirRack(null).locked);
console.log('Residencies', journeys, 'three-city tours, all nine endings and scrapbook replay passed');
