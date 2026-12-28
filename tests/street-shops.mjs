// Check the dated shop supplement on the same walls the sign renderer uses.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nearBuilder } from '../scripts/lib/near-builder.mjs';
import { additions, topUp, similarName } from '../scripts/add-street-shops.mjs';
import { decodeTerrainTile, decodeTerrainOverview } from '../src/chunk-format.js';
import { pointInPoly, sampleTri } from '../src/streamer.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { planChunkSigns, setSignBrands } from '../src/signs.js';

// Two map pins 8 m apart on the same block at Seoul Nat'l Univ. Station.
assert.ok(similarName('WT-메소드', '더블유티메소드'));
assert.ok(similarName('더블유티메소드 서울대입구점', 'Ｗ.Ｔ 메소드'));
assert.ok(!similarName('쿠앤키헤어', '에이바헤어'));
assert.ok(!similarName('WT-메소드', ' '));

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const json = path => JSON.parse(read(path));
const buf = path => new Uint8Array(read(path)).buffer;
const manifest = json('chunks/manifest.json');
const fetch = globalThis.fetch;
let data;
try {
  globalThis.fetch = async p => p === 'data/building-colors.json' || p === 'data/worker-tables.json'
    ? Response.json(json(p)) : new Response(null, { status: 404 });
  data = await loadWorkerData(p => p);
} finally { globalThis.fetch = fetch; }
const build = await nearBuilder(manifest.grid, decodeTerrainOverview(buf(manifest.terrain.overview)), data);

const { brands, look } = json('data/sign-brands.json');
setSignBrands(brands, look);
const snapshot = ([f, t, w, h, bottom, top, floor, cat, name]) =>
  [name, cat, floor, f[0] + f[8] * t, f[1] + f[9] * t, f[6], f[7], w, h, bottom, top];
for (const [key, added] of Object.entries(additions)) {
  const c = manifest.chunks[key], shops = json('chunks/' + c.sFile);
  const before = shops.slice(0, -added.length);
  const dem = buf('chunks/height_' + (c.tx >> 1) + '_' + (c.tz >> 1) + '.bin'), tile = decodeTerrainTile(dem);
  const heightAt = (x, z) => sampleTri(tile.heights, tile.n, tile.n, tile.x0, tile.z0, tile.cell, x, z, tile.cover);
  assert.equal(c.s, shops.length);
  assert.deepEqual(shops.slice(-added.length), added.map(a => a[3]));
  assert.deepEqual(topUp(key, shops, manifest), shops);
  const restored = topUp(key, before, manifest);
  assert.deepEqual(restored, shops);
  for (const [, , , row] of added) assert.deepEqual(shops.find(s => s[4] === row[4]), row);
  const nbBufs = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const n = manifest.chunks[[c.tx + i, c.tz + j]];
    if ((i || j) && n) nbBufs.push(buf('chunks/' + n.file));
  }
  const { shop, coll } = await build(key, buf('chunks/' + c.file), dem, { nbBufs });
  for (const maxSigns of [400, 1200]) {
    const layout = rows => planChunkSigns(rows, {
      maxSigns, blds: coll, shop, pip: pointInPoly, heightAt,
      signFaces: data.signFaces.get(key), signMountCm: manifest.signMountCm?.[key],
    });
    const old = layout(before), next = layout(shops);
    const retained = next.filter(s => !added.some(a => s[8] === a[3][4]));
    assert.deepEqual(retained.map(snapshot), old.map(snapshot), key + ' existing signs moved');
    if (maxSigns === 400) continue;
    for (const [node, , level, [x, z, , , name]] of added) {
      const found = next.filter(s => s[6] < 5 && s[8] === name);
      assert.equal(found.length, 1, 'OSM node ' + node);
      const [f, t, , , , , floor] = found[0];
      assert.ok(f[12] && pointInPoly(x, z, f[11].pts), name + ' not on its own shop building');
      assert.ok(Math.hypot(f[0] + t * f[8] - x, f[1] + t * f[9] - z) < 16);
      if (level) assert.equal(floor, level);
      else assert.ok(floor <= 2);
    }
  }
  console.log('Shop boards', key, before.length, '+', added.length, 'existing placements preserved');
}
