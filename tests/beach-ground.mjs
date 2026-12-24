// Ground of sand beaches outside Seoul (public/app-ext/beach-ground.js, called from korea-stream.js buildTerrain), without the network:
// a straight south coast with an outlined beach, a hotel mound of the radar elevation behind it, a wooded cape and a tile seam.
// Run: node tests/beach-ground.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { scanInside, ringRow } from '../src/korea-stream.js';
import { beachGround, sandHeight, rise, nearest, CREST, REACH, MARGIN } from '../public/app-ext/beach-ground.js';

const box = (x0, z0, x1, z1) => ({ x0, z0, x1, z1, pts: new Float32Array([x0, z0, x1, z0, x1, z1, x0, z1]) });
// sea south of z = 600, sand 60 m deep in front of a town between x = 200 and 1500, a wooded cape west of it
const SEA = box(-3000, 600, 4000, 4000), SAND = { zk: 8, ...box(200, 540, 1500, 600) };
const mvts = [{ z: [SAND], w: [{ sea: true, o: [SEA], h: [], x0: SEA.x0, z0: SEA.z0, x1: SEA.x1, z1: SEA.z1 }] }];
const dem = (x, z) => z >= 600 ? 0 : x < 120 ? Math.min(40, (600 - z) * .5) : 5 + 20 * Math.max(0, 1 - Math.hypot(x - 1000, z - 500) / 100);
async function tile(tx, tz) {
  const n = 105, cell = 10, x0 = tx * 1000 - 20, z0 = tz * 1000 - 20, heights = new Float32Array(n * n), cover = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + i * cell, z = z0 + j * cell, q = j * n + i; heights[q] = dem(x, z); cover[q] = z >= 600 ? 3 : z >= 540 && x >= 200 ? 8 : x < 120 ? 1 : 0; }
  const open = (i, j) => { const x = x0 + i * cell, z = z0 + j * cell; return x < 120 ? dem(x, z) : 5; };
  const changed = await beachGround({ n, cell, x0, z0, heights, cover, inlandW: new Uint8Array(n * n), mvts, open, wood: x => x < 120, ground: () => 0, scanInside, ringRow, brk: async () => {} });
  return { changed, at: (x, z) => heights[Math.round((z - z0) / cell) * n + Math.round((x - x0) / cell)] };
}
const A = await tile(0, 0), B = await tile(1, 0);
assert.ok(A.changed > 0);
// 1. the sand rises evenly from the water, no hump where the hotel lifted the elevation to 25 m
for (let x = 300; x <= 1000; x += 50) {
  let last = 0;
  for (let z = 590; z >= 540; z -= 10) { const h = A.at(x, z); assert.ok(h > last && h - last < 1.2, `sand climbs gently at ${x},${z}: ${last} to ${h}`); last = h; }
  assert.ok(A.at(x, 590) < 1 && last > 2.5 && last <= CREST, `first sand ${A.at(x, 590)}, back edge ${last} at ${x}`);
  for (let z = 530; z >= 440; z -= 10) { const h = A.at(x, z); assert.ok(h > 2.5 && h < 6.5, `promenade at ${x},${z}: ${h.toFixed(1)} m (elevation ${dem(x, z).toFixed(1)})`); }
}
// 2. the wooded cape beside the beach keeps its height
for (const [x, z] of [[20, 540], [50, 520], [80, 560]]) assert.ok(A.at(x, z) >= dem(x, z) - 1, `cape ${x},${z}: ${A.at(x, z)} of ${dem(x, z)}`);
// 3. both tiles of a seam hold the same ground
for (let z = 0; z < 600; z += 10) for (const x of [980, 990, 1000, 1010, 1020]) assert.ok(Math.abs(A.at(x, z) - B.at(x, z)) < 1e-4, `seam ${x},${z}`);
// 4. pieces: profile, limit and nearest cells
assert.ok(sandHeight(20, 20) < 2 && sandHeight(60, 60) > 3.5 && sandHeight(1e3, 1e3) === CREST);
assert.ok(rise(0) < 1 && rise(100) < 3 && rise(REACH) > 60 && MARGIN > REACH);
{ const N = 40, m = new Uint8Array(N * N); for (const q of [45, 700, 1301]) m[q] = 1; const S = nearest(N, m); for (let q = 0; q < N * N; q += 7) { const d = s => Math.hypot(q % N - s % N, Math.floor(q / N) - Math.floor(s / N)); assert.ok(d(S[q]) <= Math.min(d(45), d(700), d(1301)) + .5); } }
// 5. inland sand (no sea in reach) changes nothing
assert.equal(await beachGround({ n: 105, cell: 10, x0: -20, z0: -20, heights: new Float32Array(105 * 105), cover: new Uint8Array(105 * 105), inlandW: new Uint8Array(105 * 105), mvts: [{ z: [SAND], w: [] }], open: null, wood: () => false, ground: () => 0, scanInside, ringRow, brk: async () => {} }), 0);
assert.ok(!/[\u00b7\u2013\u2014]/.test(fs.readFileSync(new URL('../public/app-ext/beach-ground.js', import.meta.url), 'utf8')));
console.log('[PASS] beach ground: even sand, level promenade in front of a 25 m radar mound, wooded cape kept, same cells on both sides of a tile seam');
