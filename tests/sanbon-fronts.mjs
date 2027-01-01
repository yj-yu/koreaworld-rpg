// Check the photographed corners against the actual regional tile and tenant pins.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';
import { pointInPoly } from '../src/streamer.js';
import { loadWorkerData, shopRows } from '../src/worker-init-data.js';
import { planChunkSigns, setSignBrands, shopFrontInfo } from '../src/signs.js';
import { sanbonFronts } from '../scripts/sanbon/upper-fronts.mjs';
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
const key = '-9,45', { raw, signs } = await kr.buildChunk(-9, 45);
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
for (const [id, edges] of Object.entries(sanbonFronts)) {
  assert.deepEqual(tables[20][id], edges);
  for (const edge of Object.keys(edges))
    assert.ok(Object.values(shopTrim).some(([, profile, side]) => profile === +id && side === +edge), id + '/' + edge);
}
const plan = faces => planChunkSigns(shopRows(commSigns.get(key), signs), {
  shop, blds: coll, pip: pointInPoly, heightAt: () => 0, maxSigns: 1200, signFaces: faces,
});
const plans = plan(signFaces.get(key));
// Reserving the nine sign locations must not displace another tenant.
const tenants = rows => rows.filter(it => it[6] < 5 && it.tenant)
  .map(it => JSON.stringify([it[8], it.tenant[0], it.tenant[1]])).sort();
assert.deepEqual(tenants(plans), tenants(plan(null)));
for (const [name, floor, x, z] of [
  ['루나코인노래연습장', 1, -4039.4, 22947.8],
  ['더건강한내과', 1, -4042.9, 22942.5],
  ['키라', 1, -4045.5, 22938.7],
  ['멀티커피', 1, -4047.7, 22935.5],
  ['경성양꼬치', 1, -4029.8, 22939.7],
  ['손가네장충한방족발', 1, -4027.1, 22943.8],
  ['깡우동', 1, -4023.6, 22949.1],
  ['나주설렁탕', 1, -4025.5, 22968.0],
  ['장장원감자탕해장국', 1, -4030.3, 22960.8],
]) {
  const matches = plans.filter(it => it[8] === name && it[6] < 5);
  assert.equal(matches.length, 1, name);
  const [it] = matches, [f, d] = it;
  assert.equal(it[6], floor, name);
  assert.ok(Math.hypot(f[0] + d * f[8] - x, f[1] + d * f[9] - z) < .2, name);
  const info = shopFrontInfo(it, x, z);
  assert.ok(Number.isFinite(info.pinX) && Number.isFinite(info.pinZ), name);
}
console.log('Sanbon shop trim and tenant signs OK');
