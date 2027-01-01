// Check the photographed corners against the actual regional tile and tenant pins.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';
import { pointInPoly } from '../src/streamer.js';
import { loadWorkerData, shopRows } from '../src/worker-init-data.js';
import { planChunkSigns, setSignBrands, shopFrontInfo } from '../src/signs.js';
import { moranFronts } from '../scripts/moran/upper-fronts.mjs';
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
const key = '26,29', { raw, signs } = await kr.buildChunk(26, 29);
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
await self.onmessage({ data: { type: 'build', key, lod: 'near', buffer: raw } });
assert.equal(result.type, 'built');
const { shop, coll, shopTrim } = result;
for (const [id, edges] of Object.entries(moranFronts)) {
  assert.deepEqual(tables[20][id], edges);
  for (const edge of Object.keys(edges))
    assert.ok(Object.values(shopTrim).some(([, profile, side]) => profile === +id && side === +edge), id + '/' + edge);
}
const plan = faces => planChunkSigns(shopRows(commSigns.get(key), signs), {
  shop, blds: coll, pip: pointInPoly, heightAt: () => 0, maxSigns: 1200, signFaces: faces,
});
const plans = plan(signFaces.get(key));
// Reserving the three sign locations must not displace another tenant.
const tenants = rows => rows.filter(it => it[6] < 5 && it.tenant)
  .map(it => JSON.stringify([it[8], it.tenant[0], it.tenant[1]])).sort();
assert.deepEqual(tenants(plans), tenants(plan(null)));
for (const [name, floor, x, z] of [
  ['봉봉스테이션', 1, 13406.9, 14903.8],
  ['백송이', 1, 13418.4, 14910.4],
  ['호르몬치치', 2, 13420.5, 14928.3],
]) {
  const matches = plans.filter(it => it[8] === name && it[6] < 5);
  assert.equal(matches.length, 1, name);
  const [it] = matches, [f, d] = it;
  assert.equal(it[6], floor, name);
  assert.ok(Math.hypot(f[0] + d * f[8] - x, f[1] + d * f[9] - z) < .2, name);
  const info = shopFrontInfo(it, x, z);
  assert.ok(Number.isFinite(info.pinX) && Number.isFinite(info.pinZ), name);
}
console.log('Moran shop trim and tenant signs OK');
