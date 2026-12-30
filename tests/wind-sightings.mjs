import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SEEN, sightings } from '../public/nature/wind-farms.js';

const { at } = JSON.parse(readFileSync('public/data/nature/wind-farms.json'));
for (let i = 5; i < at.length; i += 4) {
  assert(at[i - 4] <= at[i], 'wind data must remain sorted by world z');
}

// Compare packed records before distance sorting. Equal distances retain
// file order and each row must still carry its nationwide turbine index.
function scan(data, px, pz) {
  const out = [];
  for (let i = 0; i < data.length; i += 4) {
    const d = Math.hypot(data[i] - px, data[i + 1] - pz);
    if (d < SEEN) out.push([d, ...data.slice(i, i + 4), 0, i / 4]);
  }
  return out;
}

assert.deepEqual(sightings([], 0, 0), []);
const seam = [-1, -SEEN, 0, 1, 0, -SEEN, 1, 0, -5, 0, 2, 0, 5, 0, 3, 1, 0, SEEN, 4, 0];
for (const z of [-.001, 0, .001]) {
  assert.deepEqual(sightings(seam, 0, z), scan(seam, 0, z));
}

// Count coordinate reads, independent of wall-clock speed and the cost
// of the timing harness. The old x-first rejection read every x at least.
let reads = 0, worst = 0, probes = 0;
const measured = new Proxy(at, {
  get(array, key) {
    if (key !== 'length' && +key % 4 < 2) reads++;
    return array[key];
  },
});
function check(x, z) {
  const start = reads;
  assert.deepEqual(sightings(measured, x, z), scan(at, x, z));
  worst = Math.max(worst, reads - start);
  probes++;
}
for (let i = 0; i < at.length; i += 4) {
  const x = at[i], z = at[i + 1];
  check(x, z);
  for (const edge of [z - SEEN, z + SEEN]) {
    check(x, edge);
    check(x, edge - .001);
    check(x, edge + .001);
  }
}
for (let z = -120000; z <= 550000; z += 5000) check(0, z);
assert(worst < at.length / 4, 'an observation should never need a nationwide sweep');
console.log('Wind probes', probes, 'coordinate reads', reads, 'worst', worst, 'old minimum', probes * at.length / 4);
