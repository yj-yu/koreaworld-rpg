// A near building keeps the same shops and collision hull, including roof access.
// A far tile should never pay for near window frames. Exercise the real worker.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sampleTri } from '../src/streamer.js';
import { decodeTerrainTile, decodeTerrainOverview } from '../src/chunk-format.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { nearBuilder } from '../scripts/lib/near-builder.mjs';
import { crossingFronts } from '../scripts/snu-station/upper-fronts.mjs';
import { AREAS, buildingsOf, centre } from '../scripts/snu-station/build.mjs';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url));
const json = p => JSON.parse(read(p));
const buf = p => new Uint8Array(read('public/' + p)).buffer;
const manifest = json('public/chunks/manifest.json');
const rows = AREAS.flatMap(a => json('data/snu-station/' + a + '.json').buildings).filter(b => b.frontage);
const ids = new Set(rows.map(e => e.frontage));
assert.equal(rows.length, ids.size, 'each building has its own profile');
assert.deepEqual(ids, new Set(Object.keys(crossingFronts).map(Number)));
assert.equal(json('public/data/building-colors.json').buildings.filter(b => ids.has(b.frontage)).length, ids.size);
const fetch = globalThis.fetch;
let data;
try {
  globalThis.fetch = async p => p === 'data/building-colors.json' || p === 'data/worker-tables.json'
    ? Response.json(json('public/' + p)) : new Response(null, { status: 404 });
  data = await loadWorkerData(p => p);
} finally { globalThis.fetch = fetch; }

const build = await nearBuilder(manifest.grid, decodeTerrainOverview(buf(manifest.terrain.overview)), data);
const byChunk = Object.groupBy(rows, r => r.id.split('/')[0]);
let triangles = 0, size = 0;
for (const [chunk, entries] of Object.entries(byChunk)) {
  const [x, z] = chunk.split('_').map(Number), key = [x, z].join(',');
  const tile = buf('chunks/' + manifest.chunks[key].file), dem = buf('chunks/height_' + Math.floor(x / 2) + '_' + Math.floor(z / 2) + '.bin');
  const ground = decodeTerrainTile(dem, 1);
  const run = lod => build(key, tile, dem, { lod });
  const loaded = await run('near'), far = await run('far');
  let expected = 0;
  const saved = [];
  for (const e of entries) {
    const b = buildingsOf(chunk)[Number(e.id.split('/')[1])], p = b.pts;
    const faces = data.tables[20][e.frontage];
    assert.deepEqual(faces, crossingFronts[e.frontage], e.id + ' stale table');
    const row = data.bldgColors.find(b => (b[13] >>> 20) === e.frontage);
    const [cx, cz] = centre(p);
    const gc = sampleTri(ground.heights, ground.n, ground.n, ground.x0, ground.z0, ground.cell, cx, cz, ground.cover);
    assert.ok(Math.hypot(cx - row[0], cz - row[1]) < .05, e.id);
    assert.ok(e.estimated.includes('frontage') && e.source && e.windows);
    assert.ok(row[12] % 1 > 0, e.id + ' missing window pattern');
    const wall = loaded.coll.find(c => c.k === b.k && Math.hypot(centre(c.pts)[0] - cx, centre(c.pts)[1] - cz) < .1);
    assert.ok(wall && !wall.est && wall.win > 0, e.id + ' keep normal windows and roof');
    for (const [index, parts] of Object.entries(faces)) {
      const j = Number(index) * 2, k = (j + 2) % p.length;
      const L = Math.hypot(p[j] - p[k], p[j + 1] - p[k + 1]);
      assert.ok(L > 0 && parts.length > 0);
      for (const [t, o, y, w, h, d, c] of parts) {
        assert.ok(w > 0 && w / 2 <= Math.min(t, 1 - t) * L + .003, e.id + ' past edge ' + index);
        assert.ok(y >= Math.max(4, (wall.tops?.[index] ?? 0) - gc) && h > 0 && y + h <= b.h + 2, e.id + ' storefront or skyline');
        assert.ok(d >= 0 && o + d / 2 <= .45 && o + d / 2 >= .01 && c.length === 3 && c.every(x => x >= 0 && x <= 1), e.id);
        expected += d ? 12 : 2;
      }
    }
    // Compare with the same window grid, without its external relief.
    saved.push([row, row[13], row[12]]);
    row[13] &= 0xfffff;
  }
  const plain = await run('near'), distant = await run('far');
  for (const k of ['coll', 'shop', 'wall', 'glass', 'road']) assert.deepEqual(loaded[k], plain[k], key + ' ' + k);
  assert.deepEqual(far.det, distant.det, key + ' distant geometry');
  // Also compare to the original unpatterned cladding. In particular, a
  // stone pier should not receive apartment roof plant or tenant rules.
  for (const [row] of saved) row[12] = Math.trunc(row[12]);
  const original = await run('near');
  for (const k of ['coll', 'shop', 'glass', 'road']) assert.deepEqual(loaded[k], original[k], key + ' original ' + k);
  for (const [row, id, pattern] of saved) { row[13] = id; row[12] = pattern; }
  const extra = (loaded.det.idx.length - plain.det.idx.length) / 3;
  assert.equal(extra, expected, key + ' output triangles');
  triangles += extra;
  for (const [k, a] of Object.entries(loaded.det)) if (ArrayBuffer.isView(a)) size += a.byteLength - plain.det[k].byteLength;
}
console.log('snu-station fronts:', rows.length, 'buildings,', triangles, 'triangles,', size, 'bytes in the near mesh');
