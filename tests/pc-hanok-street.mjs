// --visit uses all four source workers and the real regional DEM.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {ChunkCollider} from '../src/streamer.js';
import {run} from '../src/street-props.js';
import {createJeonju,MID,TILES} from '../public/props-ext/jeonju-streets.js';
import {hanokStreet,hasHanokStreet} from '../tools/pc/world/hanok-street.mjs';

const tx=Math.floor(MID[0]/1000),tz=Math.floor(MID[1]/1000);
const village=JSON.parse(readFileSync(new URL('../data/palaces/jeonju/village.json',import.meta.url)));
const roads=village.streets.map(s=>({c:({primary:1,secondary:2,tertiary:3})[s.c]??5,w:s.w,pts:s.p}));
const coll=new ChunkCollider(),heightAt=(x,z)=>40+(x-MID[0])*.02+(z-MID[1])*.01;
const args={tx,tz,coll,roads,heightAt,utc:Date.UTC(2026,10,30,14,59,59)};
assert.ok(hasHanokStreet(tx,tz) && !hasHanokStreet(tx-1,tz));
assert.deepEqual(hanokStreet({...args,tx:tx-1,heightAt:()=>assert.fail('outside')}),[]);
for (const [i,j] of TILES) {
  assert.deepEqual(hanokStreet(args),[],'wait for the full set of road owners');
  const x=i*500,z=j*500;
  coll.setRoad(i+','+j,{pos:Float32Array.of(x,1,z,x+5,1,z,x,1,z+5),norm:Float32Array.of(0,1,0,0,1,0,0,1,0),
    idx:Uint32Array.of(0,1,2),detail:Float32Array.of(1,1,1)});
}

function reference() {
  const prior=Object.getOwnPropertyDescriptor(globalThis,'__game');
  const game={heightAt,streamer:{collider:{byChunk:coll.byChunk,hasRoad:(x,z)=>coll.hasRoad(x,z),
    roadAt:coll.roadAt.bind(coll),hits:coll.hits.bind(coll)},isChunkLoaded:()=>true,
    roadsOfChunk:(x,z)=>x===TILES[0][0] && z===TILES[0][1]?roads:[]}};
  Object.defineProperty(globalThis,'__game',{value:game,configurable:true});
  const api=createJeonju({THREE},new THREE.Scene());
  try {return run(api.build());}
  finally {
    api.dispose();
    if (prior) Object.defineProperty(globalThis,'__game',prior);
    else delete globalThis.__game;
  }
}

function session() {
  const {setInterval,clearInterval,setTimeout,fetch}=globalThis;
  const active=new Set(),before=Object.getOwnPropertyDescriptor(globalThis,'__game');
  const snapshot=structuredClone(roads);
  const sentinel={configurable:true,enumerable:true,get:()=>assert.fail('read a live session'),set:undefined};
  Object.defineProperty(globalThis,'__game',sentinel);
  try {
    globalThis.setInterval=(...values)=>{
      const id=setInterval(...values);
      active.add(id);
      return id;
    };
    globalThis.clearInterval=id=>{active.delete(id);clearInterval(id);};
    globalThis.fetch=globalThis.setTimeout=()=>assert.fail('Unexpected background work');
    const retry=new Error('terrain interrupted');
    assert.throws(()=>hanokStreet({...args,heightAt:()=>{throw retry;}}),e=>e===retry);
    assert.equal(active.size,0);
    assert.deepEqual(Object.getOwnPropertyDescriptor(globalThis,'__game'),sentinel);
    const [wet]=hanokStreet(args);
    const [dry]=hanokStreet({...args,utc:args.utc+1000});
    assert.equal(active.size,0);
    assert.deepEqual(Object.getOwnPropertyDescriptor(globalThis,'__game'),sentinel);
    assert.deepEqual(roads,snapshot);
    assert.deepEqual(coll.extra,[]);
    assert.deepEqual(wet,hanokStreet({...args,utc:Date.UTC(2027,1,28,15)}).at(0));
    assert.deepEqual(dry,hanokStreet({...args,utc:Date.UTC(2027,1,28,14,59)}).at(0));
    return {wet,dry};
  } finally {
    for (const id of active) clearInterval(id);
    Object.assign(globalThis,{setInterval,clearInterval,setTimeout,fetch});
    if (before) Object.defineProperty(globalThis,'__game',before);
    else delete globalThis.__game;
  }
}

const {wet,dry}=session(),{part:p}=wet;
assert.equal(wet.key,'jeonju-streets');
for (const attr of ['pos','norm','uv','col','idx']) assert.deepEqual(p[attr],dry.part[attr]);
const count=p.pos.length/3;
assert.ok(p.idx instanceof Uint32Array && p.idx.every(i=>i<count));
assert.equal(new Set(p.idx).size,count);
for (const attr of ['pos','norm','col','uv','finish']) {
  assert.ok(p[attr] instanceof Float32Array && p[attr].every(Number.isFinite));
  assert.equal(p[attr].length,count*(['uv','finish'].includes(attr)?2:3));
}
for (let i=0;i<count;i++) {
  const k=p.finish[i*2],edge=p.finish[i*2+1];
  assert.equal(k,dry.part.finish[i*2]);
  assert.equal(dry.part.finish[i*2+1],k===11?1:edge);
  assert.ok(k===10?edge>=0 && edge<=4.601:edge===0);
}

// The fraction left by the original fragment discard is the area of a
// triangle or the complement of a triangle. This is independent of the
// native polygon clipper, including exact zero and mixed-sign cases.
function visible(values) {
  const [a,b,c]=values.sort((x,y)=>x-y);
  if (a>=0) return 1;
  if (c<=0) return 0;
  return b>=0?1-a*a/((a-b)*(a-c)):c*c/((c-a)*(c-b));
}
function area(pos,ids,kind,mask) {
  const sum=new Map(),A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3();
  for (let i=0;i<ids.length;i+=3) {
    const a=ids[i],b=ids[i+1],c=ids[i+2],k=kind(a);
    assert.ok(k===kind(b) && k===kind(c));
    A.fromArray(pos,a*3);
    B.fromArray(pos,b*3).sub(A);
    C.fromArray(pos,c*3).sub(A);
    const value=B.cross(C).length()/2;
    if (!mask) assert.ok(value>0);
    const f=mask && k===10?visible([mask(a),mask(b),mask(c)]):1;
    sum.set(k,(sum.get(k)??0)+f*value);
  }
  return sum;
}
const {geo,stats}=reference(),{position,aG}=geo.attributes;
const expected=area(position.array,geo.index.array,i=>({0:10,1000:0,5000:12,6000:11})[aG.getX(i)],i=>aG.getW(i));
const actual=area(p.pos,p.idx,i=>p.finish[2*i]);
assert.ok(stats.benches && stats.planters && stats.rails && stats.channel);
assert.deepEqual([...actual.keys()].sort(),[0,10,11,12]);
for (const [k,n] of actual) assert.ok(Math.abs(n-expected.get(k))<.01,k+' surface area '+n+' vs '+expected.get(k));
geo.dispose();
console.log('[PASS] Source street geometry, interpolated carriageway gaps, dry KST dates, teardown and repeat');

if (process.argv.includes('--visit')) {
  const {openMap,manifest}=await import('../tools/pc/world/terrain.mjs');
  const {localWorker}=await import('../tools/pc/world/local-worker.mjs');
  const {sampleSites,firstSite}=await import('../tools/pc/world/site-surfaces.mjs');
  const map=await openMap(),send=await localWorker(manifest),scene=new ChunkCollider(),ways=[];
  try {
    await map.prepare(tx,tz);
    for (const [i,j] of TILES) {
      const c=await send({id:1,...await map.cell(i,j,'near')},'built');
      scene.setChunk(c.key,c.coll,c.bounds);
      scene.setRoad(c.key,c.road,c.roadSegs);
      ways.push(...(c.roadSegs||[]));
    }
    const at={tx,tz,map,send,coll:scene,roads:ways,utc:args.utc},providers=[[hasHanokStreet,hanokStreet]];
    const start=performance.now(),first=await sampleSites(at,providers),ms=performance.now()-start;
    assert.equal(first.length,1);
    const {part}=first[0],types=new Set();
    const areas=area(part.pos,part.idx,i=>part.siteTags[2*i]-firstSite);
    for (let i=0;i<part.pos.length/3;i++) {
      const k=part.siteTags[2*i]-firstSite;
      types.add(k);
      assert.ok(Math.max(Math.abs(part.pos[i*3]),Math.abs(part.pos[i*3+2]))<1000);
      assert.ok(Math.abs(Math.hypot(part.norm[i*3],part.norm[i*3+1],part.norm[i*3+2])-1)<.01);
      if (k===11) assert.equal(part.siteTags[2*i+1],0);
    }
    assert.deepEqual([...types].sort(),[0,10,11,12]);
    assert.ok(areas.get(10)>4000 && areas.get(11)>70 && areas.get(12)>20);
    assert.deepEqual(await sampleSites({...at,tx:tx-1},providers),[]);
    assert.deepEqual(await sampleSites(at,providers),first);
    assert.deepEqual(scene.extra,[]);
    console.log('[PASS] Jeonju surface dispatch and return',{triangles:part.idx.length/3,ms:Math.round(ms),
      paving:areas.get(10).toFixed(1),water:areas.get(11).toFixed(1)});
  } finally {map.restore();}
}
