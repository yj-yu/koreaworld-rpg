// Sample the same signal and movement events as the production regression,
// here on real terrain with the native player's physics and frame writer.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { openPhysics } from './physics.mjs';
import { createWear } from '../../../public/traffic-ext/vehicle-wear.js';
import { sense } from './mind-scene.mjs';
import { profile } from './detail.mjs';
import { mindChannel } from './mind-channel.mjs';
import { origin } from './player.mjs';
import { encodeFrame, frameSize, actorSize } from './protocol.mjs';
import { localAsset, locate, targets } from './terrain.mjs';
import { places } from './visits.mjs';

const {values:{place,capture,crossings,district,all,profile:quality}}=parseArgs({options:{
  profile:{type:'string',default:'shared'},all:{type:'boolean'},
  place:{type:'string',default:'busan'},capture:{type:'boolean'},crossings:{type:'boolean'},district:{type:'string'}
}});
if (all) {
  if (district || process.argv.slice(2).some(s=>s.startsWith('--place')) || crossings)
    throw Error('Use --all for the urban sweep, or a named site for a crossing test');
  // The inspection atlas includes a coastal point, two museums and a
  // pedestrian heritage site. Choose nearby urban samples for traffic.
  // The movement sweep still visits every original landmark.
  const urban={ulsan:'울산 남구 삼산',chungbuk:'충북 청주시 상당구',
    chungnam:'충남 아산시',jeonbuk:'전북 군산시'};
  // At the Presidential Archives the only walker stays outside the
  // 160 m observation radius. Keep that walk in the shared sweep and
  // check the same city's live thoughts on the government complex street.
  if (profile(quality).level) urban.sejong='세종 어진동 정부청사';
  const failed=[];
  assert.equal(new Set(places.map(p=>p.province)).size,17);
  for (const {key} of places) {
    const where=urban[key]?['--district',urban[key]]:['--place',key];
    console.log('Testing',key,where[1]);
    const child=spawnSync(process.execPath,[fileURLToPath(import.meta.url),...where,'--profile',quality,...(capture?['--capture']:[])],
      {stdio:'inherit'});
    if(child.error) throw child.error;
    if(child.status!==0) failed.push(key);
  }
  assert.deepEqual(failed,[]);
  console.log('[PASS] Native city samples in all',places.length,'provinces');
  process.exit(0);
}
for (const bad of ['data/../package.json','/etc/passwd','https://example.invalid/data/x.json',
  'data/%2e%2e/package.json','models/../README.md','file:///etc/passwd','data/a//b.bin']) {
  assert.equal((await localAsset(bad)).status,404);
}
const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
const utcMs=Date.parse('2026-12-16T18:00:00+09:00');
const destination=district && targets.find(r=>r.province+' '+r.name===district);
if (district && !destination) throw Error('Unknown district in game atlas');
const launch=destination?{...locate(destination.lat,destination.lon),street:true}:origin({place});
const label=destination?'district-'+targets.indexOf(destination):place;
const play=await openPhysics({...launch,utcMs,city:true,quality});
const {npc,traffic}=play.residents;
const minds=mindChannel(profile(quality));
const batches=new Map(),moving={citizen:new Set(),traffic:new Set()}, pending=new WeakMap();
const models=new Set();
let lit=0,waiting=0,started=0,signals=0,maxPeople=0,maxTraffic=0,poses=0,maxTiles=0;
const sample=()=>{
  for (const a of npc.crowd) {
    const previous=pending.get(a);
    if (a.xg && !previous) waiting++;
    if (!a.xg && previous) {
      const mx=(a.x+a._tx)*.5,mz=(a.z+a._tz)*.5;
      started++;
      if (traffic.pedLight(mx,mz)) {
        lit++;
        for(const ahead of [0,.5])
          assert.ok(traffic.pedGo(mx,mz,a._tx-a.x,a._tz-a.z,ahead,1),'steady walk at departure and half a second ahead');
      }
    }
    pending.set(a,!!a.xg);
  }
};
const onStep=npc.update;
npc.update=function(...args){onStep.apply(this,args);sample();};
const start=performance.now();
try {
  // A contact displays a temporary wear label in the browser. Exercise
  // the same callback with the native host's menu hooks and an isolated prop.
  const wear=createWear();
  const {x,y,z}=play.st.pos;
  assert.ok(wear.collide({id:'sample',craft:'airliner',x,y,z:z-30,fx:0,fz:1},4)>0);
  wear.tick(1/60);
  wear.tick(1/60);
  const limit=crossings?360:40;
  for (let i=1;i<=limit;i++) {
    const frame=await play.step(30);
    const bytes=encodeFrame(frame,1,i);
    assert.equal(bytes.length,frameSize+actorSize*frame.actors.length);
    const count=frame.actors.filter(a=>a[1]==='citizen').length;
    maxTiles=Math.max(maxTiles,npc.walkNets.length);
    maxPeople=Math.max(maxPeople,count);
    maxTraffic=Math.max(maxTraffic,frame.actors.length-count);
    for (const [id,type,model,x,,z,,,,,,spin,steer,signal] of frame.actors) {
      assert.ok(model && Number.isFinite(x) && Number.isFinite(z));
      const prev=batches.get(id);
      if (prev) {
        assert.equal(prev.type,type);
        const d=Math.hypot(x-prev.x,z-prev.z);
        if (d>.05 && d<(type==='citizen'?3:25)) moving[type].add(id);
        if(type==='traffic' && Math.abs(spin-prev.spin)>.01) poses++;
      }
      if (signal) signals++;
      batches.set(id,{x,z,type,spin});
      if (type==='traffic') models.add(model);
    }
    if (i%10===0 || (i===limit && maxPeople===0))
      console.log(JSON.stringify({seconds:i/2,maxPeople,maxTraffic,maxTiles,waiting,started,lit,signals}));
    // Let pending capacity and walkway jobs resolve between frames.
    await delay(4);
    if (batchReady() && (!crossings || lit>=2)) break;
    // A landmark's closest road can face an empty park. Approach a real
    // resident on foot before sampling. Keep the manager's 160 m limit.
    if (minds && launch.faceLandmark && !crossings && !sense(1)?.people.length) {
      const p=play.st.pos;
      const distance=a=>Math.hypot(p.x-a.x,p.z-a.z);
      const next=[...npc.active,...npc.crowd].filter(a=>a.npc && !a.ab).sort((a,b)=>distance(a)-distance(b))[0];
      if (next && distance(next)>160) {
        play.look((play.st.camYaw-Math.atan2(p.x-next.x,p.z-next.z))/.004,0);
        play.keys.add('KeyW');
        play.keys.add('ShiftLeft');
      }
    }
  }
  function batchReady() {
    // The anonymous, distant crowd may start walking before the first
    // resident schedule arrives. Exercise both layers on PC profiles.
    return maxTiles>=1 && moving.citizen.size>0 && moving.traffic.size>0 && poses>0 &&
      (!minds || sense(1)?.people.length>0);
  }
  const frame=play.frame();
  if (minds) {
    minds.advance();
    await minds.settled();
    assert.equal(minds.failed,false);
    assert.ok(minds.stats.thoughts>0,'No nearby active minds in this city');
    assert.ok(play.detail.minds.size>0 && play.detail.minds.size<=minds.stats.hot);
    console.log('Nearby minds',minds.stats.hot,'updates',minds.stats.updates,
      'memories',minds.stats.memories,'meetings',minds.stats.meetings,
      'scheduled',minds.stats.scheduled,'sleeping',minds.stats.sleeping,'cues',minds.stats.plans);
  }
  if (!batchReady()) {
    const {place:area,regional,walkChains,crowdWanted,cands,rejected,hidden}=npc.countInView();
    const {x,z}=play.st.pos;
    const nets=npc.walkNets.map(n=>[n.tx,n.tz,n.chs.length,
      Math.round(Math.min(...n.chs.map(p=>Math.hypot(x-p.x,z-p.z))))]);
    console.log(JSON.stringify({area,x,z,nets,regional,walkChains,crowdWanted,cands,rejected,hidden}));
  }
  console.log(JSON.stringify({place:district || place,frames:frame.frame,seconds:(performance.now()-start)/1000,
    tile:frame.tile,maxPeople,maxTraffic,walkers:moving.citizen.size,vehicles:moving.traffic.size,
    quality,detail:play.detail?.stats,pool:traffic.agents.length,models:[...models].sort(),maxTiles,waiting,started,lit,signals,poses}));
  assert.ok(batchReady(),'moving citizens, live traffic and rotating wheels');
  if (crossings) assert.ok(lit>=2,'two pedestrian departures with steady walk');
  if (capture) {
    mkdirSync('out/pc-motion',{recursive:true});
    writeFileSync(join('out/pc-motion',label+'-city.kwf'),encodeFrame(frame,1,frame.frame));
  }
  // Outside a pavement or road the citizen manager falls back to the
  // collider's terrain. It must see the same live tile as the player.
  const {ground,st:{pos}}=play, {collider}=ground;
  let bare=0;
  for (let i=-6;i<=6;i++) for (let j=-6;j<=6;j++) {
    const x=pos.x+i*8,z=pos.z+j*8;
    if (!ground.ready(x,z) || ground.coverAt(x,z)===3) continue;
    const h=ground.heightAt(x,z);
    if (collider.roadAt(x,z,h+.9,h)>-1e8 || collider.sidewalkAt(x,z,2)>-1e8) continue;
    if (ground.surfaceAt(x,z,h,.9)!==h) continue;
    const feet=collider.surfaceAt(x,z,h,.9);
    assert.ok(Math.abs(feet-h)<.001,'citizen floor '+feet+' vs '+h+' at '+[x,z]);
    bare++;
  }
  if (!district && place==='busan') assert.ok(bare>0,'off-road samples near Seomyeon');
  if (place==='gyeongnam' && !district) {
    // A run in Tongyeong crossed this gap between two pavement samples.
    // The geographic overview at this point used to put a runner at 149 m.
    const x=127404.39,z=301620.5;
    const runner={npc:{uuid:'runner-tongyeong',districtShort:npc.activeGu,age:35},isCrowd:true,
      arch:'kr-youth-m',x,z,vi:1,d:1,pts:[x,z,x,z-5.5],ch:{c:9},ln:0,wt:0,
      activity:'exercise_run',spd:1.4,spd0:1.4,hs:1,hs0:1,hM:1.7,yaw:Math.PI,p:0,c:0x879cac,sw:.23};
    npc.crowd.unshift(runner);
    onStep.call(npc,1/30,pos,'day','clear');
    const {actors,tile}=play.frame();
    const row=actors.find(a=>a[1]==='citizen' &&
      Math.hypot(a[3]+tile[0]*1000-runner.x,a[5]+tile[1]*1000-runner.z)<.001);
    assert.ok(row,'runner in the native frame');
    assert.ok(Math.abs(row[4]-ground.heightAt(runner.x,runner.z))<.04,'runner on the local ground');
  }
} finally {
  await minds?.close();
  npc.update=onStep;
  play.close();
  assert.equal(globalThis.__game,undefined);
  assert.equal(globalThis.document,undefined);
  assert.equal(globalThis.__koopDetail,undefined);
  assert.deepEqual(Object.getOwnPropertyDescriptor(globalThis,'localStorage'),before);
}
console.log('[PASS] Native movement with the original traffic and citizen managers, '+(district || place));
