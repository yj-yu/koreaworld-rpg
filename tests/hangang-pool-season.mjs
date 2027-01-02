// The outdoor pools of the Hangang parks hold water from 19 June to 30 August only (Seoul, season of 2026). They used to be full in January.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setHanRiverData } from '../src/hanriver.js';
import { decodeSurfaceTile, sampleTerrainTile } from '../src/streamer.js';
import { SHUT, joints, poolFull } from '../public/hanriver/pool-season.js';
const { pools } = JSON.parse(readFileSync(new URL('../public/data/hangang-pools.json', import.meta.url)));
const at = (mo, d, y = 2026, h = 3) => Date.UTC(y, mo - 1, d, h), full = t => pools.filter(p => poolFull(p.id, t, null)).length;
assert.equal(pools.length, 17);
for (const t of [at(1, 2, 2027), at(4, 20), at(6, 18), at(8, 31), at(10, 9), at(12, 24)]) assert.equal(full(t), 0, 'empty on ' + new Date(t).toISOString());
for (const t of [at(6, 19), at(7, 20), at(8, 30)]) assert.equal(full(t), 14, 'full, but Jamwon is being rebuilt, on ' + new Date(t).toISOString());
assert.equal(full(at(6, 18, 2026, 16)), 14, 'the day changes at midnight in Korea');
assert.equal(full(at(7, 1, 2028)), 17, 'Jamwon is back');
assert.equal(SHUT.ids.filter(i => pools.some(p => p.id.startsWith(i))).length, 3);
assert.equal(poolFull('x', at(1, 2), 'green'), true); assert.equal(poolFull('x', at(7, 2), 'bare'), false);
// joints stay inside the outline, L shapes included
const L = [[0, 0], [30, 0], [30, 10], [12, 10], [12, 25], [0, 25]], inside = (x, z) => x > -.01 && z > -.01 && (z < 10.01 ? x < 30.01 : x < 12.01 && z < 25.01);
const J = joints(L); assert.ok(J.length >= 9, 'joints ' + J.length);
for (const [a, b] of J) for (const k of [.01, .3, .5, .7, .99]) assert.ok(inside(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k));
// Decode through the walking surface. The older 10 m DEM alone misses
// both the bank survey and the transitions on either side of tile edges.
const read = file => readFileSync(new URL('../public/' + file, import.meta.url));
setHanRiverData(JSON.parse(read('data/han-river.json')));
const tiles = new Map();
let hits = 0;
for (const { p, y, id } of pools) {
  for (const [a,b] of [...joints(p), ...p.map((q,i) => [p.at(i-1),q])]) {
    const n = Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));
    for (let i=0; i<n; i++) {
      const x = a[0]+(b[0]-a[0])*i/n, z = a[1]+(b[1]-a[1])*i/n;
      const k = Math.floor(x/1000)+'_'+Math.floor(z/1000);
      if (!tiles.has(k)) tiles.set(k,decodeSurfaceTile(read('chunks/height_'+k+'.bin')));
      const ground = sampleTerrainTile(tiles.get(k),x,z);
      assert(Math.abs(ground-y) < .005,'uneven deck at '+[id,x,z,ground,y]);
      hits++;
    }
  }
}
assert(tiles.size >= 10 && hits > 10000);
console.log('PASS hangang-pool-season', hits, 'deck samples');
