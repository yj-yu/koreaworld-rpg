// Sloping shop walls have a second window grid when road structures
// are enabled. Exercise those streets without generating a whole tile.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heightAt } from '../scripts/bake-props.mjs';
import { decodeChunk } from '../src/chunk-format.js';
import { sill } from '../public/structs/road-structs.js';
import { FRAME, SILL, LINTEL } from '../public/props-ext/facade-relief.js';
import { wallIndex } from '../public/props-ext/storefronts.js';
import { writer } from '../public/props-ext/storefront-kit.js';
import { upper as itaewon } from '../public/props-ext/itaewon-upper.js';
import { upper as euljiro } from '../public/props-ext/euljiro-upper.js';

// Measured near wall fragments, in metres. Tile z, building, edge,
// window columns, class, then pairs of absolute top and full storeys.
// These are the worker's wall boundaries, independent of the trim data.
const rows = [
  [6, 42, 3, 3, 5, 66.596, 1],
  [6, 67, 6, 7, 1, 70.637, 1],
  [6, 93, 4, 3, 2, 68.598, 1],
  [6, 101, 4, 1, 2, 68.536, 1, 74.977, 2],
  [6, 101, 5, 4, 1, 68.536, 1, 74.977, 2],
  [7, 592, 3, 2, 5, 65.535, 1],
  [7, 763, 8, 2, 2, 69.232, 1],
  [7, 767, 0, 3, 5, 67.358, 1, 70.358, 1],
  [-1, 451, 7, 2, 2, 41.077, 1, 43.822, 1],
  [-1, 451, 8, 5, 2, 41.077, 1, 43.822, 1],
  [-1, 451, 10, 3, 2, 38.332, 1, 43.822, 2],
  [-1, 458, 0, 7, 0, 37.159, 1, 47.069, 3],
  [-1, 462, 8, 3, 2, 37.592, 1, 43.944, 2],
  [-1, 690, 1, 3, 1, 38.056, 1],
  [-1, 690, 2, 0],
];
const tiles = new Map(), bends = [];
let checks = 0;
for (const [z, id, edge, n, c, ...levels] of rows) {
  if (!tiles.has(z)) {
    const bytes = readFileSync(new URL('../public/chunks/c_2_' + z + '.bin', import.meta.url));
    tiles.set(z, decodeChunk(Uint8Array.from(bytes).buffer));
  }
  const p = tiles.get(z).buildings[id].pts, j = edge * 2, k = (j + 2) % p.length;
  const x = p[k], v = p[k + 1], dx = p[j] - x, dz = p[j + 1] - v;
  const length = Math.hypot(dx, dz), rx = dx / length, rz = dz / length, nx = -rz, nz = rx;
  const y = sill((t, d) => [x + dx * t + nx * d, v + dz * t + nz * d], heightAt);
  const upper = z < 0 ? euljiro : itaewon, count = Math.round(length / 4.5);
  const f = [x, v, rx, rz, nx, nz, y, 4.2, length / count, 0, -1, count];
  const site = wallIndex([upper])(x + dx / 2, v + dz / 2, nx, nz);
  assert.ok(site && site.n === n);
  const blocked = [];
  let start = y + 4.2;
  for (let i = 0; i < levels.length; i += 2) {
    const step = (levels[i] - start) / levels[i + 1];
    for (let j = 0; j < levels[i + 1]; j++) {
      const lo = start + step * (j + SILL[c]) - .01, hi = start + step * (j + LINTEL[c]) + .01;
      for (let u = 0; u < n; u++)
        blocked.push([(u + FRAME[c]) * length / n - .01, (u + 1 - FRAME[c]) * length / n + .01, lo, hi]);
    }
    start = levels[i];
  }
  const signs = {};
  if (id === 763) {
    // The hanging sign crosses the middle mullion.
    signs.blades = [x + rx * 4.2, v + rz * 4.2, y + 4.85, y + 7.79];
    blocked.push([4.2 - .48, 4.2 + .48, y + 4.85, y + 7.79]);
  }
  if (id === 101 && edge === 5) blocked.push([.22, .412, y + 6.84, y + 13.28]);
  const parts = upper.prepare(site, f, signs);
  assert.ok(parts.length, 'missing upper wall ' + [z, id, edge]);
  if (id === 763) assert.equal(parts.length, 2);
  assert.ok(!upper.prepare(site, f.map((a, i) => i === 6 ? a + .2 : a), signs).length);
  for (const part of parts) if (part.type === 'bend') bends.push(y + part.hi);
  for (const level of [0, 1, 2]) {
    const W = writer();
    W.put({ x: 0, z: 0, rx: 1, rz: 0, nx: 0, nz: 1, y, ky: 1 });
    for (const part of parts) upper.draw(W, part, length, level);
    assert.ok(W.triangles > 0);
    const { P, I } = W;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
      const x0 = Math.min(P[a], P[b], P[c]), x1 = Math.max(P[a], P[b], P[c]);
      const y0 = Math.min(P[a + 1], P[b + 1], P[c + 1]), y1 = Math.max(P[a + 1], P[b + 1], P[c + 1]);
      assert.ok(y0 > y + 4.2 && y1 < (n ? levels.at(-2) + .9 : y + site.top));
      assert.ok(!blocked.some(([l, r, lo, hi]) => x0 < r && x1 > l && y0 < hi && y1 > lo), 'window or fixture ' + [z, id, edge]);
      checks++;
    }
  }
}
assert.equal(bends.length, 2);
assert.ok(Math.abs(bends[0] - bends[1]) < .002, 'one continuous eave around the corner');
console.log('Upper grids', rows.length, 'street fronts,', checks, 'triangles');
