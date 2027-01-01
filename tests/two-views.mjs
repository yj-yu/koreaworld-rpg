// Keep both routes playable without taking two copies of the same frame.
import assert from 'node:assert/strict';
import { compare, reply } from '../public/god/two-views.js';

const a = { x: -65, z: 82, yaw: Math.PI - 0.01 };
const from = spec => compare(a, { ...a, ...spec });
assert.equal(from({}).kind, '');
assert.equal(from({ yaw: -Math.PI + 0.01 }).kind, '');
assert.equal(from({ yaw: a.yaw + Math.PI / 2 }).kind, 'turn');
assert.equal(from({ yaw: a.yaw - Math.PI / 2 }).kind, 'turn');
assert.equal(from({ x: a.x + 11.99 }).kind, '');
assert.equal(from({ z: a.z - 12 }).kind, 'walk');
assert.equal(from({ x: a.x + 80 }).kind, 'walk');
assert.equal(from({ x: a.x + 81, yaw: 0 }).kind, 'far');
for (const kind of ['turn', 'walk', 'past']) {
  const lines = ['busy', 'ok'].flatMap(sit => [0, 1].map(i => reply(kind, i, sit)));
  assert.equal(new Set(lines).size, 4);
}
console.log('[PASS] two views: angle wrap, turn, distance, cut-off, citizen replies');
