// The finder of walkable floors (scripts/regional-landmarks/floors) and the floors it wrote for placed landmarks.
import assert from 'node:assert/strict';
import path from 'node:path';
import { bespokeSites } from '../scripts/lib/bespoke-sites.mjs';
import { trianglesOf } from '../scripts/regional-landmarks/floors/mesh.mjs';
import { floorOf, lookDown } from '../scripts/regional-landmarks/floors/raster.mjs';
import { rectangles } from '../scripts/regional-landmarks/floors/rects.mjs';

// A slab of 4 x 2 m at 0.5 m with a low table top over its right half: only the left half has room for a person.
const quad = (x0, x1, z0, z1, y, up = true) => { const c = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([x, z]) => [x, y, z]), [a, b, d, e] = up ? c : [...c].reverse(); return [a, b, d, a, d, e].flat(); };
const tri = [...quad(0, 4, 0, 2, .5), ...quad(2, 4, 0, 2, 1.4, false)], grid = lookDown(tri, [-1, 5, -1, 3], .25);
const level = grid.hits.map(h => floorOf(h, 1.6, 1.8)), [slab, ...rest] = rectangles(grid, level);
assert.deepEqual([slab.x0, slab.x1, slab.z0, slab.z1, slab.y, slab.area, rest.length], [0, 2, 0, 2, .5, 4, 0], 'one floor with headroom');
assert.equal(floorOf([[.4, false]], 1.6, 1.8), null, 'a face seen from below is no floor');
assert.equal(floorOf([[2.4, true]], 1.6, 1.8), null, 'a roof is no floor');

// An L is two rectangles, and a step between them keeps two heights.
const L = { nx: 4, nz: 4, size: 1, x0: 0, z0: 0 }, y = Array.from({ length: 16 }, (_, k) => (k >> 2 >= 2 ? 1 : k % 4 < 2 ? 1 : null));
assert.deepEqual(rectangles(L, y, { minArea: 1 }).map(r => r.area), [8, 4]);
assert.deepEqual(rectangles(L, y.map((v, k) => (k >> 2 === 3 ? 1.3 : v)), { minArea: 3 }).map(r => +r.y.toFixed(2)).sort(), [1, 1.3]);

let floors = 0;
for (const { hero, meta } of bespokeSites()) for (const { pts, h, slope } of meta.plat ?? []) {
  floors++;
  assert.ok(pts.length >= 3 && pts.flat().every(Number.isFinite) && Number.isFinite(h ?? slope?.[0] ?? 0), hero.id + ': floor');
}
const yard = bespokeSites().find(s => s.hero.id === 'gyeongsan-hwanseongsa-daeungjeon');
assert.ok(yard.meta.plat.some(p => Math.abs(p.h + .45) < .03), 'the paved yard of Hwanseongsa carries people');
assert.ok((await trianglesOf(path.join('public', yard.meta.glb))).length > 9 * 5000);
console.log(`[PASS] ${floors} landmark floors, finder keeps headroom and heights apart`);
