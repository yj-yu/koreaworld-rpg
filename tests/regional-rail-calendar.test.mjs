import assert from 'node:assert/strict';
import { test } from 'node:test';
import { transferCalendar } from '../scripts/bake-regional-inbound.mjs';

const hub = ['중앙역', -5, 100];
function first(at, days = 127) {
  return { places: [hub], trips: [[days, 1, 42, at - 5, 0, at]] };
}
function second(start, days, station = hub, duration = 15) {
  return { places: [station], trips: [[days, 1, 43, 2879 - start - duration, 0, 2879 - start]] };
}

test('rotate each onward calendar onto the originating service day in both directions', () => {
  for (const [at, start, shift] of [[100, 110, 0], [1435, 5, 1], [5, 1455, -1]]) {
    for (const mask of [1, 42, 64, 127]) {
      const daysTo = transferCalendar(first(at, mask));
      for (let days = 1; days <= 127; days++) {
        let expected = 0;
        for (let d = 0; d < 7; d++) {
          if ((mask & (1 << d)) && (days & (1 << ((d + shift + 7) % 7)))) expected |= 1 << d;
        }
        assert.equal(daysTo(second(start, days)), expected);
      }
    }
  }
});

test('reuse the origin without mixing destinations, services or invalid day offsets', () => {
  const daysTo = transferCalendar(first(1435));
  const page = second(5, 1);
  page.trips.push(...second(115, 2).trips);
  assert.equal(daysTo(page), 65);
  assert.equal(daysTo(second(4, 127)), 0);
  assert.equal(daysTo(second(116, 127)), 0);
  assert.equal(daysTo(second(5, 127, ['다른역', -5, 100])), 0);
  assert.equal(daysTo(second(5, 127, ['중앙역', -4, 100])), 0);
  const sameTrain = second(5, 127);
  sameTrain.trips[0][2] = 42;
  assert.equal(daysTo(sameTrain), 0);
  assert.equal(daysTo(second(5, 127, hub, 1435)), 0);
  assert.equal(transferCalendar(first(2870))(second(5, 127)), 0);
  assert.equal(daysTo(second(5, 1)), 64);
});
