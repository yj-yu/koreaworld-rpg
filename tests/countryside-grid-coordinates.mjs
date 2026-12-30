import assert from 'node:assert/strict';
import test from 'node:test';
import { createGrid } from '../public/countryside/grid.js';

test('grid caches negative cells and distant tool coordinates without wrapping', () => {
  let calls = 0;
  const grid = createGrid({
    cell: 100,
    pick(i, j) {
      calls++;
      return { k: [i, j], x: i * 100 + 50, z: j * 100 + 50 };
    },
  });
  const cells = [
    [-1, -1], [0, -1], [0, 0], [-1, 0],
    [-16384, -16384], [16383, 16383],
    [0, 16384], [1, -16384], [0, -16385], [-1, 16383],
    [32768, 0], [-32768, 0], [0, 32768], [0, -32768],
  ];
  for (const [i, j] of [...cells, ...cells.toReversed()]) {
    const sites = grid.near(i * 100 + 50, j * 100 + 50, 1, {});
    assert.deepEqual(sites.map(s => s.k), [[i, j]]);
  }
  assert.equal(calls, cells.length);
});
