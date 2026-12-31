// Shortcuts must preserve A* constraints, even when several walkers ask in one frame.
import assert from 'node:assert/strict';
import { cellOf, los, nearestFree, plan, stale, walker } from '../public/nav/nav.js';

const G = { heightAt: () => 0, coverAt: () => 0 };
function room() {
  const nx = 96, nz = 80, n = nx * nz;
  return { x0: 0, z0: 0, C: 1, nx, nz, hgt: new Float32Array(n), blk: new Uint8Array(n),
    kind: new Uint8Array(n), cost: new Uint8Array(n).fill(25), dyn: [] };
}
// A cut removes a cardinal edge before its neighbour is sampled. A
// diagonal beside that edge must still detect water on the first plan.
for (const dx of [-1, 1]) for (const dz of [-1, 1]) for (const horizontal of [false, true]) {
  const g = room(), a = cellOf(g, 20, 20), b = cellOf(g, 20 + dx, 20 + dz);
  const side = horizontal ? dx : dz * g.nx, other = b - a - side;
  const direction = horizontal ? (dx > 0 ? 0 : 1) : (dz > 0 ? 2 : 3);
  g.cuts = new Map([[a, 1 << direction], [a + side, 1 << (direction ^ 1)]]);
  g.blk.fill(1);
  for (const id of [a, b, a + side, a + other]) g.blk[id] = 0;
  g.hgt.fill(NaN);
  g.G = { ...G, coverAt: (x, z) => cellOf(g, x, z) === a + side ? 3 : 0 };
  const bend = horizontal ? [20, 20 + dz] : [20 + dx, 20];
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await plan(g.G, 20, 20, 20 + dx, 20 + dz, { grid: g });
    assert.equal(r.ok, true);
    assert.deepEqual(r.pts, [[20, 20], bend, [20 + dx, 20 + dz]]);
  }
  g.blk[a + other] = 1;
  assert.equal((await plan(g.G, 20, 20, 20 + dx, 20 + dz, { grid: g })).ok, false);
}

// Check the clipped ring search against a full-grid ordering. Prefer
// the first reachable ring, then the penalized distance, then row order.
{
  const g = room();
  const ids = Array.from(g.blk.keys());
  for (const id of ids) {
    g.blk[id] = id % 7 !== 0;
    g.kind[id] = id % 3 === 0 ? 1 : 0;
  }
  const allowed = (x, z) => (x + 2 * z) % 5 === 1;
  for (const x of [0, 1, 37, 94, 95]) for (const z of [0, 1, 40, 78, 79]) {
    const rank = id => {
      const dx = id % g.nx - x, dz = Math.floor(id / g.nx) - z;
      return [Math.max(Math.abs(dx), Math.abs(dz)), dx * dx + dz * dz + 6 * g.kind[id]];
    };
    const sorted = ids.filter(id => !g.blk[id] && allowed(id % g.nx, Math.floor(id / g.nx)))
      .sort((a, b) => rank(a)[0] - rank(b)[0] || rank(a)[1] - rank(b)[1] || a - b);
    for (const radius of [0, 1, 3, 40, 100]) {
      const expected = sorted.find(id => rank(id)[0] <= radius) ?? -1;
      assert.equal(nearestFree(g, cellOf(g, x, z), radius, allowed), expected);
    }
  }
  assert.equal(nearestFree(g, g.blk.length), -1);
  g.blk.fill(1);
  assert.equal(nearestFree(g, 0, 200), -1);
}

const street = room();
const route = (grid, ax = 15, az = 36, bx = 74, bz = 36) =>
  plan(G, ax, az, bx, bz, { grid, budget: 1e8, w: 1 });
for (let z = 0; z < street.nz; z++) for (let x = 41; x <= 48; x++) {
  const id = cellOf(street, x, z), crossing = z >= 42 && z <= 46;
  street.kind[id] = crossing ? 3 : 1;
  street.cost[id] = crossing ? 21 : 90;
}
const single = await route(street);
assert.ok(single.ok && single.pts.some(([, z]) => z >= 42));
const [concurrent] = await Promise.all([route(street), route(street, 12, 12, 16, 12)]);
assert.deepEqual(concurrent.pts, single.pts, 'another walker cannot erase the cost of crossing the street');

// A straight shortcut would go over a retaining wall. The same grade
// connecting two actual road cells retains the search's road exception.
const slope = room();
for (let z = 28; z < 43; z++) slope.hgt[cellOf(slope, 42, z)] = 4;
const a = cellOf(slope, 15, 36), b = cellOf(slope, 74, 36);
assert.equal(los(slope, a, b), false);
assert.equal(los(slope, b, a), false);
const detour = await route(slope);
assert.ok(detour.ok && detour.pts.some(([, z]) => z < 28 || z > 42));
slope.kind.fill(2);
assert.ok(los(slope, a, b));
for (const [x, z] of [[34, 33], [33, 34]]) {
  const corner = room();
  corner.blk[cellOf(corner, x, z)] = 1;
  const p = cellOf(corner, 15, 15), q = cellOf(corner, 55, 55);
  assert.equal(los(corner, p, q), false);
  assert.equal(los(corner, q, p), false);
  assert.ok((await route(corner, 15, 15, 55, 55)).pts.length > 2);
}

// A lazy height sample just below the grade limit rounds up in Float32.
const ledge = room();
ledge.G = { heightAt: x => x < 30 ? 100 : 100.7999999 };
ledge.hgt.fill(NaN);
ledge.blk.fill(1);
ledge.blk.fill(0, 36 * ledge.nx, 37 * ledge.nx);
const first = await route(ledge), repeat = await route(ledge);
assert.equal(first.ok, false);
assert.deepEqual(first.pts, repeat.pts);

// An unloaded chunk may keep its route. A new bake at the same key may not.
const byChunk = new Map([['60,60', []]]), collider = { byChunk, _p: new Map(), extra: [] };
const world = { ...G, streamer: { collider } };
const local = grid => plan(world, 30210, 30230, 30280, 30230, { grid, cache: false });
const original = (await local()).grid;
byChunk.delete('60,60');
assert.equal(stale(world, original), false);
const wall = { x0: 30245, x1: 30246, z0: 30210, z1: 30252,
  pts: [30245, 30210, 30246, 30210, 30246, 30252, 30245, 30252] };
byChunk.set('60,60', [wall]);
assert.ok(stale(world, original));
const changed = await local(original);
assert.ok(changed.ok && changed.pts.length > 2);
assert.equal(stale(world, changed.grid), false);
collider._p.set(60 * 65536 + 60, { idx: [] });
assert.ok(stale(world, changed.grid));
const repaved = (await local()).grid;
collider._p.set(60 * 65536 + 60, { idx: [] });
assert.ok(stale(world, repaved));
byChunk.clear();
collider._p.clear();
collider.extra.push(wall);
const withLandmark = await plan(world, 30210, 30230, 30280, 30230);
assert.ok(withLandmark.ok && withLandmark.pts.length > 2);
collider.extra.length = 0;
assert.ok(stale(world, withLandmark.grid));

// Empty or fully cached terrain used to bypass the cell budget.
for (const [dx, dz] of [[1400, 1400], [4000, 1]]) {
  const stats = {};
  await plan(G, 30000, 30000, 30000 + dx, 30000 + dz, { stats, maxExp: 1 });
  assert.ok(stats.cells <= 700000 && stats.C > 1);
}
assert.equal(original.C, 1);
await assert.rejects(plan(G, 0, 0, NaN, 10), /coordinates/);

const keys = new Set(['ShiftLeft']);
const wet = walker({ ...G, keys, coverAt: () => 3, st: { pos: { x: 10, z: 10 }, mode: 'walk' } });
const blocked = wet.go(40, 40, { goalR: 1 });
await new Promise(resolve => setImmediate(resolve));
wet.stop();
assert.equal(await blocked, 'failed');
assert.deepEqual([...keys], ['ShiftLeft']);
console.log('[PASS] Concurrent crossings, grades, corners, streamed walls, route size and blocked starts');
