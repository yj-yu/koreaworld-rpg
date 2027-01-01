// The ground under the rides painted into the ground classes: up to date, trees gone from the tracks, paved round the rides
import assert from 'node:assert/strict';
import { SOIL, YARD, paint, points } from '../scripts/paint-rides-ground.mjs';

const chute = { kind: 'chute', x: 50, z: 0, points: [0, 50, 100].map(x => ({ x, z: 0 })) };
const small = points([chute, { kind: 'carousel', x: 50, z: 20, yaw: 0, size: 12 }]);
assert(small.get('3,0') === SOIL && small.get('5,2') === YARD && !small.has('5,-2') && !small.has('5,4'));
assert.deepEqual([...points([{ kind: 'carousel', x: 50, z: 0, yaw: 0, size: 12 }, chute])].filter(([k]) => k === '5,0'), [['5,0', YARD]], 'paving goes over cleared ground');

const now = paint({ check: true });
assert.equal(now.changed, 0, 'run node scripts/paint-rides-ground.mjs');
assert(now.counts[SOIL] > 800 && now.counts[YARD] > 1000, JSON.stringify(now));
console.log(`[PASS] ground of the rides: ${JSON.stringify(now)}`);
