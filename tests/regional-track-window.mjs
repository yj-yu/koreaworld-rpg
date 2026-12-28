// Run with node tests/regional-track-window.mjs. Compare every regional
// railway tile with the previous eager point decoder, before tileApproach.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { nearbyTrack } from '../public/props-ext/railways.js';

function eager(a, px, pz, radius) {
  const p = [];
  let x = 0, z = 0, s = 0;
  for (let i = 0; i < a.length; i += 3) {
    x += a[i];
    z += a[i + 1];
    s += a[i + 2];
    p.push([x / 10, z / 10, (s >> 2) / 10, s & 3]);
  }
  return p.some(([x, z]) => (x - px) ** 2 + (z - pz) ** 2 < radius ** 2) ? p : null;
}

// A distant first and last point must remain for station gap bridging,
// including the exact clearance, elevation and flags from signed deltas.
const edge = Object.freeze([-16000, 0, 43, 16000, 0, -57, 16000, 0, 19]);
assert.deepEqual(nearbyTrack(edge, 0, 0, 750), [[-1600, 0, 1, 3], [0, 0, -.4, 2], [1600, 0, .1, 1]]);
assert.equal(nearbyTrack(edge, 0, 750, 750), null, 'strict distance');
assert.deepEqual(nearbyTrack(edge, 0, 749.99, 750), eager(edge, 0, 749.99, 750));
assert.equal(nearbyTrack([], 0, 0, 1500), null);
const last = [0, 0, 3, 30000, -7500, 7];
assert.deepEqual(nearbyTrack(last, 3000, -750, 750), eager(last, 3000, -750, 750));

// A rejected track must not decode a single elevation or flag. Keep this
// independent of machine speed and the garbage collector's scheduling.
const distant = [20000, -10000, 0, -1000, 1000, 0];
for (const i of [2, 5]) {
  Object.defineProperty(distant, i, { get() { assert.fail('decoded an out-of-range point'); } });
}
assert.equal(nearbyTrack(distant, 0, 0, 1500), null);

const read = f => JSON.parse(fs.readFileSync(new URL('../public/' + f, import.meta.url)));
const { k } = read('data/railways.json');
let tracks = 0, sourcePoints = 0, accepted = 0, skipped = 0;
let decoded = 0;
for (let i = 0; i < k.length; i += 2) {
  const key = k[i] + '_' + k[i + 1];
  const { t } = read('korea/rw_' + key + '.json');
  const first = t.find(([, a]) => a.length > 0);
  if (!first) continue;
  const x = first[1][0] / 10, z = first[1][1] / 10;
  for (const [, a] of t) {
    tracks++;
    sourcePoints += a.length / 3;
    for (const radius of [750, 1500]) {
      const p = nearbyTrack(a, x, z, radius);
      assert.deepEqual(p, eager(a, x, z, radius), key);
      if (p) { accepted++; decoded += p.length; }
      else skipped++;
    }
  }
}
assert(accepted > 0 && skipped > 0);
assert(decoded < sourcePoints, 'two windows should decode less than one complete national pass');
console.log('Regional track windows', { tiles: k.length / 2, tracks, sourcePoints, accepted, skipped, decoded });
