// Run in its own process. Compare actual near-LOD walls against the same
// neighbourhood files and directional lookup used on the street.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadWorkerData } from '../src/worker-init-data.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { shopFronts } from '../public/props-ext/shop-frames.js';
import { wallIndex } from '../public/props-ext/storefronts.js';
import { AREAS, streetAt } from '../scripts/streets/areas.mjs';
import { row, wallsOf } from '../scripts/streets/build.mjs';

const districts = 'centum bexco marinecity dongbaek haeri gunam jungdong haebeach jwadong jangsan mipo dalmaji cheongsapo songjeong'.split(' ').map(k => 'busan'+k);
const read = path => JSON.parse(fs.readFileSync(path));
const files = new Map(), chunks = new Set();
for (const k of districts) {
  const data = read('public/data/storefronts/'+k+'.json');
  files.set(k, wallIndex([data]));
  assert.deepEqual(read('public/data/street-walls/'+k+'.json').walls, wallsOf(k).map(e => row(e,k)));
  const [x0,x1,z0,z1] = AREAS[k].box;
  for (let x = Math.floor(x0/500); x <= Math.floor(x1/500); x++)
    for (let z = Math.floor(z0/500); z <= Math.floor(z1/500); z++) chunks.add(x+','+z);
}
const manifest = read('public/chunks/manifest.json');
globalThis.fetch = async url => {
  const path = String(url).split('?')[0].replace(/^.*?public\//,'').replace(/^\//,'');
  if (path.includes('..') || !fs.existsSync('public/'+path)) return new Response(null,{status:404});
  return new Response(fs.readFileSync('public/'+path));
};
let result, signal;
const ready = new Promise(resolve => { signal = resolve; });
globalThis.self = {
  location: { href:'https://example.test/src/chunk-worker.js' },
  postMessage(v) { result = v; if (v.type === 'ready') signal(); },
};
globalThis.postMessage = self.postMessage;
const init = await loadWorkerData(p => p);
await import('../src/chunk-worker.js');
await self.onmessage({data:{
  type:'init', grid:{x0:-25000,z0:-25000,nx:2,nz:2,cell:50000}, tables:WORKER_TABLES,
  roofPalette:ROOF_PALETTE, ...init, sm:new URL('../public/structs/road-structs.js',import.meta.url).href,
}});
await ready;
const kr = createKoreaStreamer({ scene:null, manifest, assetUrl:p=>p, seoulOv:null, seoulTilesByNum:new Map() });
await kr.readyP;
let walls = 0, bays = 0;
const seen = new Set();
for (const key of chunks) {
  const {raw} = await kr.buildChunk(...key.split(',').map(Number));
  if (!raw) continue;
  result = null;
  await self.onmessage({data:{type:'build',lod:'near',buffer:raw.slice(0),shops:kr.shopFronts.get(raw),caps:kr.roofCaps.get(raw)}});
  assert.equal(result?.type, 'built', key);
  const g = result.shop;
  if (!g) continue;
  for (const [x,z,rx,rz,nx,nz,,,w,,,n] of shopFronts(g.pos,g.norm,g.uv,0,0,Infinity)) {
    const u = x+rx*w*n/2, v = z+rz*w*n/2, k = streetAt(u,v);
    if (!files.has(k)) continue;
    const wall = files.get(k)(u,v,nx,nz);
    assert.equal(wall?.bays.length,n,k+' '+[u,v]);
    assert.ok(wall.bays.every(Boolean),k+' '+wall.at);
    seen.add(k);
    walls++;
    bays += n;
  }
}
assert.equal(seen.size, districts.length);
console.log('Haeundae', seen.size, 'areas', walls, 'walls', bays, 'bays');
