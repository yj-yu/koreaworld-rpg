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
