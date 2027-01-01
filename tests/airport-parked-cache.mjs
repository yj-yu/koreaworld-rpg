import assert from 'node:assert/strict';
import {mock} from 'node:test';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from '../src/three-ns.js';
import {decode} from '../public/app-ext/craft-pack.js';
import {loadParkedJets,parkedJets} from '../public/airports/stands.js';
import {airports} from '../public/airports/layout.js';

const bytes=readFileSync(new URL('../public/craft/airliner.bin',import.meta.url));
const craft=decode(new Uint8Array(gunzipSync(bytes)));
const size=m=>m.pos.byteLength+m.col.byteLength+m.norm.byteLength+m.idx.byteLength;
const full=[craft.body,craft.glass,...craft.parts.map(p=>p.mesh)].filter(Boolean)
  .reduce((n,m)=>n+size(m),0);
// Compare all referenced attributes in triangle order, including offsets
// for moving parts. A parked plane never draws the near index range.
const distant=decode(new Uint8Array(gunzipSync(bytes)),true);
assert.deepEqual(distant.parts.map(p=>[p.name,p.at]),craft.parts.map(p=>[p.name,p.at]));
const meshes=model=>[model.body,model.glass,...model.parts.map(p=>p.mesh)].filter(Boolean);
const compact=meshes(distant), originals=meshes(craft);
assert.equal(compact.length,originals.length);
for(const [i,m] of compact.entries()){
  const original=originals[i], expected=original.idx.subarray((original.near||0)*3);
  assert.equal(m.near,undefined);
  assert.equal(m.idx.length,expected.length);
  const seen=new Set();
  for(let k=0;k<expected.length;k++){
    const source=expected[k], target=m.idx[k];
    assert.ok(target<m.pos.length/3);
    seen.add(target);
    for(const key of ['pos','norm','col']){
      for(let axis=0;axis<3;axis++)
        assert.equal(m[key][target*3+axis],original[key][source*3+axis]);
    }
  }
  assert.equal(seen.size,m.pos.length/3,'no unreferenced vertices');
}
const compactBytes=compact.reduce((total,m)=>total+size(m),0);
assert.ok(compactBytes<full/2);
console.log('Decoded parked jet',full,'→',compactBytes,'bytes');
// A far triangle can straddle the 16-bit boundary. Its first index is
// relative to the last near index, even when the near mesh is discarded.
{
  const v=65537, t=3;
  const header=Buffer.from(JSON.stringify([{name:'body',v,t,near:1,lo:[0,0,0],
    size:[65535,65535,65535],pal:[[0,0,0],[1,0,0]]}]));
  const raw=Buffer.alloc(4+header.length+15*v+9*t);
  raw.writeUInt32LE(header.length);
  header.copy(raw,4);
  const start=4+header.length;
  function delta(offset,stride,width,i,d){
    const bits=(d<<1)^(d>>31);
    for(let k=0;k<width;k++)raw[start+offset+k*stride+i]=bits>>>(8*k);
  }
  delta(0,v,3,0,65535);
  delta(0,v,3,1,-65535);
  // The skipped vertices still advance all six accumulators. The last
  // visible vertex uses deltas from the preceding hidden one.
  delta(3*v,v,3,65535,65535);
  delta(3*v,v,3,65536,-1);
  delta(6*v,v,3,2,8);
  delta(6*v,v,3,65536,-5);
  delta(9*v,v,2,2,1023);
  delta(9*v,v,2,65536,-2046);
  delta(11*v,v,2,1,-1023);
  delta(11*v,v,2,2,1023);
  delta(13*v,v,2,65535,1);
  const indices=[0,1,65535,65536,0,1,1,0,65536];
  indices.forEach((n,i)=>delta(15*v,3*t,3,i,n-(indices[i-1]??0)));
  const full=decode(raw).body;
  assert.deepEqual(full.idx,Uint32Array.from(indices));
  assert.deepEqual([...full.pos.slice(-6)],[0,65535,8,0,65534,3]);
  assert.deepEqual([...full.norm.slice(-6)],[1,0,0,-1,0,0]);
  const {idx,pos,norm,col}=decode(raw,true).body;
  assert.deepEqual(idx,new Uint16Array([0,1,2,2,1,0]));
  assert.deepEqual([...pos],[0,65534,3,65535,0,0,0,0,0]);
  assert.deepEqual([...norm],[-1,0,0,0,0,1,0,-1,0]);
  assert.deepEqual([...col],[1,0,0,0,0,0,0,0,0]);
  for(const a of [idx,pos,norm,col])assert.equal(a.buffer.byteLength,a.byteLength);
}
const saved=globalThis.fetch;
let requests=0;
try{
  mock.timers.enable({apis:['setTimeout']});
  let stalled, loaded;
  globalThis.fetch=async (url,{signal}={})=>{
    if(++requests===1)throw Error('offline');
    if(requests===2){
      stalled=signal;
      // Headers and the start of the gzip stream arrive, then no more bytes.
      return new Response(new ReadableStream({
        start(controller){
          controller.enqueue(bytes.subarray(0,16));
          signal?.addEventListener('abort',()=>controller.error(signal.reason),{once:true});
        }
      }));
    }
    loaded=signal;
    return new Response(bytes);
  };
  await assert.rejects(loadParkedJets(),/offline/);
  const waiting=loadParkedJets();
  assert.equal(waiting,loadParkedJets(),'a second airport shares the incomplete request');
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(stalled?.aborted,false);
  mock.timers.tick(15000);
  assert.ok(stalled.aborted,'a stalled body must release the shared request');
  await assert.rejects(waiting,{name:'AbortError'});
  const [pack,again]=await Promise.all([loadParkedJets(),loadParkedJets()]);
  assert.equal(pack,again);
  assert.deepEqual(Object.keys(pack).sort(),['col','idx','norm','pos']);
  assert.ok(size(pack)<full);
  // A full flight mesh and a compact download have different vertex
  // numbers. Both must produce the same door cut and landing gear.
  const root=new T.Group();
  parkedJets(T,craft,root,[{t:{x:0,z:0,ry:0,u:1,v:0},d:0}]);
  const [reference]=root.children;
  assert.deepEqual(pack.idx,reference.geometry.index.array);
  for(const [k,v] of [['position','pos'],['color','col'],['normal','norm']])
    assert.deepEqual(pack[v],reference.geometry.getAttribute(k).array);
  reference.geometry.dispose();
  reference.material.dispose();
  reference.dispose();
  let previous;
  for(const code of ['RSU','PUS','RSU']){
    const field=airports.find(a=>a.code===code),root=new T.Group();
    const stands=field.terminals.map(t=>({t,d:t.door-10}));
    parkedJets(T,await loadParkedJets(),root,stands);
    const [jet]=root.children;
    assert.notEqual(jet.geometry,previous);
    assert.equal(jet.geometry.index.array,pack.idx);
    for(const [k,v] of [['position','pos'],['color','col'],['normal','norm']])
      assert.equal(jet.geometry.getAttribute(k).array,pack[v]);
    assert.equal(jet.count,stands.length);
    const [first,second]=stands;
    assert.equal(jet.visible,true);
    for(const s of stands)s.show(false);
    assert.equal(jet.visible,true,'keep the first upload off the return frame');
    jet.onAfterRender();
    assert.equal(jet.visible,false,'hide the empty batch after its initial upload');
    for(const s of stands)s.show(true);
    first.show(false);
    const version=jet.instanceMatrix.version;
    first.show(false);
    assert.equal(jet.visible,!!second,'the second terminal still has a parked aircraft');
    assert.equal(jet.instanceMatrix.version,version,'hiding twice needs no new transform');
    second?.show(false);
    assert.equal(jet.visible,false,'no draw when every stand is empty');
    first.idle(3);
    assert.equal(jet.visible,true,'the departing jet is still taxiing');
    first.idle(8);
    assert.equal(jet.visible,false,'the last jet left the apron');
    const returning=second||first;
    returning.show(true);
    returning.show(true);
    assert.equal(jet.visible,true);
    returning.show(false);
    assert.equal(jet.visible,false,'restoring twice counts only one jet');
    previous=jet.geometry;
    jet.geometry.dispose();
    jet.material.dispose();
    jet.dispose();
  }
  mock.timers.tick(15000);
  assert.equal(loaded.aborted,false,'completed model has no active timeout');
  assert.equal(requests,3,'retry once each after offline and stalled requests');
  console.log('[PASS] Parked aircraft buffers across visits',full,'→',size(pack),'bytes');
}finally{
  mock.timers.reset();
  globalThis.fetch=saved;
}
