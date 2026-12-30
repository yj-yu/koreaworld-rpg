import assert from 'node:assert/strict';
import { createLine } from '../public/grounds/dams/line.js';
import { partsNear, store } from '../public/grounds/dams/real.js';
import { FAR } from '../public/grounds/dams/plan.js';

const line = createLine([[0, 0], [7, -2], [12, -3], [19, 0]]);
const reference = [0, .25, .5, .75, 1].flatMap(q =>
  [0, -12].map(d => line.at(q * line.last, d)));
const scratch = [];
for (const [k, expected] of reference.entries()) {
  assert.equal(line.at((k >> 1) * .75, k % 2 ? -12 : 0, scratch), scratch);
  assert.deepEqual(scratch, expected);
}
assert.notEqual(line.at(0), line.at(0), 'mesh vertices must stay independent');

const dam = {
  line, crest: 6, version: 0,
  parts: [
    { kind: 'bank', x: 0, z: 0, r: 3 },
    { kind: 'lamp', x: 19, z: 0, r: 1 },
    { kind: 'bank', x: 7, z: -2, r: 4 },
    { kind: 'rail', x: 17, z: 0, r: 1 },
  ],
};
let lift = 0;
const samples = [];
const env = { day: 200, H(x, z) { samples.push([x, z]); return z < -5 ? lift : 0; } };
const original = store.near;
store.near = () => [dam];
try {
  function check(x, z, r, far) {
    samples.length = 0;
    const expected = dam.parts.filter(p =>
      FAR.has(p.kind) === far && Math.hypot(p.x - x, p.z - z) < r + p.r);
    const actual = partsNear(x, z, r, env, far);
    assert.equal(actual.length, expected.length);
    expected.forEach((p, i) => assert.equal(actual[i], p));
    assert.deepEqual(samples, expected.length ? reference : []);
  }

  check(0, 0, 10, false);
  check(22, 0, 2, false); // exact axis tangency
  check(-3, -4, 2, true); // exact diagonal tangency
  check(0, 0, 10, true);
  const previous = dam.read;
  dam.fit = { marker: true };
  for (lift of [.1, .2]) {
    check(17, 0, 8, false);
    assert.equal(dam.read, previous);
    assert.equal(dam.fit.marker, true);
  }
  lift = .31;
  check(0, 0, 10, false);
  assert.equal(dam.version, 0);
  check(17, 0, 8, false);
  assert.equal(dam.fit, null);
  assert.equal(dam.version, 1);
  check(0, 0, 10, true);
  assert.equal(dam.version, 1);
  env.day = 10;
  check(0, 0, 10, true);
  assert.equal(dam.version, 2);
  assert(dam.parts.every(p => p.version === 2));

  for (const far of [true, false]) {
    for (let x = -20; x <= 40; x++) {
      for (let z = -20; z <= 20; z += 2) check(x, z, 7, far);
    }
  }
} finally {
  store.near = original;
}
console.log('Dam layer distances, terrain probes and seasonal refresh passed');
