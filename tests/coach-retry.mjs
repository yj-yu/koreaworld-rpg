import assert from 'node:assert/strict';
import { coachRetryActive } from '../public/traffic-ext/bus-boarding.js';

const firstStop = {};
const otherStop = {};
const firstBus = {};
const secondBus = {};
const retries = [
  { bus: firstBus, stop: firstStop, until: 100 },
  { bus: secondBus, stop: firstStop, until: 140 },
];

assert.equal(coachRetryActive(99, retries, firstStop, firstBus), true,
  'the first stalled vehicle is held out at its stop');
assert.equal(coachRetryActive(99, retries, firstStop, secondBus), true,
  'a second failed vehicle gets its own quarantine window');
assert.equal(coachRetryActive(100, retries, firstStop, firstBus), false,
  'the first vehicle returns exactly at its retry boundary');
assert.equal(coachRetryActive(139, retries, firstStop, secondBus), true,
  'the second vehicle remains held for its longer independent window');
assert.equal(coachRetryActive(140, retries, firstStop, secondBus), false,
  'the second vehicle also returns at its own boundary');
assert.equal(coachRetryActive(99, retries, otherStop, firstBus), false,
  'a different stop does not inherit a local retry block');
assert.equal(coachRetryActive(99, null, firstStop, firstBus), false,
  'a fresh search has no stale retry state');
console.log('coach retry recovery ok');
