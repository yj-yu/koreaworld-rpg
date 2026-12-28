import assert from 'node:assert/strict';
import { refitForecourts } from '../scripts/lib/refit-forecourts.mjs';

// A road can rotate past heading zero. Moving onto a crossing or the
// far carriageway would silently reverse the forecourt's entry.
const candidates = [
  { cx: 13.52, cz: 0, yaw: 2 },
  { cx: 0, cz: 0, yaw: 63 },
  { cx: 0, cz: 0, yaw: 130 },
  { cx: -18.1, cz: 0, yaw: 252 },
  null
];
const source = Buffer.alloc(12 + 11 * candidates.length);
const rows = candidates.map((_, i) => {
  const o = 12 + 11 * i;
  source.set([252, 46, 9], o + 8);
  return { o, x: 0, z: 0, hl: 5.5, hd: 3.75, kd: 9 };
});
const occupied = [];
const result = refitForecourts(source, rows, {
  signed: [[101, 4]], taken: occupied,
  nearestRoad: () => ({}),
  site(x, z, road, sizes) {
    assert.deepEqual(sizes, [[5.5, 3.75, 9]]);
    assert.deepEqual(occupied[0], [101, 4]);
    return candidates.shift();
  }
});
assert.equal(result.length, 1);
assert.equal(result[0].readInt32LE(), 135);
assert.deepEqual([...result[0].subarray(8)], [2, 46, 9]);
assert.deepEqual(occupied, [[101, 4], [13.5, 0]]);
assert.equal(source[12 + 11 + 8], 252);
console.log('[PASS] Estimated forecourt range, orientation, bay capacity and rounding');
