// Check the dated shop supplement on the same walls the sign renderer uses.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { storeIndex } from '../scripts/lib/convenience-clearance.mjs';
import { nearBuilder } from '../scripts/lib/near-builder.mjs';
import { additions, topUp, similarName, entrancePins, clearLanding } from '../scripts/add-street-shops.mjs';
import { decodeTerrainTile, decodeTerrainOverview } from '../src/chunk-format.js';
import { pointInPoly, sampleTri } from '../src/streamer.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { shopEntry, entryPins } from '../public/lib/shop-entries.js';
import { planChunkSigns, setSignBrands, shopFrontInfo } from '../src/signs.js';

// Two map pins 8 m apart on the same block at Seoul Nat'l Univ. Station.
assert.ok(similarName('WT-메소드', '더블유티메소드'));
assert.ok(similarName('더블유티메소드 서울대입구점', 'Ｗ.Ｔ 메소드'));
assert.ok(!similarName('쿠앤키헤어', '에이바헤어'));
assert.ok(!similarName('WT-메소드', ' '));

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const json = path => JSON.parse(read(path));
const buf = path => new Uint8Array(read(path)).buffer;
const manifest = json('chunks/manifest.json');
assert.deepEqual(entrancePins(manifest), entryPins, 'regenerate entrances with add-street-shops.mjs --write');
// A clear centre line alone is insufficient at a door next to a corner.
const corner = [{ pts: [.3, .25, .5, .25, .5, .45, .3, .45] }];
assert.equal(clearLanding(corner, 0, 0, 2, 0, 0, 1), false);
assert.equal(clearLanding(corner, 0, 0, 2, 0, 0, -1), true);
const expected = new Set(Object.values(entryPins).map(String));
const fetch = globalThis.fetch;
let data;
try {
  globalThis.fetch = async p => p === 'data/building-colors.json' || p === 'data/worker-tables.json'
    ? Response.json(json(p)) : new Response(null, { status: 404 });
  data = await loadWorkerData(p => p);
} finally { globalThis.fetch = fetch; }
const doors = Object.keys(data.tables[23]).map(k => k.split(',').map(m => Math.round(m * 100)).join(','));
assert.deepEqual(doors.sort(), Object.keys(entryPins).sort(), 'regenerate worker tables after editing doors');
const build = await nearBuilder(manifest.grid, decodeTerrainOverview(buf(manifest.terrain.overview)), data);

const { brands, look } = json('data/sign-brands.json');
setSignBrands(brands, look);
const store = json('chunks/bake-meta.json').names.indexOf('seoul-convenience-front');
assert.ok(store >= 0);
// A sign can be mounted across the edge of its 500 m source chunk.
// Include the 1 km tiles touching the chunk, including diagonal neighbours.
const unread = new Set(json('chunks/bake-tiles.json')), stores = [];
for (const key of Object.keys(additions)) {
  const { tx, tz } = manifest.chunks[key];
  for (let a = tx - 1; a <= tx + 1; a++) for (let b = tz - 1; b <= tz + 1; b++) {
    const tile = (a >> 1) + '_' + (b >> 1);
    if (!unread.delete(tile)) continue;
    for (const row of json('chunks/bake_' + tile + '.json')) if (row[0] === store) stores.push(row);
  }
}
const covered = storeIndex(stores, store);
// Reject a wall in a crevice, even if it is the closest legal mount.
// Check a standing position and three rays in the footprint layer.
// Street furniture and the actual entrance still need a separate check.
function hasView([f, t, halfWidth], buildings) {
  const x = f[0] + t * f[8], z = f[1] + t * f[9];
  const near = buildings.filter(b => x > b.x0 - 10 && x < b.x1 + 10 && z > b.z0 - 10 && z < b.z1 + 10);
  const free = (a, b) => !near.some(c => a >= c.x0 && a <= c.x1 && b >= c.z0 && b <= c.z1 && pointInPoly(a, b, c.pts));
  for (let d = 2; d <= 6; d += .5) {
    for (let i = -12; i <= 12; i++) {
      const a = x + d * f[6] + i * .4 * f[8], b = z + d * f[7] + i * .4 * f[9];
      if (!free(a, b) || !free(a - .3, b) || !free(a + .3, b) || !free(a, b - .3) || !free(a, b + .3)) continue;
      if ([-.75, 0, .75].every(edge => {
        const u = x + f[8] * halfWidth * edge, v = z + f[9] * halfWidth * edge;
        for (let k = 1; k < 22; k++) if (!free(u + (a - u) * k / 22, v + (b - v) * k / 22)) return false;
        return true;
      })) return true;
    }
  }
  return false;
}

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
    const layout = (rows, geometry = shop) => planChunkSigns(rows, {
      maxSigns, blds: coll, shop: geometry, pip: pointInPoly, heightAt, rooms() {},
      signFaces: data.signFaces.get(key), signMountCm: manifest.signMountCm?.[key],
    });
    const old = layout(before), next = layout(shops);
    const named = next.filter(s => added.some(a => s[8] === a[3][4]));
    assert.equal(covered(named, undefined, shop?.uv).size, 0, key + ' a convenience front covers a new shop');
    const retained = next.filter(s => !added.some(a => s[8] === a[3][4]));
    assert.deepEqual(retained.map(snapshot), old.map(snapshot), key + ' existing signs moved');
    const primary = next.filter(s => s[6] < 5);
    assert.ok(primary.length <= maxSigns, key + ' ordinary sign budget');
    for (const item of primary) {
      const [f, t, w, , , , floor] = item;
      if (!f[12] || f[10] >= 2.6) continue;
      const [x, z] = shopEntry(f[10], f[0], f[1], f[0] + f[8] * f[10], f[1] + f[9] * f[10]);
      const a = f[0] + f[8] * t, d = f[1] + f[9] * t;
      assert.ok(pointInPoly(x, z, f[11].pts) && floor === 1 && Math.abs(t - f[10] / 2) < .01 && w + .19 < t);
      const row = shopFrontInfo(item, a, d);
      assert.deepEqual([row.pinX, row.pinZ], [x, z]);
      assert.equal(row.length, 8, 'reserve the lighting fields');
      // Reconstruct the ordinary placement without this bay. A visible
      // sign or an accessible old landing disqualifies the estimate.
      const norm = shop.norm.slice();
      norm.fill(0, f[18] * 3, f[18] * 3 + 12);
      const ordinary = layout(shops, { ...shop, norm });
      const same = s => s.tenant?.[0] === x && s.tenant[1] === z && s[6] < 5;
      const original = ordinary.find(same);
      assert.ok(original && original[0][11] === f[11] && !hasView(original, coll), item[8] + ' already visible');
      const [wall, at] = original;
      const px = wall[0] + at * wall[8] + .9 * wall[6], pz = wall[1] + at * wall[9] + .9 * wall[7];
      assert.ok(coll.some(b => b.k !== undefined && pointInPoly(px, pz, b.pts)), item[8] + ' already accessible');
      const others = list => list.filter(s => !same(s)).map(snapshot);
      assert.deepEqual(others(next), others(ordinary), item[8] + ' displaced a neighbour');
      if (maxSigns === 1200) assert.ok(expected.delete(String([x, z])), item[8] + ' repeated entry');
      for (const off of [.5, .9, 1.3]) for (const side of [-.5, 0, .5]) {
        const u = a + off * f[6] + side * f[8], v = d + off * f[7] + side * f[9];
        assert.ok(!coll.some(q => q.k !== undefined && u >= q.x0 && u <= q.x1 &&
          v >= q.z0 && v <= q.z1 && pointInPoly(u, v, q.pts)), key + ' blocked landing');
      }
    }
    if (maxSigns === 400) continue;
    for (const [node, , level, [x, z, , , name]] of added) {
      const found = next.filter(s => s[6] < 5 && s[8] === name);
      assert.equal(found.length, 1, 'OSM node ' + node);
      assert.ok(hasView(found[0], coll), name + ' faces an obstructed gap');
      const [f, t, , , , , floor] = found[0];
      assert.ok(f[12] && pointInPoly(x, z, f[11].pts), name + ' not on its own shop building');
      assert.ok(Math.hypot(f[0] + t * f[8] - x, f[1] + t * f[9] - z) < 16);
      if (level) assert.equal(floor, level);
      else assert.ok(floor <= 2);
    }
  }
  console.log('Shop boards', key, before.length, '+', added.length, 'existing placements preserved');
}
assert.equal(expected.size, 0, 'unused entrance registration');
