// The wall worker mixes individual roof triangles, stacked bands of one
// facade and solid roof edges. Check the packed output across tile yields.
import assert from 'node:assert/strict';
import { FACE, wallFaces } from '../public/props-ext/facade-relief.js';

const empty = () => ({ pos: [], idx: [], norm: [], uv: [], detail: [], col: [] });
const finish = job => { let r; do r = job.next(); while (!r.done); return r.value; };

function wall(pack, x, lo, hi, u, v0, v1, shade, reverse) {
  const a = pack.pos.length / 3;
  pack.pos.push(x, lo, 12, x + 8, lo, 12, x + 8, hi, 12, x, hi, 12);
  pack.uv.push(0, v0, u, v0, u, v1, 0, v1);
  for (let k = 0; k < 4; k++) {
    pack.norm.push(0, 0, 1);
    pack.detail.push(6000);
    pack.col.push(shade, .25, .4);
  }
  if (reverse) pack.idx.push(a + 1, a + 2, a, a + 2, a + 3, a);
  else pack.idx.push(a, a + 1, a + 2, a, a + 2, a + 3);
}

function sample(count, origin) {
  const pack = empty(), det = empty(), expected = [];
  for (let i = 0; i < count; i++) {
    const x = origin + i * 10;
    if (i % 7 === 0) {
      // A separate triangle followed by two triangles of a wall.
      const a = pack.pos.length / 3;
      pack.pos.push(x, 9, 9, x, 10, 9, x + 8, 9, 9);
      pack.idx.push(a, a + 1, a + 2);
      pack.norm.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      pack.detail.push(0, 0, 0);
      pack.uv.push(0, 0, 0, 0, 0, 0);
      pack.col.push(0, 0, 0, 0, 0, 0, 0, 0, 0);
    }
    wall(pack, x, 0, 3, 3, 0, 1, .2, i % 2);
    wall(pack, x, 3, 9, 3, 1, 3, .6, !(i % 2));
    if (i % 3 === 0) {
      wall(pack, x, 9, 9.1, 0, 0, 0, .4);
      wall(det, x, 9, 10.1, 0, 0, 0, .4);
    }
    expected.push(x, 12, x + 8, 12, 0, 9, 0, 3, 0, 3, 6000, 6000, 0, 1,
      .2, .25, .4, .6, .25, .4, 0, i % 3 === 0 ? 10.1 : 0);
  }
  return { job: wallFaces(pack, det, 1), expected: Float32Array.from(expected) };
}

function check(result, expected) {
  assert.equal(result.buffer.byteLength, expected.byteLength, 'no spare page in a cached tile');
  assert.deepEqual(result.subarray(), expected);
  assert.equal(result.bays.length, 0);
  assert.equal(result.works.length, 0);
}

for (const n of [0, 1, 255, 256, 257, 512]) {
  const { job, expected } = sample(n, -123456.78);
  check(finish(job), expected);
}

// Never share scratch between a suspended survey and its neighbour.
const a = sample(513, 170010.7), b = sample(513, -33420.6);
let left, right;
do {
  left = a.job.next();
  right = b.job.next();
  assert.equal(left.done, right.done);
} while (!left.done);
check(left.value, a.expected);
check(right.value, b.expected);

// Different wings can land on the same float32 coordinate. Compare the
// original positions until deciding whether their storeys really meet.
const wings = empty();
wall(wings, 174000, 0, 3, 4, 0, 1, .2);
wall(wings, 174000.001, 3, 9, 4, 1, 3, .6);
assert.equal(finish(wallFaces(wings)).length, 2 * FACE);
console.log('[OK] regional facade bands, parapets and interleaved survey buffers');
