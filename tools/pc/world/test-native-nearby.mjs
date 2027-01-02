// Local and survey adapters. --art runs the actual production wardrobe
// workers and staged C++ reader using only synthesized source people.
import assert from 'node:assert/strict';
import { mkdtempSync,rmSync,readFileSync,writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PerspectiveCamera } from 'three';
import { lookFor } from '../../../public/npc/citizen-avatar.js';
import { dressFor } from '../../../public/people/street.js';
import { inColour,lookFrom } from '../../../public/people/wardrobe.js';
import { streetCrowd } from './city.mjs';
import { worldFrame } from './frame.mjs';
import { encodeFrame } from './protocol.mjs';
import { surveyLayers } from './survey-live.mjs';
import { capabilities,capabilitiesExt } from './layers.mjs';
import { nativeCloseups,streetFittings } from './native-nearby.mjs';

const root=mkdtempSync(join(tmpdir(),'koop-native-walkers-')),session=183;
const camera=new PerspectiveCamera(65,16/9);
camera.position.set(0,1.6,0);
const active=[],visible=[];
const game=globalThis.__game={worldFrames:101,camera,keys:new Set(),env:{sun:{h:11,alt:42,az:101}},
  manifest:{origin:{lat:37,lon:127,kx:88000,kz:111000}},st:{mode:'walk',pos:{x:0,y:0,z:-2},yaw:1},
  weather:{liveData:{tempC:26},mode:'clear'},npc:{active,crowd:[]},streetCrowd:visible};
const now=()=>worldFrame(game);
const compact=process.argv.includes('--compact'),art=compact||process.argv.includes('--art');
const uniforms=[];
const fake=()=>{
  let revision=0,ready=0;
  return {
    set(){revision++;ready=0;},follow(base,_,look){uniforms.push(look);ready=++revision;},
    get ready(){return ready;},get busy(){return false;},async close(){},async idle(){}
  };
};
let service;
try {
  const arch='kr-senior-m',height=1.64;
  const source=(id,seed)=>{
    const paint=lookFor(null,id,seed,height);
    paint.avatar.colors.top='#202124';paint.c=0x202124;
    return {...paint,hs:1};
  };
  // Busan street framing: a walker near the lower corner can have a
  // fully visible face even with both feet outside the picture.
  {
    const lens=new PerspectiveCamera(65,16/9);
    lens.position.set(0,2.6,0);
    const scene={...game,camera:lens},pair=streetFittings(scene),single=streetFittings(scene,1);
    const row=[[2.1,-2.5],[0,-3.6],[0,-3.75]].map(([x,z],i)=>{
      const npc={uuid:'view-only-walker-'+i,age:37,sex:'남자'};
      return {...lookFor(npc,'kr-office-m',42+i,1.78),npc,arch:'kr-office-m',carry:null,x,y:0,z,hs:1,gaitMode:1};
    });
    function rank(view,actors=row) {
      view.begin();
      const list=[];
      actors.forEach((a,i)=>view.consider(a,i,lens.position,list));
      assert.equal(list.length,actors.length);
      for (const [i,,d] of list) assert.ok(Math.abs(d-Math.hypot(actors[i].x,1.35-lens.position.y,actors[i].z))<1e-6);
      return list.sort((a,b)=>a[2]+a[3]-b[2]-b[3]).map(x=>x[0]);
    }
    assert.deepEqual(rank(single),[1,2,0]);
    assert.deepEqual(rank(pair),[0,1,2]);
    const lower=[{...row[0],avatar:{...row[0].avatar,heightM:1.14}},...row.slice(1)];
    assert.deepEqual(rank(pair,lower),[1,2,0]);
    // Pitching down restores the nearer head to the picture without
    // changing the projected actor's original position or admission.
    lens.rotateX(-.3);
    assert.deepEqual(rank(pair,lower),[0,1,2]);
  }
  const crowd=(await streetCrowd(visible)()).createWalkers({archs:[{id:arch,heightM:height}],look:source});
  function add(seed,x,z) {
    const a=crowd.person(0,seed,arch);
    crowd.add(a,x,0,z,0,.21,1,0,1,{seen:true});
    return a;
  }
  const first=add(18418,.4,-4),second=add(11816,-.6,-5.4);
  add(2361,0,4);add(368,0,-19);add(123,14,-3);
  const print=JSON.stringify(visible);
  assert.equal(now().candidates,undefined);
  const raw=now(),adapter=game.streetFittings=streetFittings(game);
  const sample=now(),capture=adapter.capture();
  assert.deepEqual(sample.actors,raw.actors);
  assert.deepEqual(sample.faces,raw.faces);
  assert.deepEqual(sample.gait,raw.gait);
  assert.equal(sample.candidates.length,2);
  const [left,right]=sample.candidates.map(([,token])=>adapter.read(token));
  for (const v of [left,right]) {
    const {look,base}=v;
    assert.equal(base.colors.top,'#202124');
    assert.equal(look.height,height);
    const top=look.wear.findLast(w=>w.name===look.dye.top);
    assert.deepEqual(top.tint,inColour(top.name,base.colors.top));
    assert.equal(look.hair.colour,parseInt(base.colors.hair.slice(1),16));
  }
  assert.notEqual(left.look.code,right.look.code);
  assert.equal(JSON.stringify(visible),print);
  camera.rotateY(Math.PI);
  now();
  assert.equal(adapter.read(sample.candidates[0][1]),undefined);
  assert.equal(capture(sample.candidates[0][1]),left);
  camera.rotateY(-Math.PI);
  visible.reverse();
  const revisited=now();
  assert.equal(adapter.read(revisited.candidates.find(([j])=>visible[j]===first)[1]),left);
  visible.reverse();
  // A resident keeps the exact source uniform. A posture with a prop or
  // a supplied seat cannot hand off to a simple standing or walking pose.
  const npc={uuid:'fixture-only-visitor',age:33,sex:'여자'};
  const nurse={...lookFor(npc,'kr-office-f',521,1.61),npc,arch:'kr-office-f',carry:null,
    duty:'nurse',x:0,y:0,z:-6,hs:1,yaw:0,p:.2,gaitMode:1};
  active.push(nurse);
  const resident=now();
  const token=resident.candidates[0][1];
  assert.deepEqual(adapter.read(token).look,lookFrom(nurse.avatar,{id:npc.uuid,age:npc.age,...dressFor(nurse)}));
  assert(!JSON.stringify(resident).includes(npc.uuid));
  nurse.sit=true;
  assert.equal(now().candidates.length,2);
  assert.equal(adapter.read(token),undefined);
  nurse.sit=false;nurse.carry={};
  assert.equal(now().candidates.length,2);
  active.length=0;
  game.weather.liveData.tempC=-7;
  const cold=now(),winter=adapter.read(cold.candidates[0][1]);
  assert.notEqual(cold.candidates[0][1],sample.candidates[0][1]);
  assert.equal(winter.base.colors.top,left.base.colors.top);
  assert.notDeepEqual(winter.look.wear,left.look.wear);
  game.weather.liveData.tempC=26;
  delete game.streetFittings;
  assert.equal(nativeCloseups(game,root,session,'mini'),undefined);
  service=nativeCloseups(game,root,session,'ultra',art?undefined:fake);
  const step=async(time,on=true,allow=true)=>{
    const frame=now();
    await service.advance(frame,time,on,allow,{compact});
    return frame;
  };
  assert.equal((await step(0,false)).near,undefined);
  assert.equal(game.streetFittings,undefined);
  await step(10);await step(20);
  assert.equal((await step(240,true,false)).near,undefined);
  const before=performance.now();
  await step(260);await service.idle();
  await step(410);await service.idle();
  const full=await step(600);
  assert.equal(full.near.length,2);
  assert.equal(full.candidates,undefined);
  const plain=encodeFrame(full,session,1),ack=Buffer.alloc(12);
  ack.write('KXA1');ack.writeUInt32LE(session,4);
  ack.writeUInt32LE(capabilities.gait|capabilities.faces,8);
  const previous=surveyLayers(plain,full,ack);
  assert(!previous.includes('NAR1'));
  ack.writeUInt32LE(capabilities.gait|capabilities.faces|capabilities.near|(compact?capabilitiesExt.compact:0),8);
  const packet=surveyLayers(plain,full,ack);
  assert(packet.includes('NAR1'));
  assert.deepEqual(packet.subarray(16,16+plain.length),plain);
  if (art) {
    console.log('Fitted two source people in',Math.round(performance.now()-before),'ms');
    for (const slot of [0,1])
      assert.equal(readFileSync(join(root,'Close'+slot,'Outfit.kwo')).toString('ascii',0,4),compact?'KWC1':'KWO1');
    const cpp=fileURLToPath(new URL('../../../tests/pc-survey-live.cpp',import.meta.url));
    const flags=process.argv.includes('--sanitize')?
      ['-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer']:[];
    const exe=join(root,'reader');
    execFileSync(process.env.CXX||'c++',['-std=c++17','-O1','-Wall','-Wextra','-Wshadow','-Werror',...flags,cpp,'-o',exe]);
    execFileSync(exe,[root],{input:packet});
    const f=join(root,'Close0','Palette.kwp'),ink=readFileSync(f);
    const stale=Buffer.from(ink);
    stale.writeUInt32LE(session+1,4);
    writeFileSync(f,stale);
    assert.throws(()=>execFileSync(exe,[root],{input:packet}),e=>e.status===4);
    writeFileSync(f,ink);
    execFileSync(exe,[root],{input:packet});
  } else assert.equal(uniforms.length,2);
  visible.splice(0,2,second,first);
  const swap=await step(620);
  assert.deepEqual(swap.near.map(x=>x.slice(1)),full.near.map(x=>x.slice(1)).reverse());
  first.z=-27;second.z=-24;
  assert.equal((await step(660)).near,undefined);
  first.z=-4;second.z=-5.4;
  assert.equal((await step(710)).near,undefined);
  assert.equal((await step(720,false)).near,undefined);
  assert.equal(game.streetFittings,undefined);
  console.log('[PASS] Actor palette, cast separation, uniforms, weather, visibility, reordering and old readers');
} finally {
  await service?.close();
  delete globalThis.__game;
  delete globalThis.__koopLocalActors;
  rmSync(root,{recursive:true,force:true});
}
