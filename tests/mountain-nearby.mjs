import assert from 'node:assert/strict';
import { PEAKS } from '../public/mountains/peaks.js';
import { peaksNear } from '../public/mountains/nearby.js';
import { sites } from '../public/mountains/tops.js';
import { notice } from '../public/mountains/facts.js';

const reference = (x, z, r) => PEAKS.filter(p => Math.abs(p.x - x) < r && Math.abs(p.z - z) < r);
let samples = 0;
for (const p of PEAKS) {
  for (const r of [42, 260, 340, 680, 800, 1100, 4096, 13000, Infinity]) {
    for (const d of [0, -r, r, r - .01, -r + .01, r + .01]) {
      for (const [x, z] of [[p.x + d, p.z], [p.x, p.z + d]]) {
        assert.deepEqual(peaksNear(x, z, r), reference(x, z, r));
        samples++;
      }
    }
  }
}
assert.deepEqual(peaksNear(NaN, 0, 900), []);
assert.deepEqual(peaksNear(0, 0, 0), []);
const env = { H: () => 800, cover: () => 1, road: () => false };
const original = Date.now;
let changes = 0, fixed = 0;
try {
  for (const park of [true, false]) {
    const p = PEAKS.find(p => !!p.park === park && !p.parts.bare && !p.marked);
    for (const month of [2, 5, 11, 12]) {
      let last, prior;
      for (const d of [14, 15, 16, 17, 14]) {
        // Midnight in Korea is still the previous UTC calendar date.
        Date.now = () => Date.UTC(2026, month - 1, d - 1, 15);
        const visible = sites('trail', p.x, p.z, 300, env);
        const board = visible.find(s => s.t === 'board');
        const soil = visible.find(s => s.t === 'soil');
        assert.ok(soil);
        assert.deepEqual(board?.notice ?? null, notice(p, { m:month, d }));
        if (prior) {
          assert.equal(soil, prior);
          if (JSON.stringify(board?.notice) === JSON.stringify(last?.notice)) {
            assert.equal(board, last);
            fixed++;
          } else {
            if (last && board) {
              assert.equal(board.was, last.k);
              assert.notEqual(board.k, last.k);
            }
            changes++;
          }
        }
        prior = soil;
        last = board;
      }
    }
  }
} finally {
  Date.now = original;
}
assert.ok(changes > 0 && fixed > 0);
console.log('Mountain queries and notice transitions', { samples, changes, fixed });
