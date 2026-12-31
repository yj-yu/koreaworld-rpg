// Check the photographed corners against the actual regional tile and tenant pins.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';
import { pointInPoly } from '../src/streamer.js';
import { loadWorkerData, shopRows } from '../src/worker-init-data.js';
import { planChunkSigns, setSignBrands, shopFrontInfo } from '../src/signs.js';
import { pyeongchonFronts } from '../scripts/pyeongchon/upper-fronts.mjs';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const file = p => new URL('../public/' + p, import.meta.url);
const json = p => JSON.parse(fs.readFileSync(file(p)));
globalThis.fetch = async p => fs.existsSync(file(p))
  ? new Response(fs.readFileSync(file(p)))
  : new Response(null, { status: 404 });
const manifest = json('chunks/manifest.json');
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const { tables, bldgColors, signFaces, commSigns } = await loadWorkerData(p => p);
const { brands, look } = json('data/sign-brands.json');
setSignBrands(brands, look);
let result;
const worker = new URL('../src/chunk-worker.js', import.meta.url);
globalThis.self = { location: { href: worker.href }, postMessage(m) { result = m; } };
await import(worker.href);
// Flat terrain isolates the mount heights relative to the local ground.
await self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 },
  tables, bldgColors, roofPalette: ROOF_PALETTE } });
const mounted = new Set();
let boards = 0, high = 0;
for (const [cx, cz] of [[-4, 40], [-3, 40], [-4, 41]]) {
  const key = [cx, cz].join(','), { raw, signs } = await kr.buildChunk(cx, cz);
  await self.onmessage({ data: { type: 'build', key, lod: 'near', buffer: raw } });
  assert.equal(result.type, 'built');
  const { shop, coll, shopTrim } = result;
  for (const [, id, edge] of Object.values(shopTrim || {})) {
    if (!pyeongchonFronts[id]) continue;
    assert.deepEqual(tables[20][id], pyeongchonFronts[id]);
    assert.equal(edge, pyeongchonFronts[id].shopEdge);
    mounted.add(id);
  }
  const faces = signFaces.get(key);
  const plans = planChunkSigns(shopRows(commSigns.get(key), signs), {
    shop, blds: coll, pip: pointInPoly, heightAt: () => 0, maxSigns: 1200, signFaces: faces,
  });
  for (const [x, z, name, type, nx, nz, , , floors, , , level] of faces || []) {
    if (!level) continue;
    const it = plans.find(it => it[10] && it[8] === name && it[6] === type && pointInPoly(x, z, it[0][11].pts));
    assert.ok(it, name);
    const [f, d] = it;
    assert.ok(nx * f[6] + nz * f[7] > .95, name);
    const info = shopFrontInfo(it, f[0] + d * f[8], f[1] + d * f[9]);
    assert.ok(Number.isFinite(info.pinX) && Number.isFinite(info.pinZ), name);
    if (level > 3) {
      assert.equal(type, 3);
      const step = (f[5] - .9 - f[2]) / floors;
      assert.ok(Math.abs((it[4] + it[5]) / 2 - f[2] - level * step) < .01, name);
      assert.ok(Math.abs(info.floorY - f[2] - (level - 1) * step) < .01, name);
      high++;
    }
    boards++;
  }
}
assert.equal(mounted.size, Object.keys(pyeongchonFronts).length);
assert.equal(boards, 352);
assert.ok(high > 100);
console.log('Pyeongchon shop fronts OK', { boards, high });
