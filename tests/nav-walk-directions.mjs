// node tests/nav-walk-directions.mjs
import assert from 'node:assert/strict';
import { plan, cellOf } from '../public/nav/nav.js';

function room(nx, nz, x0, z0) {
  const n = nx * nz;
  return { nx, nz, x0, z0, C: 1, hgt: new Float32Array(n), kind: new Uint8Array(n),
    cost: new Uint8Array(n).fill(25), blk: new Uint8Array(n), dyn: [] };
}
const route = (grid, a, b, options) =>
  plan({}, ...a, ...b, { grid, budget: 1e8, ...options });

// All eight directions, with a different row stride on the second use of the pool.
// A one-point path must not read a stale parent left by an earlier search.
for (const grid of [room(821, 821, 197000, 165000), room(177, 143, -36000, 180000)]) {
  const x = grid.x0 + (grid.nx >> 1), z = grid.z0 + (grid.nz >> 1);
  const center = [x, z], radius = Math.floor(Math.min(grid.nx, grid.nz) / 3);
  for (const dx of [-radius, 0, radius]) for (const dz of [-radius, 0, radius]) {
    const end = [x + dx, z + dz];
    const r = await route(grid, center, end);
    assert.ok(r.ok);
    assert.deepEqual(r.pts, dx || dz ? [center, end] : [center]);
    const short = await route(grid, end, center, { maxExp: 0 });
    assert.deepEqual(short.pts, [end]);
  }
}

// Lazy water sampling at a diagonal corner cannot allow a walker to skip a
// blocked bank. A narrow bridge is the only way across, in either direction.
const g = room(400, 260, 0, 0);
g.G = { heightAt: () => 0, coverAt: x => x >= 170 && x < 205 ? 3 : 0 };
g.hgt.fill(NaN);
for (let x = 170; x < 205; x++) g.kind[cellOf(g, x, 190)] = 2;
const a = [40, 40], b = [350, 43];
const both = await Promise.all([route(g, a, b, { budget: 0 }), route(g, b, a, { budget: 0 })]);
for (const [i, r] of both.entries()) {
  assert.ok(r.ok && r.pts.some(([, z]) => z === 190));
  const repeat = await route(g, i ? b : a, i ? a : b);
  assert.deepEqual(r.pts, repeat.pts);
}
g.kind.fill(0);
g.hgt.fill(NaN);
const partial = await route(g, a, b);
assert.ok(!partial.ok && partial.pts.length > 1);
assert.ok(partial.pts.every(([x]) => x < 170));
console.log('Walking directions, changed stride, interrupted search, lazy river and concurrent bridge ok');
