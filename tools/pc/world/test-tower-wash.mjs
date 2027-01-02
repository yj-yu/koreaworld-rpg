// Run the actual tower visit and pass its live material through the same
// optional frame contract as the private game. No external weather feed.
import assert from 'node:assert/strict';
import { readInput } from '../editor-input.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as T from 'three';
import { create } from '../../../public/sites/namsan-tower.js';
import { GRADES } from '../../../public/sites/namsan-tower-rules.js';
import { capabilities,crowdTables,frameWriter } from './layers.mjs';
import { worldFrame } from './frame.mjs';
import { project,towerLight,towerMask } from './tower-wash.mjs';
import { installSkyline,towerBlock } from './windows.mjs';

const session=923,root=process.cwd(),tables=await crowdTables(session);
const scene=new T.Scene(),camera=new T.PerspectiveCamera();
const weather={liveData:{pm25:10}},env={tod:'night',sun:{h:12,alt:2,az:200}};
const st={mode:'walk',pos:new T.Vector3(0,0,1000),yaw:0};
const g=globalThis.__game={THREE:T,scene,camera,keys:new Set(),weather,st,worldFrames:1,env,clockH:()=>12,
  manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}}};
const on=create({THREE:T,scene,st,g,xz:()=>[0,0],ground:()=>0,hour:()=>12,night:()=>env.tod==='night'?1:0});
g.sites={list:[{id:'namsan-tower',on}]};
const {axis,glow}=on.debug;
assert.deepEqual(axis,[2,.3]);
camera.position.set(axis[0],0,axis[1]+1000);

const mask=towerMask();
assert.deepEqual(project(glow.geometry),mask);
const maps=Object.fromEntries(['albedo','glow','normal','orm'].map(k=>[k,{uv:0}]));
const part={material:'prop',nanite:true,twoSided:false,maps};
const variants=[{tier:'base',parts:[part]}];
towerLight(root,variants);
assert.deepEqual(readInput(join(root,'Textures',part.towerLight.name+'.kwt')),mask);
writeFileSync('towerlight.kwt',mask);
part.twoSided=true;
towerLight(root,variants);
assert.equal(part.towerLight,undefined);
for (const bad of [null,[-.1,0,0],[1,1,NaN],[1,0],[1,0,1.001],[0,0,0]]) assert.equal(towerBlock(bad),undefined);

async function ready(bits) {
  const writer=frameWriter(root,session);
  await writer.prepare(tables);
  const ack=Buffer.alloc(12);
  ack.write('KXA1');
  ack.writeUInt32LE(session,4);
  ack.writeUInt32LE(capabilities.windows|capabilities.districts|capabilities.landmarks|capabilities.skyline,8);
  writeFileSync('Features.kxl',ack);
  ack.write('KXB1');ack.writeUInt32LE(bits,8);
  writeFileSync('Features2.kxl',ack);
  writer.write(worldFrame(),1);
  return writer;
}
const old=await ready(0),current=await ready(16);
assert.ok(!old.tower && current.tower && current.skyline);
installSkyline();
assert.equal(globalThis.__koopTower,undefined);
installSkyline(current.tower);
for (const [i,pm] of [12,23,48,96].entries()) {
  weather.liveData.pm25=pm;
  on.step(1.01,1000);
  const frame=worldFrame();
  assert.deepEqual(frame.sky.tower,glow.material.color.toArray());
  const expected=new T.Color(GRADES[i].hex).multiplyScalar(.75*(.35+.65*Math.exp(-1000/6000)));
  assert.deepEqual(frame.sky.tower,expected.toArray());
  const data=current.write(frame,i+2),legacy=old.write(frame,i+2),at=data.indexOf('NSL1');
  assert.ok(at>0 && data.length===legacy.length+20 && !legacy.includes('NSL1'));
  assert.equal(data.readUInt32LE(at+4),12);
  assert.deepEqual([0,1,2].map(j=>data.readFloatLE(at+8+j*4)),frame.sky.tower.map(Math.fround));
  writeFileSync('tower-'+i+'.kxl',data);
}
function dark() {
  const frame=worldFrame();
  assert.equal(frame.sky.tower,undefined);
  const data=current.write(frame,7);
  assert.deepEqual(data,old.write(frame,7));
  writeFileSync('tower-off.kxl',data);
}
env.tod='day';on.step(1.01,1000);dark();
env.tod='night';camera.position.z+=2100;on.step(1.01,3100);dark();
camera.position.y=20;on.step(1.01,3100);
assert.ok(worldFrame().sky.tower);
on.dispose();dark();
const invalid=glow.geometry.clone();
invalid.attributes.color.setX(13,.99);
assert.throws(()=>project(invalid),/profile/);
invalid.dispose();
