// The zebra resolver runs on the worker's typed meshes before publication.
// Check its separating axes against projected corners, including both signs
// of the clearance, then run real pad stamping and survey conflict handling.
import assert from 'node:assert/strict';
import { overlap, separateZebras } from '../public/structs/zebra-apart.js';

function footprint(x, z, w, angle) {
  const u = Math.cos(angle), v = Math.sin(angle);
  const corners = [];
  for (const s of [-w, w]) for (const t of [-1.8, 1.8]) {
    corners.push([x + s * u - t * v, z + s * v + t * u]);
  }
  return { x, z, w, u, v, corners };
}

function penetration(a, b) {
  const project = (q, u, v) => q.corners.map(([x, z]) => x * u + z * v);
  let distance = Infinity;
  for (const q of [a, b]) for (const [u, v] of [[q.u, q.v], [-q.v, q.u]]) {
    const A = project(a, u, v), B = project(b, u, v);
    distance = Math.min(distance, Math.max(...A) - Math.min(...B), Math.max(...B) - Math.min(...A));
  }
  return distance;
}

for (let i = 0; i < 2048; i++) {
  const a = footprint(-120312, 69424, 1 + i % 12, i / 57);
  const b = footprint(a.x + i % 27 - 13, a.z + i % 21 - 10, 2 + i % 5, i / 22);
  const expected = penetration(a, b);
  assert.ok(Math.abs(overlap(a, b) - expected) < 1e-9);
  assert.ok(Math.abs(overlap(b, a) - expected) < 1e-9);
}

// One estimated zebra runs across the X axis. Its first and last rows
// are 3.6 m apart. The surveyed stripe uses a perpendicular UV frame.
function junction(width, offset, height = 0) {
  const pos = [], detail = [], uv = [], col = [], idx = [];
  function vertex(x, y, z, code, u = 0, v = 0, red = 0) {
    pos.push(x, y, z);
    detail.push(code);
    uv.push(u, v);
    col.push(red, 0, 0);
  }
  for (const z of [-25, 25]) for (const x of [-25, 25]) vertex(x, 0, z, 0);
  idx.push(0, 1, 2, 1, 3, 2);
  const first = detail.length;
  for (const v of [0, 1.2, 2.4, 3.6]) for (const u of [-4, 0, 4]) vertex(u, 0, v - 1.8, 2, u, v);
  for (let row = 0; row < 3; row++) for (let k = 0; k < 2; k++) {
    const s = first + 3 * row + k;
    idx.push(s, s + 1, s + 3, s + 1, s + 4, s + 3);
  }
  const end = detail.length;
  for (const v of [0, 3.6]) for (const u of [-width, width]) vertex(v - 1.8, height, offset + u, 2, u, v, width / 30);
  idx.push(end, end + 1, end + 2, end + 1, end + 3, end + 2);
  const road = { pos: Float64Array.from(pos), uv, detail, col, idx: Uint32Array.from(idx) };
  const result = separateZebras(road, first, end, end);
  assert.deepEqual([...road.pos.slice(end * 3)], pos.slice(end * 3), 'surveyed paint is immutable');
  assert.equal(road.idx.length, idx.length - 36 * result.dropped);
  return { ...result, shift: road.pos[first * 3 + 2] - pos[first * 3 + 2] };
}

const clear = { moved: 0, trimmed: 0, dropped: 0, shift: 0 };
assert.deepEqual(junction(3, 0), { ...clear, moved: 1, shift: 5.25 });
assert.deepEqual(junction(9, 0), { ...clear, dropped: 1 });
assert.deepEqual(junction(3, 0, 1.5), clear, 'separate deck');
assert.deepEqual(junction(3, 40), clear, 'different junction');
assert.deepEqual(junction(3, -4.51), clear, 'below the conflict threshold');
assert.deepEqual(junction(3, -4.49), { ...clear, moved: 1, shift: .75 });
console.log('[PASS] Zebra axis distances, clearance, deck separation and survey priority');
