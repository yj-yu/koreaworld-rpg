// Run the web suit at the native player's fixed step, without a renderer.
// Exercise an empty sky, water, a tower, an overpass and an autopilot route.
import assert from 'node:assert/strict';
import { mkdtempSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { createFlightStep, createAutoFly, FLY_MAX, FLY_TOP } from '../../../src/autofly.js';
import { compile } from '../../../scripts/lib/cxx.mjs';

const { Vector3 }=THREE;
const dt=1/60;
const up=[0,0,true,1], down=[0,0,false,-1], fast=[1,0,true,0], coast=[0,0,false,0];
function run({y=3,floor=0,water=false,roof=-Infinity,ceiling=Infinity}={}) {
  const pos=new Vector3(0,y,0), flyVel=new Vector3();
  const st={pos,flyVel,camPitch:0,camYaw:0,yaw:0};
  const hits={clamps:0,pushes:0,roofs:0};
  const coll={
    roofAt(){hits.roofs++;return roof;},roadCeilAt:()=>ceiling,
    push(){hits.pushes++;}
  };
  const height=()=>floor;
  const auto=createAutoFly(coll,height);
  const simulate=createFlightStep(st,new Vector3(),coll,height,()=>water?3:0,height,()=>hits.clamps++);
  const step=(keys=coast,count=1)=>{
    let result;
    for (let n=0;n<count;n++) {
      result=simulate(dt,keys,pos.y-floor,auto);
      assert.ok([pos.x,pos.y,pos.z,flyVel.x,flyVel.y,flyVel.z,result.speed].every(Number.isFinite));
      if (result.arrived || result.land!==null) break;
    }
    return result;
  };
  return {st,pos,flyVel,step,hits,auto};
}

const low=run({y:120}),high=run({y:1300}),rise=run();
const vmax=(sim,n)=>sim.step(fast,n).speed;
assert.ok(Math.abs(vmax(low,720)-FLY_MAX)<1e-6);
assert.ok(Math.abs(vmax(high,1200)-FLY_TOP)<1e-6);
assert.equal(high.hits.roofs,0);
assert.equal(high.hits.pushes,0);
assert.equal(low.hits.pushes,720);
assert.equal(high.hits.clamps,1200);
rise.step(up,1200);
assert.equal(rise.pos.y,2500);
const tower=run({y:523,roof:520,floor:20});
assert.equal(tower.step(down,120).land,500);
assert.equal(tower.pos.y,520);
assert.equal(tower.step(up).land,null);
const bridge=run({ceiling:12});
bridge.step(up,60);
assert.equal(bridge.pos.y,11.2);
assert.equal(bridge.flyVel.y,0);
const water=run({y:5,water:true});
assert.equal(water.step(down,30).land,null);
assert.ok(Math.abs(water.pos.y-4.55)<1e-6);
assert.equal(water.step(fast,30).skim,3.55);
water.pos.y=50;
assert.equal(water.step().skim,null);
const route=run({floor:2,y:6});
route.auto.start({x:800,z:600});
assert.ok(route.step(coast,1500).arrived);
assert.ok(Math.hypot(route.pos.x-800,route.pos.z-600)<3 && route.pos.y<3.6);
route.auto.stop();
assert.equal(route.step().arrived,false);
// The PC frame carries the whole attitude. Older readers still get the same fixed record.
{
  const { worldFrame }=await import('./frame.mjs'),{ encodeFrame }=await import('./protocol.mjs');
  const { flightBlock }=await import('./layers.mjs'),{ Quaternion }=await import('three');
  const f=run({y:250});f.flyVel.set(0,0,-120);f.step([1,1,true,0],50);
  const q=f.st.flight,camera={position:new Vector3(0,252,12),quaternion:new Quaternion(),fov:65,aspect:1.6};
  const game={worldFrames:9,manifest:{origin:{lat:37.5,lon:127,kx:88200,kz:111000}},st:{...f.st,mode:'fly'},camera,env:{}};
  const frame=worldFrame(game),bytes=flightBlock(frame),read=i=>bytes.readFloatLE(i*4);
  assert.ok(q.bank>.5 && frame.player.roll===q.bank && bytes.length===64);
  for (const [i,v] of [q.bank,q.tilt,q.thrust,q.h,q.clear,0,q.hit,q.touch,0,q.acc.x].entries()) assert.ok(Math.abs(read(i)-v)<1e-3,String(i));
  const packet=encodeFrame(frame,5,1),bare=encodeFrame({...frame,flight:undefined},5,1);
  assert.ok(packet.equals(bare),'the fixed record does not change');
  assert.ok(Math.abs(packet.readFloatLE(164)+q.bank*180/Math.PI)<1e-3);
  assert.equal(flightBlock({...frame,flight:frame.flight.with(0,NaN)}),undefined);
  assert.equal(flightBlock({...frame,player:{...frame.player,mode:'walk'}}),undefined);
  assert.equal(worldFrame({...game,st:{...game.st,mode:'walk',walkPhase:0}}).flight,undefined);
}
// The suit in Unreal stands exactly as the browser has posed it: every point of
// the baked mesh, put through the C++ reader, lands where the browser draws it.
{
  const [{ worldFrame },{ encodeFrame },{ flightBlock,poseBlock,withLayers },{ limbs,rest },{ makeSuit,disposeSuit },{ createFlightFeel }]=await Promise.all([
    import('./frame.mjs'),import('./protocol.mjs'),import('./layers.mjs'),import('./suit-pose.mjs'),
    import('../../../src/suit.js'),import('../../../public/app-ext/flight-feel.js')]);
  const dir=mkdtempSync(join(tmpdir(),'koop-suit-')),bin=join(dir,'suit');
  const suit=makeSuit(),still=makeSuit();
  try {
    compile(['-std=c++17','-Wall','-Wextra','-Werror','-O1',
      fileURLToPath(new URL('../../../apps/unreal/BuildTools/suit.cpp',import.meta.url)),'-o',bin],{stdio:'inherit'});
    for (const n of limbs) still.userData[n].rotation.set(rest[n][0],0,rest[n][1]);
    still.updateMatrixWorld(true);
    const feel=createFlightFeel(THREE),coll={roofAt:()=>-Infinity,lastRoof:0};
    const seen={bank:0,tilt:0,knee:0,swing:0};
    let points=0,worst=0;
    const check=name=>{
      const {st}=now,camera={position:new Vector3(0,252,12),quaternion:new THREE.Quaternion(),fov:65,aspect:1.6};
      const frame=worldFrame({worldFrames:9,manifest:{origin:{lat:37.5,lon:127,kx:88200,kz:111000}},
        st:{...st,mode:'fly'},camera,env:{},flightFx:{feel}});
      const FLT1=flightBlock(frame),PSE1=poseBlock(frame);
      assert.ok(FLT1 && PSE1?.length===92,name);
      const file=join(dir,'frame'),packet=withLayers(encodeFrame(frame,5,1),{FLT1,PSE1});
      writeFileSync(file,packet);
      suit.updateMatrixWorld(true);
      const asked=[],wanted=[];
      for (const n of ['body',...limbs]) for (const p of [[.03,-.71,.08],[-.05,-.1,.02],[.1,.4,-.2]]) {
        const at=new Vector3(...p),part=o=>n==='body'?o:o.userData[n];
        const a=at.clone().applyMatrix4(part(still).matrixWorld),b=at.applyMatrix4(part(suit).matrixWorld);
        const joint=part(still).position;
        asked.push([+(n!=='body'),+(n[1]==='l'),-100*joint.z,100*joint.x,100*joint.y,-100*a.z,100*a.x,100*a.y].join(' '));
        // the frame's tile starts at a whole kilometre
        wanted.push([-100*(b.z-1000*frame.tile[1]),100*(b.x-1000*frame.tile[0]),100*b.y]);
      }
      const got=execFileSync(bin,[file],{input:asked.join('\n'),encoding:'utf8'}).trim().split('\n').map(l=>l.split(' ').map(Number));
      assert.equal(got.length,wanted.length);
      for (const [i,w] of wanted.entries()) {
        const d=Math.hypot(...w.map((v,k)=>v-got[i][k]));
        worst=Math.max(worst,d);points++;
        assert.ok(d<.05,name+' '+asked[i]+' is '+d+' cm off');
      }
      seen.bank=Math.max(seen.bank,Math.abs(st.flight.bank));seen.tilt=Math.max(seen.tilt,st.flight.tilt);
      seen.knee=Math.max(seen.knee,st.flight.kneel??0);seen.swing=Math.max(seen.swing,Math.abs(suit.userData.la.rotation.x-.25));
      return packet;
    };
    let now;
    const fly=(name,keys,count)=>{
      for (let i=0;i<count;i++) {
        now.step(keys);
        feel.step(dt,now.st,coll,{windSpeedMs:9,windDirDeg:285});
        feel.pose(suit,now.st,dt);
      }
      return check(name);
    };
    now=run({y:250});
    now.st.yaw=.7;
    fly('hover',coast,40);
    fly('dash',fast,150);
    const good=fly('turn',[1,1,true,0],60);
    fly('brake',[-1,0,false,0],25);
    now.st.flight.touch=45;now.st.flight.wet=false;
    assert.ok(feel.land(now.st)>0);
    feel.rise(suit,now.st,0);
    for (let i=0;i<12;i++) feel.rise(suit,now.st,dt);
    check('knee');
    assert.ok(seen.bank>.5 && seen.tilt>.8 && seen.knee>.9 && seen.swing>.4,JSON.stringify(seen));
    // A turn that is not a turn and a pose outside flight are refused.
    const bad=Buffer.from(good);
    bad.writeFloatLE(3,bad.length-4);
    writeFileSync(join(dir,'frame'),bad);
    assert.throws(()=>execFileSync(bin,[join(dir,'frame')],{input:'',stdio:'pipe'}),{status:2});
    feel.stop();
    assert.equal(feel.body,null);
    // The baked armour has the finish of the game's own material.
    const { skySuit }=await import('./suit.mjs'),{ NodeIO }=await import('@gltf-transform/core'),art=new Map();
    await skySuit(()=>{},art);
    const paint=suit.userData.la.children[0].material,baked=(await new NodeIO().readBinary([...art.values()][0].glb)).getRoot().listMaterials().filter(m=>m.getName()==='Armour');
    assert.ok(baked.length>=5 && baked.every(m=>m.getRoughnessFactor()===paint.roughness && m.getMetallicFactor()===paint.metalness),'suit paint');
    console.log('[PASS] The suit in Unreal stands as in the browser,',points,'points, at most',worst.toFixed(4),'cm off');
  } finally { disposeSuit(suit);disposeSuit(still);rmSync(dir,{recursive:true,force:true}); }
}
console.log('[PASS] Flight, kph', Math.round(low.flyVel.length()*3.6), Math.round(high.flyVel.length()*3.6),
  'roof',tower.hits.roofs,'water',water.pos.y,'arrival m',route.pos.toArray().map(x=>x.toFixed(2)).join(','));
