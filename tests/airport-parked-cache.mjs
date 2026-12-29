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
