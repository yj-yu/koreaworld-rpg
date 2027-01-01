// Exercise the shared pool with delayed draws, part removal and a full mesh.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { boxPool } from '../public/props-ext/box-pool.js';

const pending = new Map();
let id = 0;
const raf = globalThis.requestAnimationFrame, cancel = globalThis.cancelAnimationFrame;
globalThis.requestAnimationFrame = fn => { pending.set(++id, fn); return id; };
globalThis.cancelAnimationFrame = key => pending.delete(key);
function frame() {
  assert.equal(pending.size, 1, 'coalesced changes');
  const [flush] = pending.values();
  pending.clear();
  flush();
}

const scene = new THREE.Scene();
const pool = boxPool(THREE, scene), other = boxPool(THREE, scene);
const { mesh, MAX } = pool;
const attrs = [mesh.instanceMatrix, mesh.instanceColor];
const gpu = attrs.map(a => new Float32Array(a.array.length));
const inputs = new Map();
function put(key, n, value) {
  const m = new Float32Array(n * 16).fill(value), c = new Float32Array(n * 3).fill(-value);
  inputs.set(key, { m, c, n });
  pool.set(key, m, c, n);
}
function clear(key) {
  inputs.delete(key);
  pool.clear(key);
}
function draw(start, end) {
  for (const [i, a] of attrs.entries()) {
    const size = a.itemSize;
    assert.deepEqual(a.updateRanges, [{ start: start * size, count: (end - start) * size }]);
    gpu[i].set(a.array.subarray(start * size, end * size), start * size);
    a.onUploadCallback();
    assert.equal(a.updateRanges.length, 0);
    // Compare the uploaded portion with a full repack in stable key order.
    let offset = 0;
    for (const part of inputs.values()) {
      const count = Math.min(MAX - offset, part.n);
      const expected = (i ? part.c : part.m).subarray(0, count * size);
      assert.deepEqual(gpu[i].subarray(offset * size, (offset + count) * size), expected);
      offset += count;
    }
    assert.equal(pool.count, offset);
  }
}

try {
  assert.equal(pool, other);
  put('park', 3, 1); put('ac', 4, 2); put('gate', 5, 3);
  frame(); draw(0, 12);
  assert.deepEqual(scene.children, [mesh]);

  // The shop reuses its arrays. Nobody else moved.
  const ac = inputs.get('ac');
  ac.m.fill(6); ac.c.fill(7);
  other.set('ac', ac.m, ac.c, ac.n);
  frame(); draw(3, 7);

  // Neither a repeated submission nor a new array with identical values
  // invalidates the copies used for the main view and the sun.
  const versions = attrs.map(a => a.version);
  other.set('ac', ac.m, ac.c, ac.n);
  frame();
  other.set('ac', ac.m.slice(), ac.c.slice(), ac.n);
  frame();
  assert.deepEqual(attrs.map(a => a.version), versions);
  ac.c[1] = .5;
  other.set('ac', ac.m, ac.c, ac.n);
  frame();
  other.set('ac', ac.m, ac.c, ac.n);
  frame(); draw(3, 7); // a repeat must retain a pending colour change

  ac.m[24] += 1; // outside either end of the matrix array
  other.set('ac', ac.m, ac.c, ac.n);
  frame(); draw(3, 7);
  ac.m[63] += 1;
  other.set('ac', ac.m, ac.c, ac.n);
  frame(); draw(3, 7);

  // Two flushes without a render. Both writes must reach the GPU.
  put('park', 3, 8); frame();
  put('gate', 5, 9); frame(); draw(0, 12);
  put('ac', 1, 10); frame(); draw(3, 9);
  clear('ac'); frame(); draw(3, 8);

  // Cover the last group, then expose it at exactly its old offset.
  put('park', MAX - 2, 11); frame(); draw(0, MAX);
  put('park', MAX, 12); frame(); draw(0, MAX);
  put('park', MAX - 2, 13); frame(); draw(0, MAX);
  clear('park'); frame(); draw(0, 5);
  const version = mesh.instanceMatrix.version;
  clear('gate'); frame();
  assert.equal(pool.count, 0);
  assert.equal(mesh.instanceMatrix.version, version);
  assert.equal(scene.children.length, 0);
  put('new', 2, 14); frame(); draw(0, 2);

  pool.release();
  assert.equal(scene.userData.boxPool, other);
  clear('new'); other.release();
  assert.equal(pending.size, 0);
  assert.equal(scene.children.length, 0);
  assert.equal(scene.userData.boxPool, undefined);
} finally {
  if (raf) globalThis.requestAnimationFrame = raf; else delete globalThis.requestAnimationFrame;
  if (cancel) globalThis.cancelAnimationFrame = cancel; else delete globalThis.cancelAnimationFrame;
}
console.log('[PASS] Shared boxes, skipped draws, clipping and release');

// Service drops: every wire ends at a bracket on a wall that faces the pole, and no fitting touches a window or another thing on the wall.
{
  const { drops } = await import('../public/app-ext/service-drops.js');
  const { dropBoxes } = await import('../public/props-ext/drop-fittings.js');
  for (const turn of [false, true]) {
    let pts = [3, -5, 13, -5, 13, 5, 3, 5];
    if (turn) pts = [3, 5, 13, 5, 13, -5, 3, -5];
    const b = { x0: 3, x1: 13, z0: -5, z1: 5, top: 10.2, pts }, p = { x: 0, y: 0, z: -4, at: () => [b] }, [D, T] = drops(p);
    assert.equal(p.ends.length, 1);
    const e = p.ends[0];
    assert.ok(e.nx === -1 && e.nz === 0 && e.uz === 1 && Math.abs(e.z + 4.88) < 1e-6, 'the near end of the wall toward the pole');
    assert.ok(Math.abs(D[21] - 2.7) < 1e-5 && Math.abs(D[22] - e.y - .06) < 1e-5 && T.length >= 48 && Math.abs(T[21] - 2.7) < 1e-5, 'power and telephone end at the tip of the arm');
    assert.ok(e.y > 4 && e.y < 7);
  }
  const e = { L: 10 }, windows = [[.5, 2, -2.7, -.7], [.5, 2, .5, 2.3]], box = q => [q[0] - q[3] / 2, q[0] + q[3] / 2, q[1] - q[4] / 2, q[1] + q[4] / 2];
  const hits = (B, W) => B.slice(6).some(q => W.some(w => { const r = box(q); return r[1] > w[0] && r[0] < w[1] && r[3] > w[2] && r[2] < w[3]; }));
  let most = 0;
  for (let seed = 1; seed < 40; seed++) { const B = dropBoxes(e, -6, windows, false, seed); most = Math.max(most, B.length); assert.ok(!hits(B, windows)); }
  assert.ok(most > 14 && most <= 20);
  assert.equal(dropBoxes(e, -6, windows, true, 1).length, 6);
  const pipe = [[.7, .8, -6, 3]];
  assert.ok(!hits(dropBoxes(e, -6, pipe, false, 3), pipe));
}
console.log('[PASS] Service drops end at brackets clear of windows');
