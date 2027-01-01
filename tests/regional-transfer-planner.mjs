import assert from 'node:assert/strict';
import { createRegionalTransferPlanner } from '../public/metro/regional-transfer-planner.js';

const planner = createRegionalTransferPlanner({
  transferMin: 8,
  services: [
    { id: 'bongyang-local', line: '중앙선', stops: ['bongyang', 'yeongju', 'andong'], segmentMin: 7,
      schedule: { weekday: { first: 5 * 60 + 30, last: 24 * 60 + 10, headway: 30 },
        weekend: { first: 5 * 60 + 30, last: 23 * 60 + 40, headway: 40 } } },
    { id: 'yeongju-branch', line: '영동선', stops: ['yeongju', 'wonju', 'gangneung'], segmentMin: 9,
      schedule: { weekday: { first: 5 * 60 + 40, last: 24 * 60 + 5, headway: 35 },
        weekend: { first: 5 * 60 + 40, last: 23 * 60 + 20, headway: 45 } } },
  ],
  stations: [{ id: 'bongyang', name: '봉양역' }, { id: 'yeongju', name: '영주역' }],
});

const late = planner.plan('bongyang', 'wonju', { departAt: '23:58', transferMin: 8 });
assert.equal(late.status, 'planned');
assert.equal(late.crossesMidnight, true);
assert.equal(late.transfers, 1);
assert.equal(late.legs[0].from, 'bongyang');
assert.equal(late.legs[1].from, 'yeongju');
assert.ok(late.legs[1].departure >= late.legs[0].arrival + 8);

const weekend = planner.plan('bongyang', 'wonju', { departAt: '23:58', weekend: true });
assert.equal(weekend.status, 'planned');
assert.ok(weekend.arrival >= late.arrival);

const missed = planner.recover(late, '00:20', { transferMin: 8 });
assert.equal(missed.recovered, true);
assert.equal(missed.missedAt, 24 * 60 + 20);
assert.equal(missed.legs[0].departure >= missed.missedAt, true);

const saved = planner.saveJourney({ origin: 'bongyang', destination: 'wonju', departAt: '23:58',
  weekend: true, transferMin: 8, selected: weekend, missedAt: missed.missedAt });
const restored = planner.restoreJourney(saved);
assert.equal(restored.origin, 'bongyang');
assert.equal(restored.destination, 'wonju');
assert.equal(restored.plan.status, 'planned');
assert.equal(restored.weekend, true);
assert.equal(restored.transferMin, 8);
assert.equal(restored.missedAt, 24 * 60 + 20);
assert.equal(restored.plan.arrival, weekend.arrival);

assert.ok(planner.connections('yeongju', { departAt: '23:50' }).length);
console.log('regional transfer planner: ok');

assert.equal(planner.journeyStatus(late, '23:58'), 'tight');
assert.equal(planner.journeyStatus(late, '00:20'), 'missed');
assert.equal(planner.journeyStatus(late, late.arrival + 1), 'arrived');
assert.match(planner.formatJourney(late), /익일/);
assert.match(planner.formatJourney(late, 'en'), /next day/);
