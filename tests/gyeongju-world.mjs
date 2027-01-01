// Decode the shipped mesh, with its quantization transforms, to catch an
// accidentally re-centred, rotated or open loop even if the generator changed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';

const id = 'gyeongju-world';
const manifest = JSON.parse(readFileSync('contributions/assets/'+id+'.json'));
assert.deepEqual(manifest.files,['models/heroes/'+id+'.glb']);
const bytes = readFileSync('public/'+manifest.files[0]);
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
const root = (await io.readBinary(bytes)).getRoot();
assert.equal(root.listTextures().length,0);
assert.equal(root.listMaterials().filter(m => m.getEmissiveFactor()[0]>0).length,1);

let tris=0, draws=0;
const vertices=[];
for (const node of root.listNodes()) for (const prim of node.getMesh().listPrimitives()) {
  const pos = prim.getAttribute('POSITION'), mat = node.getWorldMatrix();
  draws++;
  tris += prim.getIndices().getCount()/3;
  for (let i=0;i<pos.getCount();i++) {
    const v = pos.getElement(i,[]);
    const axis = j => mat[j]*v[0]+mat[j+4]*v[1]+mat[j+8]*v[2]+mat[j+12];
    const x=axis(0), y=axis(1), z=axis(2);
    assert.ok(Math.hypot(x,z)<115 && y>=-5.6 && y<66,'outside park envelope');
    vertices.push([x,y,z]);
  }
}
// Station platform, lift crest, vertical plunge, both inverted crests and
// return beneath the lift, all relative to the park's registered map origin.
const near = (a,b,c,r) => vertices.some(([x,y,z])=>Math.hypot(a-x,b-y,c-z)<r);
assert.ok(near(-21,6,-50,2));
assert.ok(near(-28,63,73,2));
for (let y=31;y<43;y+=2) assert.ok(near(-37.5,y,44.5,2.1),'missing vertical drop');
assert.ok(near(80,42,-40,2));
assert.ok(near(-79,33,-37,2));
assert.ok(near(-12,6,-20,2));
assert.ok(near(-21,14,-47,5));
assert.ok(tris<=16000 && draws<=4 && bytes.length<625*1024);
console.log(id,tris,'triangles,',draws,'draws,',bytes.length,'bytes, gzip',gzipSync(bytes).length);

// The east support is just over the chunk boundary. Compare both real
// regional chunks with the mesh instead of only checking its map pin.
const json = p => JSON.parse(readFileSync('public/'+p));
const registered = json('data/landmarks-meta.json').meta.filter(m=>m.id===id);
assert.equal(registered.length,1);
const [m] = registered;
assert.equal(m.name,'경주월드 드라켄');
assert.equal(m.glb,manifest.files[0]);
assert.ok(m.inline && m.approxFacade && m.approxDims && m.r>=115);
const tiles = json('chunks/manifest.json'), o = tiles.origin;
const cx = (m.lon-o.lon)*o.kx, cz = (o.lat-m.lat)*o.kz;
assert.ok(Math.hypot(cx-203418,cz-191828)<0.01);
globalThis.fetch = async url => {
  const name = String(url).replace(/^\.?\//,'');
  if (name.includes(':')) return new Response(null,{status:404});
  try { return new Response(readFileSync('public/'+name)); }
  catch { return new Response(null,{status:404}); }
};
const { createKoreaStreamer } = await import('../src/korea-stream.js');
const { decodeChunk } = await import('../src/chunk-format.js');
const kr = createKoreaStreamer({scene:null, manifest:tiles, assetUrl:p=>p, seoulOv:null, seoulTilesByNum:new Map()});
await kr.readyP;
let minimum=Infinity;
for (const tx of [406,407]) {
  const {buildings,roads} = decodeChunk((await kr.buildChunk(tx,383)).raw);
  for (const shape of [...buildings,...roads]) {
    const pts=Array.from(shape.pts);
    const u=pts.filter((p,i)=>i%2===0).map(v=>v-cx), v=pts.filter((p,i)=>i%2===1).map(v=>v-cz);
    const x0=Math.min(...u), x1=Math.max(...u), z0=Math.min(...v), z1=Math.max(...v);
    if (x0>115 || x1< -115 || z0>115 || z1< -115) continue;
    for (const [x,,z] of vertices) {
      const dist=Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1));
      minimum=Math.min(minimum,dist-(shape.w||0)/2);
    }
  }
}
assert.ok(Number.isFinite(minimum) && minimum>1,'regional building or road overlap '+minimum);
console.log('Regional footprint clearance', minimum.toFixed(2),'m');
