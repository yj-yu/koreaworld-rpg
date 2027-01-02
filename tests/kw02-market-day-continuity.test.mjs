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


test('playthrough API keeps selection, boarding reason and recovery contract together', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 1280, layout: { closure: { start: 300, end: 1290 } } });
  const selected = service.selectReplacement('hampyeong-market-east');
  assert.equal(selected.selected, true);
  const board = service.boardingDecision({ arrivalMinute: 1280 });
  assert.equal(board.selected, true);
  assert.equal(board.canBoard, true);
  const saved = service.save();
  const resumed = createHampyeongMarketDay({ day: 12, minute: 1280, layout: { closure: { start: 300, end: 1290 } } });
  assert.equal(resumed.restore(saved), true);
  assert.equal(resumed.routePlan().recovery.normalizesAfterClosure, true);
  resumed.tick({ day: 12, minute: 1290 });
  assert.equal(resumed.state.selectedReplacement, null);
  assert.equal(resumed.routePlan().active, false);
  assert.equal(resumed.boardingDecision().requiresSelection, true);
});


test('route plan carries the next market day for normal-service recovery messaging', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 901 });
  const plan = service.routePlan();
  assert.equal(plan.active, false);
  assert.deepEqual(plan.nextMarketDay, { day: 17, daysAhead: 5 });
  service.tick({ day: 27, minute: 901 });
  assert.deepEqual(service.nextServiceDay(), { day: 2, daysAhead: 6 });
});


test('walk completion creates a return branch and preserves it across save and re-entry', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 1280, layout: { closure: { start: 300, end: 1290 } } });
  service.selectReplacement('hampyeong-market-east');
  assert.equal(service.beginWalk().started, true);
  const arrived = service.completeWalk({ arrivalMinute: 1283 });
  assert.equal(arrived.completed, true);
  assert.equal(arrived.outcome, 'last-bus-available');
  assert.equal(service.chooseReturn('last-bus').accepted, true);
  const saved = service.save();
  const resumed = createHampyeongMarketDay({ day: 12, minute: 1284, layout: { closure: { start: 300, end: 1290 } } });
  assert.equal(resumed.restore(saved), true);
  assert.equal(resumed.state.walkingCompleted, true);
  assert.equal(resumed.state.returnChoice, 'last-bus');
});

test('late arrival records a recoverable next-service-day choice without boarding mutation', () => {
  const service = createHampyeongMarketDay({ day: 12, minute: 1288, layout: { closure: { start: 300, end: 1290 } } });
  service.selectReplacement('hampyeong-market-east');
  service.beginWalk();
  const arrived = service.completeWalk({ arrivalMinute: 1288 });
  assert.equal(arrived.outcome, 'last-bus-missed');
  assert.equal(service.chooseReturn('last-bus').accepted, false);
  assert.equal(service.chooseReturn('next-service-day').accepted, true);
  assert.equal(service.state.returnChoice, 'next-service-day');
});
