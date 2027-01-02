// Verify the path from authored local props to KWR vertex channels.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Document} from '@gltf-transform/core';
import {encodeMesh} from '../tools/pc/ue-mesh.mjs';
import {tileGeometry} from '../tools/pc/world/tile-geometry.mjs';
import {firstSite,sampleSites,siteFinish} from '../tools/pc/world/site-surfaces.mjs';
import {decodeSurfaceTile,sampleTri,ChunkCollider} from '../src/streamer.js';

const winter=Date.UTC(2026,0,1),summer=Date.UTC(2026,7,1);
const pos=new Float32Array([12,7,21,13,7,21,12,7,20]);
const col=new Float32Array([.16,.24,.08,.16,.24,.08,.16,.24,.08]);
const norm=new Float32Array([0,1,0,0,1,0,0,1,0]),uv=new Float32Array([-3,2,0,1,1,0]);
const source=(kind,light=0)=>({pos,norm,uv,col,idx:new Uint16Array([0,1,2]),
  finish:new Float32Array([kind,light,kind,light,kind,light])});
const grass=source(3),before=structuredClone(grass);
const green=siteFinish(grass,summer),dry=siteFinish(grass,winter);
assert.ok(dry.col[0]>green.col[0] && dry.col[2]>green.col[2]);
assert.deepEqual(before,grass);
assert.equal(firstSite,32);
for(const id of [0,1,2,3,4,5,6,7,8,9,10,11,12,14]) {
  const part=siteFinish(source(id,1.5),summer);
  if(id!==3) assert.equal(part.col,col);
  assert.deepEqual(part.siteTags,new Float32Array([32+id,1.5,32+id,1.5,32+id,1.5]));
  const doc=new Document(),scene=doc.createScene();
  const add=tileGeometry(doc,doc.createBuffer(),scene,[10,0,20],true);
  add('landmark','prop',part);
  const [node]=scene.listChildren(),[primitive]=node.getMesh().listPrimitives();
  const bytes=encodeMesh(node,primitive);
  assert.equal(bytes.toString('ascii',0,4),'KWM1');
  assert.equal(bytes.readUInt32LE(12),14);
  assert.deepEqual(Array.from({length:10},(_,i)=>bytes.readFloatLE(16+i*4)),
    [-100,200,700,-0,0,1,-3,2,32+id,1.5]);
}
for(const part of [source(-1),source(1.2),source(32),source(3,NaN),source(3,-1),source(9,101),
    source(13,1.5),{...source(0),finish:new Float32Array([0,0,13,.5,0,0])},
    {...source(7),finish:new Float32Array([7,0,13,.5,7,0])},
    {...source(0),idx:new Uint16Array(1)}, {...source(1),col:null},
    {...source(1),finish:new Float32Array([1,0,7,0,1,0])}])
  assert.throws(()=>siteFinish(part,summer),/Invalid local site/);
assert.deepEqual(siteFinish(source(13,.5),summer).siteTags,new Float32Array([45,.5,45,.5,45,.5]));

const data=x=>{
  const b=readFileSync(new URL('../public/chunks/height_'+x+'_0.bin',import.meta.url));
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);
};
const calls=[],loads=[];
const map={ground(x,z){loads.push([x,z]);return data(x);},neighbour(){return false;}};
const opts={map,tx:0,tz:0,utc:summer,roads:[],coll:new ChunkCollider()};
const disabled=[()=>false,()=>assert.fail('inactive region requested data')];
assert.deepEqual(await sampleSites(opts,[disabled]),[]);
assert.deepEqual(loads,[]);
function build({heightAt,coverAt}) {
  calls.push(1);
  for(const x of [999,1001]) {
    const g=decodeSurfaceTile(data(Math.floor(x/1000))),z=100;
    assert.equal(heightAt(x,z),sampleTri(g.heights,g.n,g.n,g.x0,g.z0,g.cell,x,z,g.cover));
    assert.equal(coverAt(x,z),g.cover[Math.round((z-g.z0)/g.cell)*g.n+Math.round((x-g.x0)/g.cell)]);
  }
  return [{key:'arch',part:grass}];
}
const entry=[()=>true,build,()=>true];
const output=await sampleSites(opts,[disabled,entry]);
assert.equal(calls.length,2);
assert.deepEqual(loads,[[0,0],[1,0]]);
assert.deepEqual(output,[{key:'arch',part:green}]);
assert.equal(opts.coll.byChunk.size,0);
assert.deepEqual(opts.roads,[]);
assert.deepEqual(before,grass);
await assert.rejects(sampleSites(opts,[entry,entry]),/Duplicate local site/);
await assert.rejects(sampleSites({...opts,map:{ground:()=>data(1)}},[entry]),/Mismatched site surface/);
await assert.rejects(sampleSites(opts,[[()=>true,({heightAt})=>heightAt(5001,0)]]),/Out of range/);
console.log('[PASS] Local finishes, seasonal turf, KWR coordinates and bounded cross-tile terrain');
