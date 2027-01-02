import assert from 'node:assert/strict';
import test from 'node:test';
import { createHampyeongMarketDay } from '../public/traffic-ext/hampyeong-market-day.js';

const routeStops = [
  { id: '함평터미널', name: '함평터미널', d: 0 },
  { id: '함평시장', name: '함평시장', d: 1200 },
  { id: '문암', name: '문암', d: 2200 },
  { id: '만연', name: '만연', d: 3400 }
];

test('market-day detour replaces closed platforms and restores the route after closure', () => {
  const service = createHampyeongMarketDay({ day: 2, minute: 360 });
  assert.equal(service.active(), true);
  const detoured = service.detourStops(routeStops);
  assert.deepEqual(detoured.map(s => s.service), ['temporary', 'temporary', 'temporary', 'normal']);
  assert.equal(service.selectReplacement('hampyeong-market-east').walkMinutes, 3);
  service.tick({ day: 2, minute: 901 });
  assert.equal(service.phase(), 'normal');
  assert.deepEqual(service.detourStops(routeStops).map(s => s.service), ['normal', 'normal', 'normal', 'normal']);
  assert.deepEqual(service.replacements(), []);
});

test('walking transfer gates the last-bus connection instead of teleporting the rider', () => {
  const service = createHampyeongMarketDay({ day: 7, minute: 1280, layout: { closure: { start: 300, end: 1290 } } });
  service.selectReplacement('hampyeong-market-east');
  const transfer = service.walkingTransfer('함평시장', 'hampyeong-market-east');
  assert.equal(transfer.available, true);
  assert.equal(transfer.minutes, 3);
  assert.equal(service.lastBusConnection({ now: 1280, arrivalMinute: 1280 }).connected, true);
  assert.equal(service.lastBusConnection({ now: 1280, arrivalMinute: 1288 }).connected, false);
});

test('save/restore preserves selected temporary stop and prevents duplicate rewards', () => {
  const first = createHampyeongMarketDay({ day: 2, minute: 420 });
  first.selectReplacement('hampyeong-market-east');
  assert.equal(first.awardOnce('market-transfer', { coins: 20 }).awarded, true);
  assert.equal(first.awardOnce('market-transfer', { coins: 20 }).awarded, false);
  const restored = createHampyeongMarketDay({ day: 1, minute: 10 });
  assert.equal(restored.restore(first.save()), true);
  assert.equal(restored.state.phase, 'market-detour');
  assert.equal(restored.state.selectedReplacement, 'hampyeong-market-east');
  assert.equal(restored.awardOnce('market-transfer', { coins: 20 }).awarded, false);
});

test('non-market day and next-day rollover do not retain stale detour state', () => {
  const service = createHampyeongMarketDay({ day: 3, minute: 500 });
  assert.equal(service.active(), false);
  service.tick({ day: 7, minute: 899 });
  assert.equal(service.active(), true);
  service.tick({ day: 8, minute: 500 });
  assert.equal(service.active(), false);
  assert.equal(service.state.selectedReplacement, null);
});


test('route plan exposes the selected walk and normal-route recovery boundary', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 600 });
  service.selectReplacement('hampyeong-market-east');
  const during = service.routePlan();
  assert.equal(during.phase, 'market-detour');
  assert.equal(during.walking.available, true);
  assert.equal(during.lastBus.connected, true);
  service.tick({ day: 12, minute: 900 });
  const recovered = service.routePlan();
  assert.equal(recovered.phase, 'normal');
  assert.equal(recovered.selectedReplacement, null);
  assert.equal(recovered.recovery.normalizesAfterClosure, true);
});
