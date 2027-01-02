import assert from 'node:assert/strict';
import test from 'node:test';
import { createHampyeongMarketDay } from '../public/traffic-ext/hampyeong-market-day.js';

const routeStops = [
  { id: '함평터미널', name: '함평터미널' },
  { id: '함평시장', name: '함평시장' },
  { id: '만연', name: '만연' }
];

test('routePlan exposes the selected walk, closed platforms and last-bus decision', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 360 });
  service.selectReplacement('hampyeong-market-east');
  service.tick({ day: 12, minute: 360 });
  const plan = service.routePlan(routeStops);
  assert.equal(plan.active, true);
  assert.equal(plan.selectedReplacement.id, 'hampyeong-market-east');
  assert.equal(plan.walking.minutes, 3);
  assert.equal(plan.lastBus.connected, true);
  assert.deepEqual(plan.stops.map(stop => stop.service), ['temporary', 'temporary', 'normal']);
});

test('cancel is a reversible user action and does not erase the market-day save contract', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 360 });
  service.selectReplacement('hampyeong-market-east');
  assert.equal(service.cancelSelection().selectedReplacement, null);
  const saved = service.save();
  const restored = createHampyeongMarketDay({ day: 12, minute: 360 });
  assert.equal(restored.restore(saved), true);
  assert.equal(restored.state.selectedReplacement, null);
});

test('normal service clears the detour and duplicate reward remains blocked after restore', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 360 });
  assert.equal(service.awardOnce('market-transfer', { coins: 20 }).awarded, true);
  const saved = service.save();
  const restored = createHampyeongMarketDay({ day: 12, minute: 360 });
  assert.equal(restored.restore(saved), true);
  assert.equal(restored.awardOnce('market-transfer', { coins: 20 }).awarded, false);
  restored.tick({ day: 12, minute: 901 });
  assert.equal(restored.routePlan(routeStops).active, false);
  assert.equal(restored.routePlan(routeStops).stops.every(stop => stop.service === 'normal'), true);
});


test('walk handoff stays actionable after selection and clears on cancel', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 360 });
  service.selectReplacement('hampyeong-market-east');
  assert.equal(service.walkInstruction().steps.length, 3);
  assert.match(service.walkInstruction().steps[0], /보행로/);
  service.cancelSelection();
  assert.equal(service.walkInstruction().available, false);
});


test('market status exposes return time and next market day for the HUD', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 540 });
  assert.deepEqual(service.marketStatus().minutesUntilResume, 360);
  service.tick({ day: 13, minute: 540 });
  assert.equal(service.marketStatus().nextMarketDay, 17);
  assert.equal(service.marketStatus().phase, 'normal');
});

test('closed HUD persists for the same selected Seoul date and minute, then reopens after time advances', () => {
  const clock = marketClock({ date: new Date('2027-01-12T12:00:00+09:00'), day: 12, minute: 360 });
  const saved = JSON.stringify({ key: marketUiKey(clock) });
  assert.equal(isMarketUiDismissed(saved, clock), true);
  assert.equal(isMarketUiDismissed(saved, { ...clock, minute: 361 }), false);
  assert.equal(isMarketUiDismissed(saved, { ...clock, date: new Date('2027-01-17T12:00:00+09:00'), day: 17 }), false);
});

test('playthrough restores the selected stop and normalizes exactly at the extended closure boundary', () => {
  const service = createHampyeongMarketDay({
    day: 12,
    minute: 1280,
    layout: { closure: { start: 300, end: 1290 } }
  });
  assert.equal(service.selectReplacement('hampyeong-market-east').selected, true);
  const saved = service.save();
  const resumed = createHampyeongMarketDay({
    day: 12,
    minute: 1280,
    layout: { closure: { start: 300, end: 1290 } }
  });
  assert.equal(resumed.restore(saved), true);
  assert.equal(resumed.routePlan().recovery.normalizesAfterClosure, true);
  resumed.tick({ day: 12, minute: 1290 });
  assert.equal(resumed.state.selectedReplacement, null);
  assert.equal(resumed.routePlan().active, false);
});
