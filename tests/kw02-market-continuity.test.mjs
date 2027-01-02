import assert from 'node:assert/strict';
import test from 'node:test';
import { createHampyeongMarketDay } from '../public/traffic-ext/hampyeong-market-day.js';

const active = options => createHampyeongMarketDay({
  day: 12,
  dateKey: '2027-01-12',
  minute: 780,
  layout: { closure: { start: 300, end: 1290 } },
  ...options
});

test('journey requires a replacement, then records walking and boarding in order', () => {
  const service = active();
  assert.equal(service.journeyStatus().nextAction, 'select-replacement');
  service.selectReplacement('hampyeong-market-east');
  assert.equal(service.journeyStatus().nextAction, 'start-walking');
  assert.equal(service.beginWalking().started, true);
  assert.equal(service.journeyStatus().nextAction, 'complete-walking');
  assert.equal(service.completeWalking().completed, true);
  const decision = service.confirmBoarding({ arrivalMinute: 780 });
  assert.equal(decision.canBoard, true);
  assert.equal(service.journeyStatus().nextAction, 'continue-route');
});

test('walk and boarding state survive a save/reload without allowing an unselected ride', () => {
  const service = active();
  service.selectReplacement('hampyeong-market-east');
  service.beginWalking();
  service.completeWalking();
  const saved = service.save();
  const resumed = active({ minute: 780 });
  assert.equal(resumed.restore(saved), true);
  assert.equal(resumed.journeyStatus().arrivedAtReplacement, true);
  assert.equal(resumed.confirmBoarding({ arrivalMinute: 780 }).canBoard, true);

  const empty = active();
  assert.equal(empty.confirmBoarding({ arrivalMinute: 780 }).canBoard, false);
  assert.equal(empty.journeyStatus().fallbackReason, 'select-replacement');
});

test('missed last bus exposes a next-service fallback and never marks the rider boarded', () => {
  const service = active({ minute: 1288 });
  service.selectReplacement('hampyeong-market-east');
  service.beginWalking();
  service.completeWalking();
  const decision = service.confirmBoarding({ arrivalMinute: 1288 });
  assert.equal(decision.canBoard, false);
  assert.equal(decision.fallbackReason, 'missed-last-bus');
  assert.deepEqual(decision.nextService, { day: 13, minute: 1320 });
  assert.equal(service.journeyStatus().boarded, false);
});

test('normal-route recovery clears the handoff while the next market date remains independent', () => {
  const service = active();
  service.selectReplacement('hampyeong-market-east');
  service.beginWalking();
  service.completeWalking();
  assert.equal(service.awardOnce('market-transfer', { coins: 20 }).awarded, true);
  service.tick({ day: 12, dateKey: '2027-01-12', minute: 1290 });
  assert.equal(service.routePlan().active, false);
  assert.equal(service.journeyStatus().nextAction, 'select-replacement');

  service.tick({ day: 17, dateKey: '2027-01-17', minute: 780 });
  assert.equal(service.awardOnce('market-transfer', { coins: 20 }).awarded, true);
  assert.equal(service.awardOnce('market-transfer', { coins: 20 }).awarded, false);
});

test('save identity uses the Seoul calendar date when present', () => {
  const service = active();
  const saved = JSON.parse(service.save());
  assert.equal(saved.dateKey, '2027-01-12');
  assert.match(saved.awarded?.join('|') || '', /^$/);
  service.awardOnce('market-transfer');
  assert.deepEqual(JSON.parse(service.save()).awarded, ['2027-01-12:market-transfer']);
});
