import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from '../src/three-ns.js';
import {decode,byDistance} from '../public/app-ext/craft-pack.js';
import {flightView} from '../public/airports/flight-view.js';
import {outerParts} from '../public/airports/window-view.js';

function body(suffix){
  const bytes=readFileSync(new URL('../public/craft/airliner'+suffix+'.bin',import.meta.url));
  return decode(new Uint8Array(gunzipSync(bytes))).body;
}
function check(parts,start,count){
  const geometry=new T.BufferGeometry();
  const names={position:'pos',normal:'norm',color:'col'};
  for(const [key,attr] of Object.entries(names)){
    const values=Float32Array.from(parts.flatMap(m=>Array.from(m[attr])));
    geometry.setAttribute(key,new T.BufferAttribute(values,3));
  }
  let offset=0;
  const ids=parts.flatMap(m=>{
    const indices=Array.from(m.idx,i=>i+offset);
    offset+=m.pos.length/3;
    return indices;
  });
  geometry.setIndex(ids);
  geometry.setDrawRange(start,count);
  const cut=outerParts(T,{geometry});
  // Compare expanded triangles so accidental reuse of a vertex with a
  // different normal, colour or winding is visible even on a window seam.
  const seen=new Map();
  let cursor=0;
  for(let i=start;i<Math.min(start+count,ids.length);i+=3){
    const face=ids.slice(i,i+3);
    if(face.every(v=>Math.abs(geometry.attributes.position.getX(v))<1.99))continue;
    for(const v of face){
      if(!seen.has(v))seen.set(v,seen.size);
      const actual=cut.index.getX(cursor++);
      assert.equal(actual,seen.get(v),'preserve first-use vertex order');
      for(const key of Object.keys(names)){
        const src=geometry.attributes[key],dst=cut.attributes[key];
        for(let k=0;k<3;k++)assert.equal(dst.array[actual*3+k],src.array[v*3+k]);
      }
    }
  }
  assert.equal(cut.index.count,cursor);
  assert.equal(cut.attributes.position.count,seen.size);
  assert.ok(cursor>0);
  return cursor/3;
}

// Include the last bit of a word and the first bit of the next. The
// hidden face between the crossings uses only already retained vertices.
{
  const geometry=new T.BufferGeometry();
  const xyz=new Float64Array([0,0,0, 0,1,0, 0,0,1, 1.99,0,0, -1.99,0,0]);
  for(const key of ['position','normal','color'])geometry.setAttribute(key,new T.BufferAttribute(xyz,3));
  const ids=new Uint16Array(36*3);
  ids.set([3,1,2]);
  ids.set([0,1,3, 4,1,2, 0,1,2, 3,2,0],32*3);
  geometry.setIndex(new T.BufferAttribute(ids,1));
  geometry.setDrawRange(3,34*3);
  assert.deepEqual(outerParts(T,{geometry}).index.array,new Uint16Array([0,1,2,3,1,4]));
  for(const [start,count] of [[3,0],[3,31*3],[ids.length+3,Infinity]]){
    geometry.setDrawRange(start,count);
    const cut=outerParts(T,{geometry});
    assert.equal(cut.index.count,0);
    for(const attr of Object.values(cut.attributes))assert.equal(attr.count,0);
  }
}

// ID 65535 is reserved for primitive restart in a 16-bit draw. A short
// draw can still reference high source IDs without 32-bit output.
{
  const geometry=new T.BufferGeometry();
  const xyz=new Float32Array(65536*3).fill(2);
  for(const key of ['position','normal','color'])geometry.setAttribute(key,new T.BufferAttribute(xyz,3));
  const ids=Uint32Array.from({length:65538},(_,i)=>i%65536);
  geometry.setIndex(new T.BufferAttribute(ids,1));
  for(const [start,count,Type] of [[65535,3,Uint16Array],[0,65535,Uint16Array],[0,65538,Uint32Array]]){
    geometry.setDrawRange(start,count);
    const cut=outerParts(T,{geometry});
    assert.equal(cut.attributes.position.count,Math.min(count,65536));
    assert.deepEqual(cut.index.array,Type.from({length:count},(_,i)=>i%65536));
  }
}
const coarse=body(''), fine=body('-fine');
const normal=check([coarse],0,coarse.near*3), distant=check([coarse],coarse.near*3,Infinity);
const detail=check([coarse,fine],coarse.idx.length,Infinity);

// Fleet clones share both their starting geometry and the joined detail.
function build(m){
  const g=new T.BufferGeometry();
  for(const [name,key] of Object.entries({position:'pos',normal:'norm',color:'col'}))
    g.setAttribute(name,new T.BufferAttribute(m[key],3));
  g.setIndex(new T.BufferAttribute(m.idx,1));
  return g;
}
coarse.fine=async()=>fine;
const prototype=new T.Mesh(build(coarse));
prototype.name='body';
prototype.userData.sharedGeo=true;
const own=byDistance(prototype.clone(),coarse,build), other=byDistance(prototype.clone(),coarse,build);
const jet=new T.Group().add(own), camera=new T.PerspectiveCamera(60,1,.1,2000);
const view=flightView(T,{airRide:{stage:'climb'},camYaw:0,camPitch:0},jet,false);
const renderer={shadowMap:{enabled:true}}, far=coarse.swap+100;
function draw(mesh,z){
  camera.position.set(0,0,z);
  camera.updateMatrixWorld();
  mesh.onBeforeRender(renderer,null,camera);
}
const wings=()=>jet.getObjectByName('outer-parts').geometry;
const outside=()=>{view.next();view.next();assert.ok(!view.inside);};
const disposed=[];
function watch(expected){
  const g=wings();
  assert.equal(g.index.count/3,expected);
  const i=disposed.push(0)-1;
  g.addEventListener('dispose',()=>disposed[i]++);
  return g;
}
// A rider can enter the cabin before the renderer has drawn the body.
// The first exterior draw may keep the same range, but now owns buffers
// that the window cut can borrow instead of keeping its private copy.
{
  const body=byDistance(prototype.clone(),coarse,build);
  const group=new T.Group().add(body);
  const rider=flightView(T,{airRide:{stage:'climb'},camYaw:0,camPitch:0},group,false);
  rider.apply(camera,new T.Vector3(),.016);
  const mesh=group.getObjectByName('outer-parts');
  const first=mesh.geometry;
  let releases=0;
  first.addEventListener('dispose',()=>releases++);
  assert.equal(first.index.count,normal*3);
  assert.notEqual(first.attributes.position,body.geometry.attributes.position);
  rider.next();
  assert.equal(mesh.geometry,first);
  rider.next();
  draw(body,coarse.close+1);
  rider.next();
  const shared=mesh.geometry;
  assert.equal(releases,1);
  for(const key of ['position','normal','color'])
    assert.equal(shared.attributes[key],body.geometry.attributes[key]);
  compareIndices(shared,body.geometry,0,coarse.near*3);
  rider.next();
  rider.next();
  draw(body,coarse.close+1);
  rider.next();
  assert.equal(mesh.geometry,shared);
  rider.dispose();
  assert.equal(releases,1);
  assert.deepEqual(Object.keys(shared.attributes),[]);
}
draw(own,coarse.close+1);
draw(other,far);
assert.ok(own.geometry===other.geometry);
view.apply(camera,new T.Vector3(),.016);
const base=watch(normal);
function compareIndices(cut,geometry,start,count){
  const ids=geometry.index.array, p=geometry.attributes.position;
  let n=0;
  for(let i=start;i<Math.min(ids.length,start+count);i+=3){
    if(ids.subarray(i,i+3).every(v=>Math.abs(p.getX(v))<1.99))continue;
    for(let j=0;j<3;j++)assert.equal(cut.index.array[n++],ids[i+j]);
  }
  assert.equal(n,cut.index.count);
}
compareIndices(base,own.geometry,0,coarse.near*3);
assert.equal(base.attributes.position,own.geometry.attributes.position);
assert.notEqual(base.index,own.geometry.index);
outside();
draw(own,0);
await coarse.wait;
draw(own,0); // The swap is queued while the old geometry is drawn.
assert.ok(own.geometry===coarse.full);
view.next();
assert.ok(wings()===base,'the swap frame still drew the normal range');
outside();
draw(own,0);
draw(other,0);
draw(other,far);
assert.ok(own.geometry===other.geometry);
own.onBeforeShadow(renderer,own,camera);
view.next();
const high=watch(detail);
compareIndices(high,own.geometry,coarse.idx.length,Infinity);
const shared=own.geometry.attributes.position;
assert.equal(high.attributes.position,shared);
assert.deepEqual(Object.keys(base.attributes),[],'release only private buffers');
assert.deepEqual(disposed,[1,0]);
outside();
draw(own,0);
view.next();
assert.ok(wings()===high,'unchanged detail reuses the cut');
outside();
draw(own,far);
draw(other,0);
view.next();
const low=watch(distant);
compareIndices(low,own.geometry,coarse.near*3,coarse.idx.length-coarse.near*3);
assert.equal(low.attributes.position,shared);
assert.deepEqual(Object.keys(high.attributes),[]);
assert.deepEqual(disposed,[1,1,0]);
// Re-enter the normal range on the joined mesh. The prefix still has
// the original IDs, but the active BufferAttribute now belongs to full.
outside();
draw(own,coarse.close+1);
view.next();
const again=watch(normal);
assert.equal(again.attributes.position,shared);
assert.equal(again.index.array,base.index.array);
assert.notEqual(again.index,base.index);
assert.deepEqual(disposed,[1,1,1,0]);
view.dispose();
assert.equal(own.geometry.attributes.position,shared);
assert.deepEqual(Object.keys(low.attributes),[]);
assert.deepEqual(disposed,[1,1,1,1]);

// Rising from mirrored seats and walking diagonally toward the front
// should give the same vertical head motion on both sides of the aisle.
function diagonal(side,keys){
  const airRide={stage:'cruise',spot:{x:side*1.06,z:2.62}};
  const rider=flightView(T,{airRide,camYaw:0,camPitch:0},new T.Group(),false);
  const target=new T.Vector3(),dt=1/60,heights=[];
  rider.apply(camera,target,dt);
  rider.step(dt,keys);
  assert.equal(rider.at,'up');
  const {x,z}=rider.place;
  for(let i=0;i<10;i++){
    rider.step(dt,keys);
    rider.apply(camera,target,dt);
    heights.push(camera.position.y);
  }
  assert.ok((rider.place.x-x)*side>.15 && z-rider.place.z>.15);
  assert.ok(heights.at(-1)>heights[0]);
  rider.dispose();
  return heights;
}
assert.deepEqual(diagonal(1,new Set(['KeyW','KeyA'])),
  diagonal(-1,new Set(['ArrowUp','ArrowRight'])));
console.log('[PASS] Window exterior triangles for normal, distant and joined detail',normal,distant,detail);
