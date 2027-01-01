import assert from 'node:assert/strict';
import test from 'node:test';
import { marketClock, makeMarketSummary } from '../public/app-ext/hampyeong-market-day.js';
import { createHampyeongMarketDay } from '../public/traffic-ext/hampyeong-market-day.js';

test('KW02 calendar date opens only on the real market days and closes after the detour window', () => {
  assert.equal(marketClock({ date: new Date('2027-01-02T05:00:00+09:00'), day: 2, minute: 300 }).active, true);
  assert.equal(marketClock({ date: new Date('2027-01-03T05:00:00+09:00'), day: 3, minute: 300 }).active, false);
  assert.equal(marketClock({ date: new Date('2027-01-02T15:00:00+09:00'), day: 2, minute: 900 }).active, false);
});

test('selection produces a walking instruction and last-bus fallback without duplicate rewards', () => {
  const service = createHampyeongMarketDay({ day: 2, minute: 1280, layout: { closure: { start: 300, end: 1290 } } });
  service.selectReplacement('hampyeong-market-east');
  const summary = makeMarketSummary(service, { day: 2, minute: 1280, market: true, active: true });
  assert.equal(summary.selected, 'hampyeong-market-east');
  assert.equal(summary.walkMinutes, 3);
  assert.equal(summary.connection.connected, true); // 21:20 + 3 minutes before the 21:30 departure
  const late = makeMarketSummary(service, { day: 2, minute: 1288 });
  assert.equal(late.connection.connected, false);
  assert.equal(late.connection.fallback, 'next-service-day');
  assert.equal(service.awardOnce('market-transfer', { coins: 20 }).awarded, true);
  assert.equal(service.awardOnce('market-transfer', { coins: 20 }).awarded, false);
});

test('saved state restores the selected stop and next service day clears detour phase', () => {
  const first = createHampyeongMarketDay({ day: 2, minute: 360 });
  first.selectReplacement('hampyeong-market-east');
  const restored = createHampyeongMarketDay({ day: 3, minute: 10 });
  assert.equal(restored.restore(first.save()), true);
  restored.tick({ day: 3, minute: 10 });
  assert.equal(restored.state.phase, 'normal');
  assert.equal(restored.state.selectedReplacement, null);
});

test('UI-facing summary exposes walk lifecycle for the selected replacement', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 360 });
  service.selectReplacement('hampyeong-market-east');
  assert.equal(makeMarketSummary(service, { label: '장날 우회 운행', minute: 360 }).walk.status, 'idle');
  service.beginWalking('hampyeong-market-east', 360);
  assert.equal(makeMarketSummary(service, { label: '장날 우회 운행', minute: 360 }).walk.status, 'walking');
  service.arriveWalking({ distanceM: 20, minute: 363 });
  assert.equal(makeMarketSummary(service, { label: '장날 우회 운행', minute: 363 }).walk.status, 'completed');
});
