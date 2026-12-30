import assert from 'node:assert/strict';
import test from 'node:test';
import { createParked } from '../public/fivedays/parked.js';

function setup(list) {
  const userData = { aptStalls: new Map([['1,2#yards', list]]), aptStallsV: 1 };
  return { userData, parked: createParked({ userData }) };
}

const origin = { x: 0, z: 0 };

test('shifting markets and retiring the scene restore the original bay order', () => {
  const bays = [0, 1, 20, 2, 21, 3].map(x => ({ x, z: 0 }));
  const saved = bays.slice();
  const { userData, parked } = setup(bays);
  parked.update([origin], 'a');
  assert.deepEqual(bays, [saved[2], saved[4]]);
  assert.equal(parked.count, 4);
  parked.update([origin], 'a');
  assert.equal(userData.aptStallsV, 2);
  parked.update([{ x: 20, z: 0 }], 'b');
  assert.deepEqual(bays, [saved[0], saved[1], saved[3], saved[5]]);
  parked.dispose();
  assert.deepEqual(bays, saved);
  const version = userData.aptStallsV;
  parked.dispose();
  assert.equal(userData.aptStallsV, version);
});

test('a refreshed block at the same key cannot inherit bays from the old block', () => {
  const old = [{ x: 1, z: 0 }];
  const { userData, parked } = setup(old);
  parked.update([origin], 'a');
  const fresh = [{ x: 2, z: 0 }];
  userData.aptStalls.set('1,2#yards', fresh);
  userData.aptStallsV++;
  parked.update([origin], 'a');
  assert.equal(parked.count, 1);
  assert.equal(fresh.length, 0);
  assert.equal(old.length, 1);
  userData.aptStalls.delete('1,2#yards');
  userData.aptStallsV++;
  parked.update([origin], 'a');
  assert.equal(parked.count, 0);
  assert.deepEqual(fresh, [{ x: 2, z: 0 }]);
});

test('late-arriving bays clear under both lorries and stalls, including additions to a live block', () => {
  const bays = [{ x: 1, z: 0 }, { x: 8, z: 0 }];
  const { userData, parked } = setup(bays);
  const trucks = [{ x: 51, z: 90 }];
  parked.update([origin], 'a', trucks);
  bays.push({ x: 50, z: 91 });
  userData.aptStallsV++;
  parked.update([origin], 'a', trucks);
  assert.deepEqual(bays, [{ x: 8, z: 0 }]);
  parked.update([], '');
  assert.deepEqual(bays.map(b => b.x), [1, 8, 50]);
});

test('the strip search agrees with the radial rule for negative positions, repeated x and the exact boundary', () => {
  const stalls = Array.from({ length: 150 }, (_, i) => ({ x: -(i % 10) * 8, z: -Math.floor(i / 10) * 6 }));
  const bays = Array.from({ length: 1024 }, (_, i) => ({ x: 5 - i % 32 * 3, z: 4 - Math.floor(i / 32) * 3 }));
  bays.push({ x: 3.4, z: 0 }, { x: 0, z: 3.4 }, { x: 3.399, z: 0 });
  const expected = bays.filter(b => !stalls.some(p => Math.hypot(b.x - p.x, b.z - p.z) < 3.4));
  const { parked } = setup(bays);
  parked.update(stalls, 'a');
  assert.deepEqual(bays, expected);
});
