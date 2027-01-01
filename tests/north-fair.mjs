import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { decodeKiosk, exhibition, serve, flowers } from '../public/app-ext/north-fair.js';
import { bakeStall, fairModel } from '../scripts/north/fair-stall.mjs';
import { flowerStand } from '../scripts/north/seomun-flowers.mjs';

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

// Rebuild the Hamhung flower table, exercise both poses and ensure it
// cannot obstruct a player on entry or leave collision behind at night.
{
  const file=readFileSync(new URL('../public/north/seomun-flowers.bin',import.meta.url));
  const blob=inflateRawSync(file),raw=flowerStand(),end=flowerStand(1,1,true);
  assert.deepEqual(blob,inflateRawSync(bakeStall(flowerStand)));
  assert.ok(file.length<21500 && raw.pos.length<24000 && raw.tri.length<32000);
  const bytes=blob.buffer.slice(blob.byteOffset,blob.byteOffset+blob.byteLength);
  const scene=new T.Scene(),placed=new Set();
  const spot={x:20,z:-15},outside={x:20,z:-21},far={x:20,z:-64};
  let foot=-Infinity;
  const collider={
    sidewalkAt(x,z){assert.equal(x,20);assert.equal(z,-15);return foot;},
    addExtra(list){for(const p of list){assert(!placed.has(p));placed.add(p);}},
    removeExtra(list){for(const p of list)assert(placed.delete(p));}
  };
  const before=globalThis.__game,media=globalThis.matchMedia;
  const reduced={matches:false};
  globalThis.matchMedia=()=>reduced;
  globalThis.__game={clockH:()=>14,mobile:{},weather:{}};
  try{
    const stand=flowers({T,scene,collider,bytes,...spot});
    stand.update(outside,12);
    assert.equal(scene.children.length,0);
    foot=13.74;
    stand.update(spot,12);
    assert.equal(placed.size,0);
    stand.update(outside,12,0);
    const mesh=scene.getObjectByName('KP Seomun florist'),g=mesh.geometry.userData.base||mesh.geometry; // the normal version under any close trimmings
    assert.ok(mesh.visible && mesh.position.y===foot && placed.size===3);
    assert.equal(g.attributes.position.count,raw.pos.length/3);
    assert.equal(g.index.count,raw.tri.length);
    assert.ok(raw.tri.every((id,i)=>id*3<raw.pos.length && g.index.getX(i)===id));
    const [a,b]=g.morphAttributes.position;
    for(let i=0;i<raw.pos.length;i++){
      const u=a.array[i],v=b.array[i];
      assert.ok(Math.round(raw.pos[i]*1000)===g.attributes.position.array[i]);
      assert.ok(u+v===Math.round((end.pos[i]-raw.pos[i]+raw.nod[i]+raw.turn[i])*1000));
      if(u)assert(i>=3*raw.fixed && i<3*raw.split);
      if(v)assert(i>=3*raw.split);
    }
    const idle=[...mesh.morphTargetInfluences];
    stand.update(outside,12,3);
    assert.notEqual(mesh.morphTargetInfluences[0],idle[0]);
    stand.update(outside,12,5);
    assert.notEqual(mesh.morphTargetInfluences[1],idle[1]);
    reduced.matches=true;
    stand.update(outside,12,1);
    const posed=[...mesh.morphTargetInfluences];
    stand.update(outside,12,6);
    assert.deepEqual(mesh.morphTargetInfluences,posed);
    stand.update(far,12);
    assert.equal(g.drawRange.count,raw.shell);
    globalThis.__game.mobile.lowSpecActive=true;
    stand.update(far,12);
    assert.equal(placed.size,0);
    assert(!mesh.visible);
    for(const mode of ['rain','snow','storm']){
      globalThis.__game.weather.mode=mode;
      stand.update(outside,14);
      assert(!mesh.visible && !placed.size);
    }
    globalThis.__game.weather.mode='clear';
    for(const hour of [7.9,18,22]){
      stand.update(outside,hour);
      assert(!mesh.visible && !placed.size);
    }
    stand.update(outside,13);
    assert.ok(mesh.visible && placed.size===3);
    assert.equal(g.drawRange.count,Infinity);
    let disposed=0;
    for(const obj of [g,mesh.material])obj.addEventListener('dispose',()=>disposed++);
    stand.dispose();
    assert(!scene.children.length && !placed.size);
    assert.equal(disposed,2);
    stand.dispose();
    assert.equal(disposed,2);
  }finally{
    if(media===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=media;
    if(before===undefined)delete globalThis.__game;else globalThis.__game=before;
  }
  console.log('[PASS] Seomun flower stall, poses, clear kerb, opening hours, arrival and disposal');
}
