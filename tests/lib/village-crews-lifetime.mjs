import assert from 'node:assert/strict';
import { setImmediate as next } from 'node:timers/promises';
import { inVillages } from '../../public/countryside/people/crews/villages.js';
import * as village from '../../public/countryside/village/index.js';

// A lane can arrive after the village. Its walker closes over the decoded
// village, so keep the reader alive through eviction and a fresh decode.
let resident, offset, roads = 0;
const env = {
  villages: { near: () => resident ? [resident] : [], town: () => ({ sido: '전북', county: '부안군', town: '백산면' }) },
  road(x, z) {
    roads++;
    if (offset == null) return null;
    return { way: { pts: [[x - 10, z + offset], [x + 10, z + offset]], w: 4 } };
  },
};
const plans = inVillages(env);
const decode = () => ({ key: '25,60', x: 25, z: 60, houses: 10, r: 32, gate: { x: 3, z: 60, yaw: 0 }, yards: [] });
const find = () => plans(25, 60, 100).find(p => p.key === 'stroll:25,60');
function visit() {
  resident = decode();
  assert.equal(find(), undefined);
  offset = 1;
  const walk = find();
  assert(walk);
  assert.equal(find(), walk);
  assert.equal(roads, 2);
  const ref = new WeakRef(resident);
  resident = null;
  assert.deepEqual(plans(0, 0, 50), []);
  return ref;
}
const old = visit();
for (let i = 0; i < 4; i++) {
  await next();
  global.gc();
}
assert.equal(old.deref(), undefined);
resident = decode();
offset = 8;
const walk = find();
assert(walk);
assert.equal(roads, 3, 'same key, new tile must look up the current road');
assert.equal(find(), walk);
village.away();
