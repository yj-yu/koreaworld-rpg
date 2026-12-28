import assert from 'node:assert/strict';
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
  globalThis.fetch=async url=>{
    if(++requests===1)throw Error('offline');
    return new Response(bytes);
  };
  await assert.rejects(loadParkedJets(),/offline/);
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
  assert.equal(requests,2,'one retry, no requests between airports');
  console.log('[PASS] Parked aircraft buffers across visits',full,'→',size(pack),'bytes');
}finally{
  globalThis.fetch=saved;
}
