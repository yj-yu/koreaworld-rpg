// The two Uiam Juso continuations end over the reservoir in separate
// regional chunks. Compare the paint tile and a failed tile request.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';

const root = new URL('../public/', import.meta.url);
const read = path => readFileSync(new URL(path, root));
globalThis.fetch = async url => {
  const u = new URL(url, root);
  if (u.href.startsWith(root.href)) {
    try { return new Response(read(u)); } catch {}
  }
  return new Response(null, {status:404});
};
let res;
globalThis.self = {location:{href:new URL('../src/chunk-worker.js', import.meta.url).href}, postMessage:m=>{res=m;}};
globalThis.postMessage = (...a) => self.postMessage(...a);
const {paintChunk} = await import('../public/traffic-ext/hd-roads.js');
await import('../src/chunk-worker.js');
const manifest = JSON.parse(read('chunks/manifest.json'));
const kr = createKoreaStreamer({scene:null, manifest, assetUrl:p=>p, seoulOv:null, seoulTilesByNum:new Map()});
await kr.readyP;
const structs = read('data/road-structures.bin');
await self.onmessage({data:{type:'init', grid:manifest.grid, hanBridges:[], tables:WORKER_TABLES,
  roofPalette:ROOF_PALETTE, structs:structs.buffer.slice(structs.byteOffset,structs.byteOffset+structs.byteLength),
  sm:new URL('structs/road-structs.js', root).href}});
assert.equal(res.type, 'ready');
const jobs = [
  [64649.6,-35642.2, [[128,-72],[129,-72]]],
  [66130.8,-36527.3, [[132,-74],[132,-73]]],
];
const terrain = new Map();
async function tile(x,z) {
  const k = x+','+z;
  if (!terrain.has(k)) terrain.set(k, await kr.buildTerrain(x,z));
  return terrain.get(k);
}
for (const [x,z,chunks] of jobs) {
  const ys = [];
  for (const [tx,tz] of chunks) {
    const {raw} = await kr.buildChunk(tx,tz), paint = await paintChunk({tx,tz,kr:true});
    assert.ok(paint?.size);
    const a = tx>>1, b = tz>>1;
    const demBuf = await tile(a,b), extraDemBufs = [await tile(a+(tx%2?1:-1),b),await tile(a,b+(tz%2?1:-1))];
    const nbBufs = [];
    for (let i=-1; i<=1; i++) for (let j=-1; j<=1; j++) {
      if (i||j) nbBufs.push((await kr.buildChunk(tx+i,tz+j)).raw);
    }
    let reference;
    for (const hd of [{paint}, null, {paint: new Map()}]) {
      await self.onmessage({data:{type:'build', id:1, key:tx+','+tz, buffer:raw, demBuf, extraDemBufs, nbBufs, hd, lod:'near'}});
      assert.equal(res.type, 'built', res.message);
      const end = p => Math.hypot(p[0]-x,p[1]-z) < .06;
      const r = res.roadSegs.find(r=>r.bridge && (end(r.pts[0]) || end(r.pts.at(-1))));
      assert.ok(r?.ys?.length);
      const y = end(r.pts[0]) ? r.ys[0] : r.ys.at(-1);
      assert.ok(y > 72.9, 'bridge end below the lake');
      ys.push(y);
      if (!reference) reference = r;
      else {
        assert.deepEqual(r.pts, reference.pts, 'changed bridge alignment');
        assert.equal(r.ys.length, reference.ys.length);
        for (let i=0; i<r.ys.length; i++) {
          assert.ok(Math.abs(r.ys[i]-reference.ys[i]) < .001, 'missing profile at '+[tx,tz,i]);
        }
      }
    }
  }
  assert.ok(Math.max(...ys) - Math.min(...ys) < .05, 'deck height changes across a join or with missing paint');
}
console.log('[PASS] Both Uiam bridge joins agree with and without road paint.');
process.exit(0);
