import assert from 'node:assert/strict';
import { createRegionalCrowd, walkK } from '../public/npc/regional-crowd.js';
import { createMarketCore, kstDay } from '../public/journey/market-core.js';
import { MARKET_DATA } from '../public/journey/market-data.js';

// Cards check today, skip ahead in search of a market, then resume the live
// clock. The 31st and the 1st can legitimately share the same day digit.
const market = createMarketCore(MARKET_DATA, (a, b) => [a, b]);
for (const midnight of [
  Date.UTC(2024, 1, 28, 15), Date.UTC(2024, 1, 29, 15),
  Date.UTC(2025, 1, 28, 15), Date.UTC(2026, 11, 31, 15),
]) {
  for (const delta of [-1, 0, 6 * 864e5, -1, 864e5, 0]) {
    const now = midnight + delta;
    const digit = kstDay(now).d % 10;
    for (const m of market.markets) assert.equal(market.isDay(m, now), m.ds.includes(digit));
  }
}

// Retain half-open, minute-precision hours, even for a half-hour schedule.
for (const hours of [MARKET_DATA.hours, [7.5, 17.5]]) {
  const clock = createMarketCore({ markets: [], hours }, (a, b) => [a, b]);
  for (const midnight of [Date.UTC(1969, 11, 30, 15), Date.UTC(2026, 11, 31, 15)]) {
    for (const h of [0, ...hours, 24]) for (const delta of [-1, 0, 1]) {
      const now = midnight + h * 36e5 + delta;
      const reference = kstDay(now).h;
      assert.equal(clock.open(now), reference >= hours[0] && reference < hours[1]);
    }
  }
}

// The region streamer may not know a province on the first sample. A single
// crowd result must never mix a fallback walking rate with a resolved one.
const fixture = { hours: [8, 16], markets: [['test', '경기', 0, 0, [1, 6]]] };
const project = (a, b) => [a, b];
let calls = 0;
const live = createRegionalCrowd({
  ...fixture, sido: () => ++calls === 1 ? null : '경기',
}, project);
const sample = (crowd, x = 0) => crowd.at(x, 0, 11, 1, 3);
for (const sd of [null, '경기', '경기']) {
  const expected = sample(createRegionalCrowd({ ...fixture, sido: () => sd }, project));
  const actual = sample(live);
  assert.equal(actual.market, 'test');
  assert.equal(actual.walk, sd ? walkK(sd) : 1);
  assert.equal(actual.f, expected.f);
  assert.equal(actual.cap(30), expected.cap(30));
}
assert.equal(calls, 2);
sample(live, 999);
assert.equal(calls, 2, 'one cached province in the current kilometre');
sample(live, -1);
assert.equal(calls, 3, 'negative cell stays distinct');
console.log('[PASS] Market-day rewind, opening boundaries and regional crowd during streaming');
