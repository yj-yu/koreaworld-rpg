import assert from 'node:assert/strict';
import { createQueues } from '../public/traffic-ext/regional.js';

// The short block leaves 9.99 m after the crossing and the far stop line.
const out = { el: 1, dx0: 1, dz0: 0, L: 50.89 };
const approach = { el: 0, dx1: 1, dz1: 0, krMain: out };
const car = (s, len) => ({ edge: approach, nx: out, active: true, lane: 2, motion: [s], len });
const first = car(24, 3.6), next = car(19, 4.91), last = car(13, 3.6);
const waiting = car(16, 4.9);
waiting.edge = out;
waiting.active = false;
const { fitsPair } = createQueues({
  graph: { lights: [[0,0,0,0,0,0,0,20.9]] },
  agents: [last, first, waiting, next], stopRem: () => 20,
});
assert.ok(fitsPair(first, approach, 1), 'short car then saloon can both clear');
first.len = 4.91;
assert.ok(!fitsPair(first, approach, 1), 'two saloons plus gaps would block the crossing');
first.len = 3.6;
waiting.active = true;
assert.ok(!fitsPair(first, approach, 1), 'vehicle already on the receiving lane');
waiting.lane = 1;
assert.ok(fitsPair(first, approach, 1), 'parallel lane is independent');
next.turn = 1;
assert.ok(!fitsPair(first, approach, 1), 'the immediate follower is turning away');
next.turn = 0;
out.dx0 = .84;
assert.ok(!fitsPair(first, approach, 1), 'oblique arm retains normal approach');
console.log('[PASS] fit against real body lengths, storage, turn and receiving lane');
