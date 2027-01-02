// Compare the actual browser manager matrices, including ownership and
// height, against the PC static placements without launching a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene,Matrix4 } from '../src/three-ns.js';
import { ChunkCollider,decodeSurfaceTile,sampleTri } from '../src/streamer.js';
import { createRooftopProps } from '../src/props/rooftop-props.js';
import { cgcFloorAt,setCheonggyeData } from '../src/cheonggyecheon.js';
import { HAN_RIVER_URL,setHanRiverData } from '../src/hanriver.js';
import { TERRAIN_TILE_SIZE as size } from '../src/chunk-format.js';
import { locate,manifest,openMap } from '../tools/pc/world/terrain.mjs';
import { sampleSites } from '../tools/pc/world/site-surfaces.mjs';
import { hasPathLights,pathLights } from '../tools/pc/world/path-lights.mjs';

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url));
const json=f=>JSON.parse(read(f));
const source=json('data/seoul-community-props.json').filter(s=>s.L?.length);
const meta=json('data/rooftop-props-meta.json'),file=meta.files[43+meta.ck.indexOf('L')];
assert.equal(file,'seoul-stream-path-light-illustrative-aperture-hood');
assert.equal(source.length,6);
assert.equal(source.flatMap(s=>s.L).length,15);
// seoul-boot and openMap both initialise the bank fit before decoding
// terrain. The unadjusted DEM can be metres higher on the Yeouido shore.
setHanRiverData(json(HAN_RIVER_URL));
setCheonggyeData(json('data/cheonggyecheon.json'));
const buffers=new Map(),decoded=new Map();
function buffer(x,z) {
  const name=manifest.terrain.template.replace('{tx}',x).replace('{tz}',z);
  if(!buffers.has(name)) {
    const b=read(name);
    buffers.set(name,b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
  }
  return buffers.get(name);
}
function heightAt(x,z) {
  const b=buffer(Math.floor(x/size),Math.floor(z/size));
  if(!decoded.has(b)) decoded.set(b,decodeSurfaceTile(b));
  const t=decoded.get(b);
  return cgcFloorAt(x,z)??sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
}

const owners=new Map();
for(const site of source) for(const [la,lo] of site.L) {
  const {tile}=locate(la,lo);
  owners.set(tile.join('_'),tile);
}
assert.equal(owners.size,5);
const placed=[],layouts=new Map();
for(const [tx,tz] of [...owners.values(),[0,0],[1,0],[140,190]]) {
  const active=owners.has(tx+'_'+tz),loads=[],props=[];
  assert.equal(hasPathLights(tx,tz),active);
  const map={ground(x,z){loads.push([x,z]);return buffer(x,z)}};
  const providers=[[hasPathLights,ctx=>pathLights(ctx,props)]];
  assert.deepEqual(await sampleSites({map,tx,tz},providers),[]);
  assert.deepEqual(loads,active?[[tx,tz]]:[]);
  if(!active){assert.deepEqual(props,[]);continue;}
  const copy=structuredClone(props);
  layouts.set(tx+'_'+tz,copy);
  assert.deepEqual(await sampleSites({map,tx,tz},providers),[]);
  assert.deepEqual(props,copy);
  const retry=[];
  let probes=0;
  assert.throws(()=>pathLights({tx,tz,heightAt(x,z) {
    if(++probes===props.length*3) throw Error('late terrain read');
    return heightAt(x,z);
  }},retry),/late terrain read/);
  assert.deepEqual(retry,[]);
  for(const {location:[n,e,u],asset,scale,yaw,community} of props) {
    assert.equal(asset,'models/'+file);
    assert.deepEqual(scale,[1,1,1]);
    assert(n<=0&&n>-size*100&&e>=0&&e<size*100);
    const x=tx*size+e/100,y=u/100,z=tz*size-n/100;
    const depth=heightAt(x,z)-y;
    assert(depth>=.01499&&depth<=.075);
    placed.push({x,y,z,angle:-yaw*Math.PI/180,community});
  }
}
assert.equal(placed.length,15);

const scene=new Scene(),coll=new ChunkCollider(),before=globalThis.fetch;
let original,seen=0;
try {
  globalThis.fetch=async url=>{
    if(url.endsWith('.glb')) return new Response(read('models/'+url.split('/').at(-1)));
    if(url==='data/rooftop-props-meta.json'||url==='data/seoul-community-props.json')
      return new Response(read(url));
    return Response.json([]);
  };
  original=createRooftopProps({scene,manifest:{origin:manifest.origin,zones:[]},
    heightAt,coll,isLowSpec:()=>false,
    streamer:{committedCount:1,roadSegsAround:()=>[],roadWaysAround:()=>[]}});
  await original.readyPromise;
  const model=scene.getObjectByName(file);
  assert(model);
  for(const site of [...source,source[0]]) {
    const [la,lo]=site.L[0],{x,z}=locate(la,lo);
    for(let i=0;i<60;i++) original.update(1/60,{x,z},'night');
    assert(model.count>0&&model.visible,site.id);
    const rows=placed.filter(p=>p.community===site.id);
    assert.equal(rows.length,site.L.length);
    const matrices=Array.from({length:model.count},(_,i)=>{
      const m=new Matrix4();
      model.getMatrixAt(i,m);
      return m.elements;
    });
    for(const row of rows) {
      const m=new Matrix4().makeRotationY(row.angle).setPosition(row.x,row.y,row.z);
      assert.equal(matrices.filter(a=>a.every((v,i)=>Math.abs(v-Math.fround(m.elements[i]))<1e-5)).length,1,site.id);
      assert(coll.push({x:row.x,z:row.z},.30,.5),site.id);
      seen++;
    }
    for(let i=0;i<60;i++) original.update(1/60,{x:0,z:0},'day');
    assert(!model.visible || model.count===0);
  }
  assert.equal(seen,15+source[0].L.length);
} finally {
  original?.dispose();
  globalThis.fetch=before;
}
// Repeat with the live map adapter after releasing the browser manager.
// A regional pack must leave these original Seoul elevations unchanged.
const map=await openMap();
try {
  for(const [key,[tx,tz]] of owners) {
    const props=[];
    await map.prepare(tx,tz);
    await sampleSites({map,tx,tz},[[hasPathLights,ctx=>pathLights(ctx,props)]]);
    assert.deepEqual(props,layouts.get(key));
  }
} finally {
  map.restore();
}
console.log('Path lights: 15 original placements, 6 sites, 5 tiles, 3 inactive controls, repeat and departure.');
