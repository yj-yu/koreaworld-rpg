// Guard against an unregistered GLB, an orphaned castle and a second set of
// park buildings. Inspect the shipped, Blender model in metres.
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { decodeChunk } from '../src/chunk-decode.js';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { pointInPoly, sampleTri } from '../src/streamer.js';

const json=p=>JSON.parse(read(p+'.json'));
const id='magic-island',cid='magic-castle';
const registry=json('public/data/landmarks-meta'),world=json('public/data/world-static');
const source=json('scripts/blender/data/a79-magic-island-osm');
const {origin:o}=json('public/chunks/manifest');
const [m,...others]=registry.meta.filter(k=>k.id===id);
const castle=world.heroLandmarks.find(k=>k.id===cid);
assert.ok(m?.inline && m.approxDims && m.far && !others.length);
assert.ok(registry.meta.some(k=>k.id===cid && k.glb==='models/heroes/magic-castle.glb'));
assert.deepEqual(json('contributions/assets/magic-island').files,[m.glb]);
assert.deepEqual([m.lon,m.lat],[source.origin.lon,source.origin.lat]);
const xy=[(castle.lon-m.lon)*o.kx,(m.lat-castle.lat)*o.kz];
const inside=(p,ring)=>pointInPoly(...p,ring.flat());
assert.ok(inside(xy,source.buildings.find(b=>b.osm==='w714737958').pts));
assert.ok(!inside(xy,source.southVillage));
const end=source.bridgeLine.at(-1);
assert.ok(Math.hypot(xy[0]-end[0],xy[1]-end[1])<24,'castle at the island end of the bridge');
const cx=(m.lon-o.lon)*o.kx,cz=(o.lat-m.lat)*o.kz;
const d=decodeTerrainTile(read('public/chunks/height_10_6.bin'),1);
const ground=([x,z])=>sampleTri(d.heights,d.n,d.n,d.x0,d.z0,d.cell,cx+x,cz+z,d.cover);
for(const [key,p] of [[id,[0,0]],[cid,xy]]) assert.ok(Math.abs(world.landmarkDemY[key]-ground(p))<.01);
const chunk=decodeChunk(read('public/chunks/c_21_12.bin'));
const [doorX,doorZ]=source.bridgeLine[0];
assert.ok(chunk.buildings.some(b=>b.h>35 && pointInPoly(cx+doorX,cz+doorZ,b.pts)), "bridge meets the indoor park");
assert.ok(!chunk.buildings.some(b=>pointInPoly(cx+xy[0],cz+xy[1],b.pts)), 'generic shell inside castle');
assert.ok(m.coll.some(b=>b.pts && inside([35,75],b.pts)), 'missing southern village');
for(const [u,v] of source.bridgeLine) assert.ok(!m.coll.some(b=>b.pts?inside([u,v],b.pts):
  b[0]<=u&&b[1]>=u&&b[2]<=v&&b[3]>=v), 'bridge must not obstruct the road below');

await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const bytes=read('public/'+m.glb),root=(await io.readBinary(bytes)).getRoot();
const verts=[];
let triangles=0,draws=0;
for(const node of root.listNodes()) for(const prim of node.getMesh().listPrimitives()){
  const pos=prim.getAttribute('POSITION'), mat=node.getWorldMatrix();
  triangles+=prim.getIndices().getCount()/3;
  draws++;
  for(let i=0;i<pos.getCount();i++){
    const p=pos.getElement(i,[]);
    const axis=k=>mat[k]*p[0]+mat[k+4]*p[1]+mat[k+8]*p[2]+mat[k+12];
    verts.push([axis(0),axis(1),axis(2)]);
  }
}
const near=([u,v],y,r)=>verts.some(([x,h,z])=>Math.hypot(x-u,z-v)<r&&Math.abs(h-y)<.015);
// The west dome sits on the streamed roof. The old skirt crossed two
// floors of windows below it.
const dome=source.rides.find(b=>b.osm==='n4681289893').pos;
assert.ok(near(dome,13.62,9),'missing dome seat');
assert.ok(!near(dome,7,11),'dome skirt still covers windows');
for(const [name,h,r] of [['n2676374361',78,.3],['n4681289893',26.4,1],['n11266772128',31.5,2],
  ['n11266772108',17.6,1.2],['n13686835405',11.2,2.2],['n6002107497',26.5,4]]){
  const {pos}=source.rides.find(b=>b.osm===name);
  assert.ok(near(pos,h,r),'missing ride at '+name);
}
for(const p of source.monorail) assert.ok(near(p,17.47,.6),'broken monorail at '+p);
for(const p of source.southVillage) assert.ok(near(p,11.2,.04),'missing village wall at '+p);
assert.ok(root.listTextures().length===0 && draws<=5 && triangles<11500 && bytes.length<740*1024 && gzipSync(bytes).length<128*1024);
console.log(id,triangles,'triangles',draws,'draws',bytes.length,'bytes, gzip',gzipSync(bytes).length);
