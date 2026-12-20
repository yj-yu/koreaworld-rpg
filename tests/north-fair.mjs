import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { decodeKiosk, exhibition, serve } from '../public/app-ext/north-fair.js';
import { bakeStall, fairModel } from '../scripts/north/fair-stall.mjs';

const file=readFileSync(new URL('../public/north/fair-stall.bin',import.meta.url));
const data=inflateRawSync(file);
assert(file.length<22000);
assert.deepEqual(inflateRawSync(bakeStall()),data);
const bytes=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
assert.throws(()=>decodeKiosk(T,bytes.slice(0,-1)),/Incomplete/);
const bad=bytes.slice(0);
new DataView(bad).setUint16(6,0,true);
assert.throws(()=>decodeKiosk(T,bad),/Incomplete/);
const mesh=decodeKiosk(T,bytes),g=mesh.geometry;
const raw=fairModel(),end=fairModel(1,1,true);
const pos=g.attributes.position,n=pos.count;
assert(n===raw.pos.length/3 && n<13000);
assert(raw.tri.length===g.index.count && g.index.count<57000);
assert(raw.tri.every((v,i)=>g.index.array[i]===v && v<n));
assert(raw.pos.every((v,i)=>Math.round(v*1000)===pos.array[i]));
assert.equal(mesh.userData.shell,raw.shell);
assert(raw.shell<6000);
assert(!Buffer.from(bytes).compare(data),'Do not mutate a cached pack');
const [a,b]=g.morphAttributes.position;
let serving=0,stocking=0;
for(let i=0;i<raw.pos.length;i++){
  const v=a.array[i],w=b.array[i];
  assert(v+w===Math.round((end.pos[i]-raw.pos[i]+raw.nod[i]+raw.turn[i])*1000));
  if(i<raw.fixed*3)assert(v===0&&w===0);
  if(v)assert(i<raw.split*3);
  if(w)assert(i>=raw.split*3);
  serving=Math.max(serving,Math.abs(v));
  stocking=Math.max(stocking,Math.abs(w));
}
assert(serving>135&&stocking>120);
const p=new T.Vector3();
for(let j=0;j<22;j++){
  serve(mesh,j*.51,false);
  assert(mesh.morphTargetInfluences.every(x=>x>=0&&x<=1));
  for(let i=0;i<n;i++){
    mesh.getVertexPosition(i,p);
    assert(g.boundingSphere.containsPoint(p));
    assert(p.y>=-1&&p.y<2400);
    if(pos.getY(i)<140)assert.equal(p.y,pos.getY(i));
  }
}
serve(mesh,0,true);
const still=mesh.morphTargetInfluences.slice();
serve(mesh,5,true);
assert.deepEqual(mesh.morphTargetInfluences,still);
mesh.material.dispose();g.dispose();

const saved=globalThis.__game;
try{
  const scene=new T.Scene(),site={angle:-95.31,y:21.8};
  const here={x:100,z:75},near={x:98,z:71},far={x:98,z:18};
  const weather={mode:'clear'};
  globalThis.__game={weather};
  const boxes=new Set(),collider={
    addExtra(list){assert(!boxes.size);boxes.add(list);},
    removeExtra(list){assert(boxes.delete(list));}
  };
  const actor=exhibition({T,scene,site,collider,bytes,...here});
  actor.update(here,10);
  actor.update(near,8.99);
  assert(!scene.children.length&&!boxes.size);
  actor.update(near,9);
  const kiosk=scene.getObjectByName('KP exhibition kiosk');
  const glass=scene.getObjectByName('KP exhibition glass');
  assert(kiosk?.visible&&glass?.visible&&boxes.size===1);
  assert(Math.abs(kiosk.position.y-21.88)<.0001);
  actor.update(far,10);
  assert(kiosk.visible&&!glass.visible);
  assert.equal(kiosk.geometry.drawRange.count,raw.shell);
  actor.update(near,17.49);
  assert.equal(kiosk.geometry.drawRange.count,Infinity);
  actor.update(near,17.5);
  assert(!kiosk.visible&&!boxes.size);
  for(const mode of ['rain','snow','storm']){
    actor.update(near,12);
    assert(kiosk.visible&&boxes.size===1);
    weather.mode=mode;
    actor.update(near,12);
    assert(!kiosk.visible&&!boxes.size);
    weather.mode='clear';
  }
  globalThis.__game.mobile={lowSpecActive:true};
  actor.update(far,12);
  assert(!kiosk.visible&&!boxes.size);
  actor.update(near,12);
  assert(kiosk.visible&&boxes.size===1);
  let freed=0;
  for(const m of [kiosk,glass])for(const r of [m.geometry,m.material])
    r.addEventListener('dispose',()=>freed++);
  actor.dispose();actor.dispose();
  assert.equal(freed,4);
  assert(!scene.children.length&&!boxes.size);
}finally{
  if(saved===undefined)delete globalThis.__game;else globalThis.__game=saved;
}
console.log('[PASS] Pyongyang exhibition stall, full geometry round trip, independent poses, dry hours, collision and release');
