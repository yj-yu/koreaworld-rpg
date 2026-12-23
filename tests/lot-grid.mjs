import assert from 'node:assert/strict';
import { lotGrid, layLots, LOT_CELL } from '../src/lot-grid.js';

const box = (x, z, w, d, deg) => {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), pts = [];
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pts.push(x + c * u * w / 2 - s * v * d / 2, z + s * u * w / 2 + c * v * d / 2);
  const xs = pts.filter((_, i) => !(i % 2)), zs = pts.filter((_, i) => i % 2);
  return { pts, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
};
const at = (x, z) => {
  const m = v => ((Math.floor(v / LOT_CELL) % 32) + 32) % 32, o = (m(z) * 32 + m(x)) * 4;
  return lotGrid.image.data.subarray(o, o + 4);
};
const degrees = v => v / 255 * 90, apart = (a, b) => Math.min(Math.abs(a - b), 90 - Math.abs(a - b));

// Courses follow the walls, whichever wall of the house is the long one, also west and north of the origin.
for (const deg of [0, 20, 44, 70, 88]) for (const tx of [3, -2]) {
  const X = tx * 500 + 60, Z = -500 + 60;
  layLots(tx, -1, [box(X, Z, 12, 9, deg), box(X + 25, Z, 8, 14, deg + 90), box(X, Z + 30, 11, 11, deg)]);
  assert.ok(apart(degrees(at(X, Z)[0]), deg) < 1, `${deg} degrees read ${degrees(at(X, Z)[0])}`);
}

// Houses stand on concrete or blocks, a broad office and an avenue on stone.
const homes = [];
for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) homes.push(box(1010 + i * 20, 1010 + j * 20, 12, 10, 5));
layLots(2, 2, homes);
assert.notEqual(at(1060, 1060)[1], 0);
assert.equal(at(1060, 1060)[2], 0, 'a street of houses is not bare ground');
layLots(2, 2, [box(1060, 1060, 45, 45, 5)]);
assert.equal(at(1060, 1060)[1], 0);
layLots(2, 2, homes, [{ c: 1, pts: [[1000, 1100], [1125, 1100]] }]);
assert.equal(at(1060, 1060)[1], 0);

// Land without houses is a yard, unless an avenue crosses it.
layLots(4, 4, [], [{ c: 1, pts: [[2000, 2060], [2125, 2060]] }]);
assert.equal(at(2060, 2060)[2], 0);
assert.equal(at(2300, 2300)[2], 255);
console.log('[PASS] lot grid');
