import assert from 'node:assert/strict';
import test from 'node:test';
import { createHampyeongMarketDay } from '../public/traffic-ext/hampyeong-market-day.js';

test('market-day flow exposes a real next service day and explicit cancellation', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 360 });
  assert.equal(service.active(), true);
  assert.deepEqual(service.nextMarketDay(), { day: 17, daysAhead: 5 });
  assert.equal(service.selectReplacement('hampyeong-market-east').selected, true);
  assert.equal(service.state.selectedReplacement, 'hampyeong-market-east');
  assert.equal(service.clearSelection(), true);
  assert.equal(service.state.selectedReplacement, null);
});

test('calendar-day route state keeps temporary stops connected and restores normal service', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 360 });
  const state = service.routeState([
    { id: '함평터미널', name: '함평터미널' },
    { id: '함평시장', name: '함평시장' },
    { id: '만연', name: '만연' }
  ]);
  assert.equal(state.phase, 'market-detour');
  assert.deepEqual(state.stops.map(stop => stop.service), ['temporary', 'temporary', 'normal']);
  assert.equal(state.nextServiceDay.day, 17);
  service.selectReplacement('hampyeong-market-east');
  assert.equal(service.lastBusConnection({ now: 1280, arrivalMinute: 1280 }).connected, true);
  service.tick({ day: 13, minute: 360 });
  assert.equal(service.routeState([{ id: '함평시장', name: '함평시장' }]).phase, 'normal');
});

test('selection and reward survive serialization without duplicating a day reward', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 360 });
  service.selectReplacement('hampyeong-market-east');
  assert.equal(service.awardOnce('market-transfer', { coins: 20 }).awarded, true);
  const restored = createHampyeongMarketDay({ day: 1, minute: 10 });
  assert.equal(restored.restore(service.save()), true);
  assert.equal(restored.awardOnce('market-transfer', { coins: 20 }).awarded, false);
  assert.equal(restored.state.selectedReplacement, 'hampyeong-market-east');
});

test('next market date crosses month boundaries in Seoul time', () => {
  const service = createHampyeongMarketDay({ day: 27, minute: 360 });
  assert.deepEqual(service.nextMarketDate('2027-01-27'), { iso: '2027-02-02', day: 2, daysAhead: 6 });
  assert.deepEqual(service.nextMarketDate('2027-02-03'), { iso: '2027-02-07', day: 7, daysAhead: 4 });
});
