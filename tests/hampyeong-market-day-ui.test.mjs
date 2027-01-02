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
test('summary uses the live clock and names the next market day after a missed connection', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 360 });
  service.selectReplacement('hampyeong-market-east');
  const late = makeMarketSummary(service, {
    date: new Date('2027-01-12T12:00:00+09:00'),
    day: 12, minute: 1288, market: true, active: true
  });
  assert.equal(late.connection.connected, false);
  assert.equal(late.connection.nextMarketDay, 17);
  assert.equal(late.connection.nextMarketDayOffset, 5);
});

test('changing the replacement stop is reversible and survives a save/reload', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 360 });
  assert.equal(service.selectReplacement('hampyeong-market-east').id, 'hampyeong-market-east');
  assert.equal(service.selectReplacement('hampyeong-terminal-west').id, 'hampyeong-terminal-west');
  assert.equal(service.state.selectedReplacement, 'hampyeong-terminal-west');
  const restored = createHampyeongMarketDay({ day: 12, minute: 360 });
  assert.equal(restored.restore(service.save()), true);
  assert.equal(restored.state.selectedReplacement, 'hampyeong-terminal-west');
  assert.equal(restored.walkingTransfer('함평터미널', 'hampyeong-terminal-west').minutes, 2);
});
