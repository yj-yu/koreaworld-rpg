import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { readFar } from '../public/app-ext/north-tiers.js';
import { restoreFigure } from '../public/app-ext/north-world.js';
import { forecourt, travellers } from '../public/app-ext/north-forecourt.js';
import { bakeForecourt, forecourtModel } from '../scripts/north/hamhung-pair.mjs';

const file=readFileSync(new URL('../public/north/hamhung-pair.bin',import.meta.url));
assert(file.length<15000);
const raw=inflateRawSync(file);
assert.deepEqual(inflateRawSync(bakeForecourt()),raw);
const bytes=restoreFigure(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));
assert.equal(restoreFigure(bytes),bytes);
assert.throws(()=>travellers(T,bytes.slice(0,-1)),/layout/);
const bad=bytes.slice(0);
new Uint8Array(bad)[bad.byteLength-1]=5;
assert.throws(()=>travellers(T,bad),/skin/);

const built=forecourtModel(),pair=travellers(T,bytes);
const {mesh}=pair,g=mesh.geometry,attr=g.attributes,n=attr.position.count;
assert(n<5600&&n===built.pos.length/3);
assert(built.tri.length===g.index.count&&g.index.count<30000);
assert(built.tri.every((v,i)=>v===g.index.array[i]&&v<n));
assert(built.pos.every((v,i)=>Math.abs(Math.round(v*1000)*.001-attr.position.array[i])<1e-6));
assert(built.joints.every((j,i)=>attr.skinIndex.getX(i)===j));
pair.dress(18,1);
const summer=attr.color.array.slice();
pair.dress(0,7);
const cold=attr.color.array;
assert(cold.some((v,i)=>v!==summer[i]));
assert(cold.slice(0,3*built.fixed).every((v,i)=>v===summer[i]),'Keep the bicycle colours');

const at=new T.Vector3(),motion=new Float32Array(5);
for(const t of [0,2.5,4,6.2,8,9.4,12,13.5,16.9]){
  pair.pose(t,false);
  for(let i=0;i<n;i++){
    const j=built.joints[i];
    mesh.getVertexPosition(i,at);
    assert(mesh.boundingSphere.containsPoint(at));
    assert(at.y>=-.006&&at.y<1.85);
    motion[j]=Math.max(motion[j],Math.hypot(at.x-attr.position.getX(i),
      at.y-attr.position.getY(i),at.z-attr.position.getZ(i)));
  }
}
assert(motion[0]<1e-6&&motion.slice(1).every(d=>d>.04));
pair.pose(4,true);
const fixed=mesh.skeleton.bones.map(b=>b.rotation.toArray());
pair.pose(9,true);
assert.deepEqual(mesh.skeleton.bones.map(b=>b.rotation.toArray()),fixed);
pair.dispose();

// Load the shipped index as the game does. Node cannot resolve the
// browser's relative URL and would otherwise leave a 30 s retry pending.
const index=inflateRawSync(readFileSync(new URL('../public/north/people-far.bin',import.meta.url)));
readFar(index.buffer.slice(index.byteOffset,index.byteOffset+index.byteLength));
const original=globalThis.__game;
try{
  const scene=new T.Scene(),active=new Set(),weather={mode:'clear',feelsC:12};
  globalThis.__game={mobile:{lowSpecActive:true},weather};
  const site={x:50055.45,z:-260222.16,angle:128.271,y:11.46};
  const x=50035.9,z=-260239.69;
  const collider={addExtra:list=>list.forEach(b=>active.add(b)),
    removeExtra:list=>list.forEach(b=>assert(active.delete(b)))};
  const run=forecourt({T,scene,site,x,z,collider,bytes});
  function expect(dx,hour,n){
    run.update({x:x+dx,z},hour,4);
    assert.equal(active.size,n);
    assert.equal(scene.children.filter(m=>m.visible).length,n?1:0);
  }
  // Never spawn an obstacle around a player or keep one after closing.
  expect(0,12,0);expect(22,6.99,0);expect(43,12,0);expect(22,7,3);
  const people=scene.children[0],shade=people.children[0];
  assert(Math.abs(people.position.y-site.y-.08)<1e-6);
  const resources=[people.skeleton,people.geometry,people.material,shade.geometry,shade.material];
  let released=0;
  for(const r of resources.slice(1))r.addEventListener('dispose',()=>released++);
  const base=people.geometry;
  expect(0,12,3);expect(45,12,3);
  const far=people.geometry;
  assert.ok(far.index.count<base.index.count);
  assert.equal(far.attributes.position,base.attributes.position);
  assert.equal(far.attributes.skinIndex,base.attributes.skinIndex);
  let retired=0;
  far.addEventListener('dispose',()=>retired++);
  expect(51,12,0);
  for(const mode of ['rain','snow','storm']){
    weather.mode=mode;expect(12,12,0);
  }
  weather.mode='clear';expect(12,18.49,3);expect(12,18.5,0);
  expect(12,14,3);
  assert.equal(scene.children[0],people);
  assert.equal(people.geometry,base);
  run.dispose();
  assert.equal(retired,1);
  assert.equal(scene.children.length,0);assert.equal(active.size,0);
  assert.equal(released,4);
}finally{
  if(original)globalThis.__game=original;else delete globalThis.__game;
}
console.log('[PASS] Hamhung travellers, station paving, four gestures, distance, seasons, clearance and release');
