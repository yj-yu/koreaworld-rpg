// A live car can keep its spatial index after a search. The index needs
// only edge numbers and point offsets, not the original road graph.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { setImmediate as turn } from 'node:timers/promises';
import { segmentCells } from '../public/traffic-ext/autopilot.js';

if (!globalThis.gc) {
  const child = spawnSync(process.execPath, ['--expose-gc', fileURLToPath(import.meta.url)], { stdio: 'inherit' });
  if (child.error) throw child.error;
  process.exit(child.status ?? 1);
}

function build() {
  const roads = [
    { id: 71, pts: [-24, -7, -16, -7, 32, 16] },
    { id: 3, pts: [-24, -7, -16, -7] },
    { id: 99, pts: [-24, -7, -16, -7], dead: true },
  ];
  return { input: new WeakRef(roads), grid: segmentCells(roads, 16) };
}

const { input, grid } = build();
await turn();
globalThis.gc();
await turn();
globalThis.gc();
assert.equal(input.deref(), undefined, 'the lookup still owns the input graph');

const result = (x, z) => {
  const hits = [];
  for (let i = grid.find(x, z); i < grid.end; i++) hits.push([grid.edge[i], grid.point[i]]);
  return hits;
};
assert.deepEqual(result(-1, -1), [[71, 0], [71, 2], [3, 0]]);
assert.deepEqual(result(2, 1), [[71, 2]]);
assert.deepEqual(result(3, 1), []);
assert.deepEqual(result(-1, -1), [[71, 0], [71, 2], [3, 0]]);
console.log('Road square index releases builders and preserves tie order');
