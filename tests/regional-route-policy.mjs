import assert from 'node:assert/strict';
import { compileRegionalRoutePolicy, controlTransitionKey } from '../public/traffic-ext/regional-route-policy.js';
import { PAIR } from '../public/traffic-ext/turn-rules/resolve.js';

const policy = compileRegionalRoutePolicy([
  {
    id: 'market-work',
    turns: [[11, 12], { from: 13, to: 14 }],
    nodeTurns: [[101, 103], { in: 104, out: 105 }],
    turnPairs: [controlTransitionKey(11, 12)],
  },
  { id: 'duplicate', junctionTurns: [[101, 103]] },
]);

assert.equal(policy.controlIds.join(','), 'market-work,duplicate');
assert.equal(policy.blockedTurns.has(11 * PAIR + 12), true);
assert.equal(policy.blockedTurns.has(13 * PAIR + 14), true);
assert.equal(policy.blockedTurns.has(101 * PAIR + 103), true);
assert.equal(policy.blockedTurns.has(104 * PAIR + 105), true);
assert.equal(policy.blockedTurns.size, 4);

assert.deepEqual([...compileRegionalRoutePolicy([]).blockedTurns], []);
console.log('[PASS] regional route policy: legacy edge pairs, explicit node pairs, aliases and dedupe');
