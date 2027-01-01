import assert from 'node:assert/strict';
import { shoreline, seaMap, N, M } from '../public/nature/sea.js';

function finish(job) {
  let turn, slices = 0;
  do {
    turn = job.next();
    slices++;
  } while (!turn.done);
  return { ...turn.value, slices };
}

// A completely open map needs no propagation. A plateau exactly at the
// threshold has no edge seeds either, but below-threshold cells stay dry.
const n = 128;
for (const value of [0, 1, .5]) {
  const wet = new Float32Array(n * n).fill(value);
  if (value === .5) wet[1] = 0;
  const { dist, near } = finish(shoreline(wet, n));
  assert.ok(near.every(site => site === -1));
  assert.ok(dist.every((d, q) => d === (wet[q] >= .5 ? 1e6 : -1e6)));
}

// A single dry cell in open water, or the reverse. The four nearest
// crossings are exactly a quarter cell away from the isolated centre.
// Check every signed distance, including equal-distance diagonals and
// the outermost rows through which a propagated site can travel.
for (const sign of [1, -1]) {
  const x = 51, z = 70, centre = z * n + x;
  const wet = new Float32Array(n * n).fill(.5 + sign * .375);
  wet[centre] = .5 - sign * .125;
  const { dist, near, slices } = finish(shoreline(wet, n));
  assert.ok(slices > 12, 'seed, propagation and output passes must yield');
  const seeds = new Set([centre, centre - 1, centre + 1, centre - n, centre + n]);
  for (let q = 0; q < wet.length; q++) {
    const dx = Math.abs(q % n - x), dz = Math.abs(Math.floor(q / n) - z);
    const expected = Math.hypot(Math.max(dx, dz) - .25, Math.min(dx, dz));
    assert.equal(dist[q], Math.fround((q === centre ? -sign : sign) * expected));
    assert.ok(seeds.has(near[q]));
  }
}

// A flat coast can reuse a single type for long stretches. Even there the
// job must hand back control during packing, not just at new shore types.
const data = new Uint8Array(N * (N + M) * 4);
const job = seaMap(0, 0, () => -1, (_x, z) => z > 0 ? 1 : -1, data);
let slices = 0;
let turn;
do {
  turn = job.next();
  if (data[((N / 2 + 8) * N) * 4 + 3] && !data[N * N * 4 - 1]) slices++;
} while (!turn.done);
assert.equal(turn.value.data, data);
assert.ok(slices > 1, 'a partially packed sea map spans multiple work slices');
assert.equal(data[N * N * 4 - 1], 255);
// Once shore type was sampled, the engine used to revisit all 262,144
// cells four times. The wave front must keep the same share and extent.
{
  const { data } = finish(seaMap(0, 0, () => -1, (x, z) => z > 0 ? Math.abs(x) < 100 ? 0 : 1 : -1));
  const share = (i, j) => data[((N / 2 + j) * N + N / 2 + i) * 4 + 3];
  assert.equal(share(9, 1), 0, 'river stays fresh');
  assert.ok(share(10, 1) > 0 && share(10, 1) < share(14, 1) && share(14, 1) < 255);
  for (const i of [10, 14, -10, -14, 55]) {
    for (let j = 0; j >= -3; j--) assert.equal(share(i, j), share(i, 1), 'a stronger late arrival cannot replace the first');
    assert.equal(share(i, -4), 0, 'run-up stops after four dry cells');
  }
}
console.log('[OK] Open water, isolated coasts and sliced sea map packing');
