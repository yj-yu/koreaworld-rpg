import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { yardSegments } from '../public/traffic-ext/harbour-yards.js';

const b = readFileSync('public/data/harbour-yards.bin');
const data = yardSegments(Uint8Array.from(b).buffer);
const rows = Array.from({ length: data.lanes + data.bands }, (_, i) =>
  [0, 4, 8, 12].map(k => b.readFloatLE(12 + i * 20 + k)));

// Reference scan independent of yard order.
function reference(x, z, band) {
  const list = band ? rows.slice(data.lanes) : rows.slice(0, data.lanes);
  const found = [];
  list.forEach(([ax, az, bx, bz], i) => {
    const u = bx - ax, v = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * u + (z - az) * v) / (u*u + v*v || 1)));
    const d = Math.hypot(ax + t*u - x, az + t*v - z);
    if (band ? d <= 900 : d < 1200) found.push({i, d});
  });
  return found.sort((a, b) => a.d - b.d).map(s => s.i);
}
for (let i = 0; i < rows.length; i += 11) {
  const [x, z] = rows[i];
  for (const [dx, dz] of [[0, 0], [320, -417], [-980, 630], [5000, 5000]]) {
    for (const band of [false, true]) {
      assert.deepEqual(data.nearby(x + dx, z + dz, band).map(s => s.i),
        reference(x + dx, z + dz, band));
    }
  }
}

// Noncontiguous yard IDs, ties and opposite boundary rules.
const sample = Buffer.alloc(12 + 6 * 20);
sample.write('HYRD');
sample.writeUInt32LE(3, 4);
sample.writeUInt32LE(3, 8);
for (let i = 0; i < 6; i++) {
  sample.writeUInt16LE(i % 3 === 1 ? 1 : 0, 28 + i * 20);
  sample.writeFloatLE(100, 20 + i * 20);
}
const test = yardSegments(sample.buffer);
assert.deepEqual(test.nearby(50, 1200, false), []);
assert.deepEqual(test.nearby(50, 1199, false).map(s => s.i), [0, 1, 2]);
assert.deepEqual(test.nearby(50, -900, true).map(s => s.i), [0, 1, 2]);
assert.deepEqual(test.nearby(50, -901, true), []);
assert.equal(yardSegments(sample.buffer.slice(0, -1)), null);
console.log('[PASS] Yard visibility, distances, file order and boundary ties');
