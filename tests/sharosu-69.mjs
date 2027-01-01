// Both bays of the one-storey restaurant share a single continuous board.
// Build the real near tile and exercise the same road and stair filters.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nearBuilder } from '../scripts/lib/near-builder.mjs';
import { centre, buildingsOf } from '../scripts/snu-station/build.mjs';
import { check, small } from '../scripts/snu-station/fronts.mjs';
import { decodeTerrainTile, decodeTerrainOverview } from '../src/chunk-format.js';
import { ChunkCollider, pointInPoly, sampleTri } from '../src/streamer.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { planChunkSigns } from '../src/signs.js';
import { wallIndex } from '../public/props-ext/storefronts.js';
import { shopFronts, stairOf } from '../public/props-ext/shop-frames.js';
import { doorOf, writer, front, S } from '../public/props-ext/storefront-kit.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const json = path => JSON.parse(read(path));
const buf = path => new Uint8Array(read('public/' + path)).buffer;
const src = json('data/snu-station/fronts/sharosu.json');
assert.deepEqual(check('sharosu', src), []);
assert.equal(read('public/data/storefronts/sharosu.json').toString(), small(src));
const lookup = wallIndex([json('public/data/storefronts/sharosu.json')]);
const manifest = json('public/chunks/manifest.json'), key = '-4,19';
const fetch = globalThis.fetch;
let data;
try {
  globalThis.fetch = async p => p === 'data/building-colors.json' || p === 'data/worker-tables.json'
    ? Response.json(json('public/' + p)) : new Response(null, { status: 404 });
  data = await loadWorkerData(p => p);
} finally { globalThis.fetch = fetch; }
const build = await nearBuilder(manifest.grid, decodeTerrainOverview(buf(manifest.terrain.overview)), data);
const dem = buf('chunks/height_-2_9.bin'), tile = decodeTerrainTile(dem, 1);
const heightAt = (x, z) => sampleTri(tile.heights, tile.n, tile.n, tile.x0, tile.z0, tile.cell, x, z, tile.cover);
const { shop, coll, road } = await build(key, buf('chunks/' + manifest.chunks[key].file), dem);
const collider = new ChunkCollider();
collider.setChunk(key, coll);
collider.setRoad(key, road);
const source = buildingsOf('-4_19')[179], [cx, cz] = centre(source.pts);
const owner = coll.find(c => c.k === source.k && Math.hypot(centre(c.pts)[0] - cx, centre(c.pts)[1] - cz) < .05);
assert.ok(owner && owner.fl === 1);
const q = shopFronts(shop.pos, shop.norm, shop.uv, 0, 0, Infinity)
  .find(([x, z, rx, rz, , , , , w, , , n]) => Math.hypot(x + rx * w * n / 2 + 1903.1, z + rz * w * n / 2 - 9770) < .15);
const [x, z, rx, rz, nx, nz, y, height, w, first, dir, n, seed] = q;
const X = (a, d) => x + rx * a + nx * d, Z = (a, d) => z + rz * a + nz * d;
const site = lookup(X(w, 0), Z(w, 0), nx, nz);
assert.ok(n === 2 && site.bays.length === 2 && site.bays.every(o => o.win === 'lowfold'));
const signs = planChunkSigns(json('public/chunks/s_-4_19.json'), {
  blds: coll, shop, pip: pointInPoly, heightAt, signFaces: data.signFaces.get(key), signMountCm: manifest.signMountCm?.[key],
}).filter(([f]) => f[11] === owner);
assert.ok(signs.length, 'keep the existing tenant sign');
const budget = [];
for (const lv of [0, 1, 2]) {
  let total = 0, prints = 0;
  for (let i = 0; i < n; i++) {
    const bay = first + i * dir, start = i * w, [a, b] = doorOf(w, bay);
    assert.ok(!stairOf(w, seed, bay, height) && Math.abs(b - a - .95) < 1e-6);
    const can = (t, d) => collider.kindAt(X(start + t, d), Z(start + t, d)) !== 1
      && !(collider.roofAt(X(start + t, d), Z(start + t, d), Infinity) > y + 2);
    const draw = allow => {
      const W = writer();
      W.put({ x: 0, y: 0, z: 0, rx: 1, rz: 0, nx: 0, nz: 1, ky: height / 4.2 });
      front(W, site.bays[i], w, bay, lv, allow);
      return W;
    };
    const W = draw(can), blocked = draw(() => false);
    assert.ok(blocked.P.every((v, j) => j % 3 !== 2 || v <= .13), 'clear the road');
    assert.ok([...W.P, ...W.C, ...W.N].every(Number.isFinite));
    assert.ok(W.triangles <= (lv ? 340 : 120));
    total += W.triangles;
    for (let j = 0; j < W.P.length; j += 12) {
      const range = k => [0, 3, 6, 9].map(t => W.P[j + t + k]);
      const l = Math.min(...range(0)), r = Math.max(...range(0)), lo = Math.min(...range(1)), hi = Math.max(...range(1));
      assert.ok(l >= 0 && r <= w && hi <= height);
      if (W.F[j] === S.print) prints++;
      if (r > a + .001 && l < b - .001) assert.ok(hi <= .11 || lo >= 1.8, 'both doors are clear at eye level');
      for (const [f, t, hw, , low, high] of signs) {
        const along = (f[0] - x + f[8] * t) * rx + (f[1] - z + f[9] * t) * rz;
        if (start + r > along - hw && start + l < along + hw && hi + y > low && lo + y < high)
          assert.ok(Math.max(...range(2)) <= .06, 'backing must be behind the sign');
      }
    }
  }
  if (lv === 2) assert.ok(prints >= 3, 'posters and freestanding menu');
  budget.push(total);
}
console.log('sharosu 69', n, 'bays', signs.length, 'signs', budget, 'triangles');
