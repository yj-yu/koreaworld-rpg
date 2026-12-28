// Check the road-to-paint clearance pass with fully contained road
// triangles. Their three corners are the exact overlap polygon, giving
// an independent lift calculation without a mesh clipping implementation.
import assert from 'node:assert/strict';
import { clearPadFaces } from '../public/traffic-ext/hd-paint.js';

function check(x, z, levels, gap, code, orientation) {
  // Paint spans several 8 m cells. Shuffle the index buffer so that
  // triangle offsets cannot be mistaken for vertex numbers.
  const pad = [[x, z], [x + 24, z], [x, z + 16]];
  const paint = [2, 2.5, 2.25], delta = [0, 0, 0];
  const points = [[.75, .125, .125], [.125, .75, .125], [.125, .125, .75]];
  const pos = new Float64Array(27);
  const detail = new Uint16Array([800, 800, 800, 0, 0, 0, code, code, code]);
  for (let i = 0; i < 3; i++) {
    const weights = points[i];
    const X = x + weights[1] * 24, Z = z + weights[2] * 16;
    pos.set([X, levels[i], Z], i * 3);
    pos.set([X, -12, Z], i * 3 + 9); // lower ground cannot lift paint
    pos.set([pad[i][0], paint[i], pad[i][1]], i * 3 + 18);
    const y = weights.reduce((s, w, j) => s + paint[j] * w, 0);
    const lift = (levels[i] + gap - y) / weights.reduce((s, w) => s + w * w, 0);
    for (let j = 0; j < 3; j++) delta[j] = Math.max(delta[j], lift * weights[j]);
  }
  const original = pos.slice();
  const indices = [3, 4, 5, 0, 1, 2, 6, 6, 7, ...orientation];
  const mesh = { pos, detail, idx: Uint32Array.from(indices), bs: [x, 0, z, 1] };
  if (code === 2) clearPadFaces(mesh, 6, 9, 9);
  else clearPadFaces(mesh, 9, 9, 9, i => detail[i] === code, gap);
  assert.deepEqual(pos.slice(0, 18), original.slice(0, 18));
  assert.deepEqual([...mesh.idx], indices);
  for (let i = 0; i < 3; i++) {
    const p = 18 + 3 * i;
    assert.equal(pos[p], original[p]);
    assert.equal(pos[p + 2], original[p + 2]);
    assert.ok(Math.abs(pos[p + 1] - paint[i] - delta[i]) < 1e-10);
    if (delta[i] > 0) assert.ok(mesh.bs[3] >= Math.hypot(pos[p] - x, pos[p + 1], pos[p + 2] - z) - 1e-10);
  }
  if (!delta.some(Boolean)) assert.deepEqual(pos, original);
}

for (const [x, z] of [[-8, -16], [120080, -40960], [-152431.5, 204545.75]]) {
  for (const order of [[6, 7, 8], [8, 7, 6], [7, 8, 6]]) {
    for (const [code, gap] of [[2, .012], [8, .012], [3, .02]]) {
      check(x, z, [0, 1, 1.75], gap, code, order);
      check(x, z, [1, 2.6, 1.9], gap, code, order);
      check(x, z, [3.2, 2.8, 3], gap, code, order);
      check(x, z, [2.09375 - gap + 1e-8, 0, 0], gap, code, order);
    }
  }
}
console.log('[PASS] Road paint clearance across cell boundaries and grades');
