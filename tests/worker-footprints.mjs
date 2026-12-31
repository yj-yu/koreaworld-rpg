import assert from 'node:assert/strict';
import earcut from '../src/earcut.js';

// The chunk worker builds roof caps from a flat Float32 ring. Keep the
// original triangle order and vertex indices, including after a retry.
function check(name, points, indices) {
  const ring = Float32Array.from(points);
  assert.deepEqual(earcut(ring), indices, name);
  assert.deepEqual([...ring], points, name + ' changed the footprint');
}

check('empty', [], []);
check('point', [2,1], []);
check('line', [0,0, 2,2], []);
check('collinear', [0,0, 1,0, 2,0, 3,0], []);
check('closed', [0,0, 4,0, 4,3, 0,3, 0,0], [3,0,1, 1,2,3]);
check('duplicate corner', [0,0, 4,0, 4,0, 4,3, 0,3, 0,0], [2,3,4, 2,4,0]);
check('collinear wall', [0,0, 2,0, 4,0, 4,4, 0,4], [3,4,0, 1,2,3, 3,0,1]);

check('L shape', [0,0, 4,0, 4,2, 2,2, 2,4, 0,4], [4,5,0, 0,1,2, 3,4,0, 0,2,3]);
check('reversed L', [0,4, 2,4, 2,2, 4,2, 4,0, 0,0], [1,0,5, 5,4,3, 2,1,5, 5,3,2]);

// A crossing can leave another ear to clip. If the last pass still stalls,
// keep the original fan around the surviving vertex.
check('crossing repair', [0,1, 3,3, 2,0, 1,2, 4,3, 4,4, 1,4], [4,5,6, 0,1,3, 3,4,6, 6,0,3]);
check('fallback fan', [0,0, 2,2, 0,4, 0,2, 2,1, 2,3, 3,0], [0,6,5, 0,5,4, 0,4,3, 0,3,2, 0,2,1]);
console.log('Worker footprint indices passed');
