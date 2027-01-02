import assert from 'node:assert/strict';
import { createBusRideFlow } from '../public/journey/bus-ride-flow.js';

const flow = createBusRideFlow();
const trip = {};
const first = { key: '0:4:서면역:140', loop: 0, index: 4, raw: '서면역', name: '서면역', at: 140 };
assert.equal(flow.observeArrival(trip, first)?.visit, 1);
assert.equal(flow.observeArrival(trip, first), null, '500ms poll does not duplicate arrival');
const repeat = { ...first, key: '1:4:서면역:140', loop: 1 };
assert.equal(flow.observeArrival(trip, repeat)?.visit, 2, 'same named stop on next loop is a new physical visit');
assert.equal(trip.arrivalCount, 2);
const saved = { route: { no: '순환99', name: '서면역 ~ 부산진구청', direction: '남쪽', loop: 1 } };
assert.equal(flow.reboardMatches(saved, { showNo: '순환99', showName: '서면역 ~ 부산진구청', direction: '남쪽', loop: 1 }), true);
assert.equal(flow.reboardMatches(saved, { showNo: '순환99', showName: '서면역 ~ 부산진구청', direction: '북쪽', loop: 1 }), false, 'reverse direction cannot resume');
console.log('[PASS] bus ride flow: duplicate arrival, loop repeat, direction-gated reboard');
