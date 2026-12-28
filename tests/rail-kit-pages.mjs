import assert from 'node:assert/strict';
import { railKit, mat, toGeometry } from '../public/props-ext/rail-kit.js';
import * as THREE from 'three';

const steel = mat(.1, .3, .59, .51, .79, 1.7);
const paint = mat(.95, .5, .23, .49, .17, 0);
const kit = railKit();
const attrs = ['position', 'normal', 'color', 'aE', 'aF', 'index'];
for (const a of Object.values(kit.data())) assert.equal(a.byteLength, 0);

// Every third vertex is the end of a triangle, so faces straddle both
// attribute page boundaries and the last index representable by Uint16.
let count = 0;
function extend(to) {
  for (; count < to; count++) {
    const x = count / 7;
    kit.at({sx: count % 2 ? -1 : 1, z: 20}, () =>
      kit.tri([x, 0, 0], [x + 1, 0, 0], [x, 1, 0], count % 3 ? paint : steel));
  }
}
function verify(d, triangles) {
  assert.deepEqual(Object.keys(d), attrs);
  assert.equal(new Set(Object.values(d).map(a => a.buffer)).size, attrs.length);
  for (const a of Object.values(d)) assert.equal(a.byteLength, a.buffer.byteLength);
  assert.equal(d.index.length, 3 * triangles);
  assert.equal(d.position.length, 9 * triangles);
  for (let i = 0; i < triangles; i++) {
    const sx = i % 2 ? -1 : 1, x = i / 7, m = i % 3 ? paint : steel;
    for (let j = 0; j < 3; j++) {
      const k = i * 3 + j;
      assert.equal(d.index[k], i * 3 + (sx === 1 || j === 0 ? j : 3 - j));
      assert.equal(d.position[k * 3], Math.fround(0 + sx * (x + Number(j === 1))));
      assert.equal(d.position[k * 3 + 1], Number(j === 2));
      assert.equal(d.position[k * 3 + 2], 20);
      assert.equal(d.normal[k * 3 + 2], 1);
      for (let c = 0; c < 3; c++) assert.equal(d.color[k * 3 + c], Math.fround(m[c]));
      assert.equal(d.aF[k * 2], Math.fround(m[3]));
      assert.equal(d.aF[k * 2 + 1], Math.fround(m[4]));
      assert.equal(d.aE[k], Math.fround(m[5]));
    }
  }
}

extend(21845);
const small = kit.data();
assert.ok(small.index instanceof Uint16Array);
// Same transfer list used in train-worker.js. Its detached buffers must
// never be the source for the next snapshot.
const snapshot = structuredClone(small, {transfer: Object.values(small).map(a => a.buffer)});
assert.equal(small.index.byteLength, 0);
extend(21848);
const big = kit.data();
assert.ok(big.index instanceof Uint32Array);
verify(snapshot, 21845);
verify(big, 21848);
const geo = toGeometry(THREE, big);
assert.equal(geo.index.array.at(-1), 65542);
geo.dispose();

// A painted seam splits a coplanar vertex. A sharp crease also splits
// it without a paint change. A closed smooth ring can share the seam.
function grid(rows, material, opt) {
  const k = railKit();
  k.grid(rows, material, opt);
  return k.data();
}
const flat = [0, 1, 2].map(x => [[x, 0, 0], [x, 1, 0]]);
assert.deepEqual([...grid(flat, steel).index], [0,1,2,0,2,3,1,4,5,1,5,2]);
assert.equal(grid(flat, i => i ? paint : steel).position.length, 8 * 3);
const folded = [flat[0], flat[1], [[1, 0, 1], [1, 1, 1]]];
assert.equal(grid(folded, steel).position.length, 8 * 3);
assert.equal(grid(folded, steel, {crease: 95}).position.length, 6 * 3);
const ring = [0, 1].map(x => [[x, 0, 0], [x, 1, 0], [x, 1, 1], [x, 0, 1]]);
const smooth = grid(ring, steel, {closed: true, crease: 95});
assert.equal(smooth.position.length, 8 * 3);
assert.deepEqual([...smooth.index.slice(-6)], [7, 6, 1, 7, 1, 0]);
assert.equal(grid(ring, (_, j) => j === 1 ? null : steel, {closed: true}).index.length, 18);
console.log('[PASS] Rail geometry pages, worker transfer, winding, smoothing and wide indices');
