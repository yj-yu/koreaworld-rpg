import assert from 'node:assert/strict';
import {createKite, DIP_S, RISE_S, HOLD_S, TOP_H} from '../public/journey/kite-core.js';

const start = 1700000000000;
const dip = start + RISE_S * 1000 + 2000;
const end = dip + DIP_S * 1000;
const target = start + HOLD_S * 1000;
function flight(saved = {}, random = () => 0) {
  const api = createKite(saved, random);
  api.launch('coast', start);
  return api;
}

// An input can legitimately arrive between two rendering frames.
for (const offset of [-1, 0, 1, 2400, 2500, 2501]) {
  const api = flight();
  const at = dip + offset;
  const expected = offset >= 0 && offset <= 2500;
  assert.equal(api.pull(at).ok, expected);
  if (expected) {
    assert.equal(api.pull(at).ok, false);
    assert.equal(api.height(at + RISE_S * 1000), TOP_H);
  }
}
{
  const api = flight();
  assert.equal(api.step(end + 33).type, 'drop');
  assert.equal(api.kite.t0, end);
  assert.equal(api.kite.nextDip, end + 6000);
  assert.equal(api.step(end + 33), null);
  assert.equal(api.pull(end + 1).ok, false);
}

function simulate(interval, pulls, saved = {}) {
  const api = flight(saved);
  const events = [];
  const emit = event => events.push(event.type);
  const deadlines = pulls.map(t => start + t);
  let now = start;
  const heights = [];
  while (now < target + 30000 && api.kite) {
    now = Math.min(now + interval, deadlines[0] ?? Infinity, target + 30000);
    api.advance(now, emit);
    if (deadlines[0] === now) {
      deadlines.shift();
      assert.ok(api.pull(now)?.ok, String(now - start));
      heights.push(api.height(now));
    }
  }
  assert.equal(api.kite, null);
  api.advance(now + 100000, () => assert.fail('events after landing'));
  return {events: events.filter(e => e !== 'dip'), saved, heights};
}
for (const pulls of [[], [9000], [9000, 17000], [9000, 17000, 25000, 33000, 41000, 49000, 57000]]) {
  const reference = simulate(16, pulls);
  for (const step of [7, 33, 500, 1701, 3200, 300000]) {
    assert.deepEqual(simulate(step, pulls), reference);
  }
}

// The target is crossed between two missed tugs in a long frame.
// Keep the first stamp even though the kite subsequently falls.
const pulls = [9000, 17000, 25000, 33000, 41000, 49000];
const result = simulate(100000, pulls);
assert.deepEqual(result.events, ['drop', 'held', 'fall']);
assert.deepEqual(result.saved.kite.cities, {coast: target});
const reload = JSON.parse(JSON.stringify(result.saved));
const repeat = simulate(100000, pulls, reload);
assert.equal(repeat.saved.kite.flights, 2);
assert.equal(repeat.saved.kite.cities.coast, target);

const missed = simulate(100000, []);
assert.deepEqual(missed.events, ['drop', 'fall']);
assert.deepEqual(missed.saved.kite.cities, {});
const api = flight();
api.advance(dip, event => {
  assert.equal(event.type, 'dip');
  api.land();
  api.launch('inland', dip);
});
assert.equal(api.kite.city, 'inland');
assert.equal(api.kite.dip, null);
console.log('Kite deadlines, frame stalls, input order and city stamps verified');
